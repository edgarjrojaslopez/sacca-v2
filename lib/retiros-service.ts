// Fase 4: servicio de retiros de haberes sobre Prisma.
// - Parcial: PENDING -> APPROVED/REJECTED -> PAID; cancelable pendiente.
//   Disponible = % haberes - bloqueado, con tope configurable (default
//   100% del disponible), antigüedad y frecuencia configurables (6/6).
//   Descuento por cubeta voluntario -> socio -> patronal, un asiento de
//   ledger por cubeta con haberesBucket, para que los saldos por tipo
//   derivados del ledger queden exactos.
// - Total (liquidación): cruza la deuda de préstamos activos (capital
//   vigente + interés vencido; interés futuro condonado al cancelar) contra
//   los haberes totales y paga el neto. Si la deuda supera los haberes se
//   bloquea mostrando el saldo a cobrar; nunca neto negativo silencioso.
//   Al pagar: préstamos cruzados cancelados, bloqueado liberado, cubetas
//   en cero y socio RETIRED, todo en una transacción.
// - Pago idempotente por referencia única global; reverso enlazado con
//   segregación que restaura cubetas, préstamos y estado del socio.
// - Auditor solo lectura (requireWriter en las rutas + segregación aquí).
import { Prisma } from '@prisma/client';
import Decimal from 'decimal.js';
import prisma from './prisma';
import { dec } from './money';
import { computeHaberes } from './socios';
import { MEMBER_ROLE, ensureAccount, refreshAccountSummary, auditTx } from './socios-service';
import { canActSegregated, cents } from './prestamos';
import {
  refreshLoanOutstanding,
  reverseLoanPaymentTx,
  toInstallmentLike,
  updateInstallmentAfterAllocation,
} from './prestamos-service';
import {
  allocateLiquidationCross,
  availableForPartialWithdrawal,
  BucketBalances,
  checkWithdrawalPaymentDuplicate,
  DEFAULT_WITHDRAWAL_CONFIG,
  evaluateLiquidation,
  evaluatePartialWithdrawal,
  haberesTotal,
  liquidationDebtOf,
  WithdrawalConfig,
  WithdrawalType,
} from './retiros';

export class WithdrawalError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 422, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

type Actor = { id: string; role: string | null | undefined };
type Client = Prisma.TransactionClient | typeof prisma;

export async function loadWithdrawalConfig(client: Client = prisma): Promise<WithdrawalConfig> {
  const config = await client.configuracionSistema.findFirst({ where: { activo: true } });
  if (!config) return DEFAULT_WITHDRAWAL_CONFIG;
  const c = config as unknown as Record<string, { toString(): string } | number | undefined>;
  return {
    availablePercentage: dec(config.porcentajeMaxPrestamo.toString()),
    partialCapPercentage: dec(
      (c.retiroParcialTopePorcentaje as { toString(): string } | undefined)?.toString() ?? '100',
    ),
    frequencyMonths: (c.retiroFrecuenciaMeses as number | undefined) ?? 6,
    minMembershipMonths: (c.retiroAntiguedadMeses as number | undefined) ?? 6,
  };
}

async function memberBuckets(client: Client, memberId: string) {
  const member = await client.user.findFirst({
    where: { id: memberId, internalRole: MEMBER_ROLE },
  });
  if (!member) throw new WithdrawalError('Socio no encontrado', 404);
  const account = await client.savingsAccount.findUnique({ where: { memberId } });
  const entries = account
    ? await client.savingsLedger.findMany({
        where: { accountId: account.id },
        select: {
          transactionType: true,
          amountVes: true,
          isReversal: true,
          haberesBucket: true,
        },
      })
    : [];
  const haberes = computeHaberes(entries);
  const buckets: BucketBalances = {
    memberVes: haberes.memberContributionVes,
    employerVes: haberes.employerContributionVes,
    voluntaryVes: haberes.voluntarySavingsVes,
    dividendsVes: haberes.dividendsVes,
    blockedVes: haberes.blockedAmountVes,
  };
  return { member, account, haberes, buckets };
}

async function partialContext(client: Client, memberId: string, excludeWithdrawalId?: string) {
  const lastPaid = await client.withdrawal.findFirst({
    where: {
      memberId,
      type: 'PARTIAL',
      status: 'PAID',
      ...(excludeWithdrawalId ? { id: { not: excludeWithdrawalId } } : {}),
    },
    orderBy: { paidAt: 'desc' },
    select: { paidAt: true },
  });
  const open = await client.withdrawal.findFirst({
    where: {
      memberId,
      status: { in: ['PENDING', 'APPROVED'] },
      ...(excludeWithdrawalId ? { id: { not: excludeWithdrawalId } } : {}),
    },
    select: { id: true, type: true },
  });
  return {
    lastPaidPartialAt: lastPaid?.paidAt ?? null,
    hasOpenPartial: open?.type === 'PARTIAL',
    hasOpenTotal: open?.type === 'TOTAL',
  };
}

/** Préstamos activos con su deuda de liquidación; marca heredados sin tabla VES. */
async function activeLoansDebt(client: Client, memberId: string, now: Date) {
  const loans = await client.loan.findMany({
    where: { memberId, status: 'ACTIVE' },
    orderBy: [{ disbursedAt: 'asc' }, { createdAt: 'asc' }],
    include: { installments: { orderBy: { installmentNumber: 'asc' } } },
  });
  const result = loans.map((loan) => {
    const hasVesSchedule =
      loan.installments.length > 0 && loan.installments.some((i) => i.principalDueVes !== null);
    const installments = loan.installments.map(toInstallmentLike);
    const debt = hasVesSchedule
      ? liquidationDebtOf(installments, now)
      : { principalVes: new Decimal(0), overdueInterestVes: new Decimal(0), totalVes: new Decimal(0) };
    const futureInterest = hasVesSchedule
      ? cents(
          installments
            .filter((i) => i.dueDate.getTime() > now.getTime())
            .reduce(
              (acc, i) => acc.plus(Decimal.max(i.interestDueVes.minus(i.paidInterestVes), 0)),
              new Decimal(0),
            ),
        )
      : new Decimal(0);
    return { loan, installments, hasVesSchedule, debt, futureInterestWaivedVes: futureInterest };
  });
  const totalDebt = result.reduce((acc, r) => acc.plus(r.debt.totalVes), new Decimal(0));
  return { loans: result, totalDebt: cents(totalDebt) };
}

export interface WithdrawalInput {
  memberId: string;
  type: WithdrawalType;
  amountVes?: string | null;
  reason?: string | null;
}

async function evaluateWithdrawal(
  client: Client,
  input: WithdrawalInput,
  excludeWithdrawalId?: string,
) {
  const now = new Date();
  const { member, buckets } = await memberBuckets(client, input.memberId);
  const config = await loadWithdrawalConfig(client);
  if (input.type === 'PARTIAL') {
    const amount = dec(input.amountVes ?? '0');
    const ctx = await partialContext(client, input.memberId, excludeWithdrawalId);
    const result = evaluatePartialWithdrawal({
      memberStatus: member.status,
      membershipDate: member.membershipDate,
      buckets,
      amountVes: amount,
      lastPaidPartialAt: ctx.lastPaidPartialAt,
      hasOpenPartial: ctx.hasOpenPartial,
      config,
      now,
    });
    if (ctx.hasOpenTotal) {
      result.errors.push('El socio ya tiene una liquidación total pendiente o aprobada');
      result.eligible = false;
    }
    return { member, buckets, config, now, amount, partial: result, liquidation: null, debt: null };
  }
  const debt = await activeLoansDebt(client, input.memberId, now);
  const result = evaluateLiquidation({
    memberStatus: member.status,
    buckets,
    debtVes: debt.totalDebt,
  });
  const legacy = debt.loans.filter((l) => !l.hasVesSchedule);
  if (legacy.length > 0) {
    result.errors.push(
      'El socio tiene préstamos activos sin tabla de amortización en VES (demo/heredados); ' +
        'no se pueden cruzar en la liquidación hasta regularizarlos',
    );
    result.eligible = false;
  }
  const open = await partialContext(client, input.memberId, excludeWithdrawalId);
  if (open.hasOpenPartial || open.hasOpenTotal) {
    result.errors.push('El socio ya tiene un retiro pendiente o aprobado; resuélvelo antes de liquidar');
    result.eligible = false;
  }
  return {
    member,
    buckets,
    config,
    now,
    amount: result.netVes,
    partial: null,
    liquidation: result,
    debt,
  };
}

function serializeEvaluation(evaluation: Awaited<ReturnType<typeof evaluateWithdrawal>>) {
  const { member, buckets, config, partial, liquidation, debt } = evaluation;
  return {
    member: { id: member.id, fullName: member.fullName, status: member.status },
    buckets: {
      memberVes: buckets.memberVes.toFixed(2),
      employerVes: buckets.employerVes.toFixed(2),
      voluntaryVes: buckets.voluntaryVes.toFixed(2),
      dividendsVes: buckets.dividendsVes.toFixed(2),
      blockedVes: buckets.blockedVes.toFixed(2),
      haberesTotalVes: haberesTotal(buckets).toFixed(2),
    },
    config: {
      availablePercentage: config.availablePercentage.toFixed(2),
      partialCapPercentage: config.partialCapPercentage.toFixed(2),
      frequencyMonths: config.frequencyMonths,
      minMembershipMonths: config.minMembershipMonths,
    },
    partial: partial
      ? {
          eligible: partial.eligible,
          errors: partial.errors,
          availableVes: partial.availableVes.toFixed(2),
          maxPartialVes: partial.maxPartialVes.toFixed(2),
          seniorityMonths: partial.seniorityMonths,
          nextAllowedAt: partial.nextAllowedAt?.toISOString() ?? null,
          bucketAllocations: partial.bucketAllocations,
        }
      : null,
    liquidation: liquidation
      ? {
          eligible: liquidation.eligible,
          errors: liquidation.errors,
          haberesTotalVes: liquidation.haberesTotalVes.toFixed(2),
          debtVes: liquidation.debtVes.toFixed(2),
          netVes: liquidation.netVes.toFixed(2),
          amountOwedByMemberVes: liquidation.amountOwedByMemberVes.toFixed(2),
          bucketAllocations: liquidation.bucketAllocations,
          loans: (debt?.loans ?? []).map((l) => ({
            loanId: l.loan.id,
            principalVes: l.debt.principalVes.toFixed(2),
            overdueInterestVes: l.debt.overdueInterestVes.toFixed(2),
            totalVes: l.debt.totalVes.toFixed(2),
            futureInterestWaivedVes: l.futureInterestWaivedVes.toFixed(2),
          })),
        }
      : null,
  };
}

export async function simulateWithdrawal(input: WithdrawalInput) {
  return serializeEvaluation(await evaluateWithdrawal(prisma, input));
}

export async function createWithdrawal(input: WithdrawalInput, actor: Actor) {
  const evaluation = await evaluateWithdrawal(prisma, input);
  const result = evaluation.partial ?? evaluation.liquidation!;
  if (!result.eligible) {
    throw new WithdrawalError('La solicitud no cumple las reglas de retiro', 422, {
      errors: result.errors,
    });
  }
  const created = await prisma.$transaction(async (tx) => {
    const withdrawal = await tx.withdrawal.create({
      data: {
        memberId: input.memberId,
        type: input.type,
        status: 'PENDING',
        amountVes: cents(evaluation.amount).toFixed(2),
        haberesTotalVes: haberesTotal(evaluation.buckets).toFixed(2),
        debtVes: evaluation.liquidation ? evaluation.liquidation.debtVes.toFixed(2) : null,
        reason: input.reason?.trim() || null,
        requestedById: actor.id,
      },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'WITHDRAWAL_CREATED',
      entityName: 'Withdrawal',
      entityId: withdrawal.id,
      newValues: {
        memberId: input.memberId,
        type: input.type,
        amountVes: cents(evaluation.amount).toFixed(2),
        haberesTotalVes: haberesTotal(evaluation.buckets).toFixed(2),
        debtVes: evaluation.liquidation?.debtVes.toFixed(2) ?? null,
      },
    });
    return withdrawal;
  });
  return getWithdrawalDetail(created.id);
}

async function findWithdrawalOrThrow(client: Client, id: string) {
  const withdrawal = await client.withdrawal.findUnique({ where: { id } });
  if (!withdrawal) throw new WithdrawalError('Retiro no encontrado', 404);
  return withdrawal;
}

export async function reviewWithdrawal(
  id: string,
  decision: 'APPROVE' | 'REJECT',
  reason: string | null,
  actor: Actor,
) {
  const withdrawal = await findWithdrawalOrThrow(prisma, id);
  if (withdrawal.status !== 'PENDING') {
    throw new WithdrawalError(`Solo se revisa un retiro pendiente (estado ${withdrawal.status})`, 409);
  }
  const segregation = canActSegregated({
    actorId: actor.id,
    actorRole: actor.role,
    createdById: withdrawal.requestedById,
    reason,
    actionLabel: decision === 'APPROVE' ? 'aprobarlo' : 'rechazarlo',
  });
  if (!segregation.allowed) throw new WithdrawalError(segregation.reason ?? 'Sin permiso', 403);
  if (decision === 'REJECT' && (!reason || reason.trim().length < 5)) {
    throw new WithdrawalError('El motivo del rechazo es obligatorio', 422);
  }
  if (decision === 'APPROVE') {
    // Revalidar reglas al aprobar (disponible/frecuencia/deuda pudieron cambiar).
    const evaluation = await evaluateWithdrawal(
      prisma,
      {
        memberId: withdrawal.memberId,
        type: withdrawal.type as WithdrawalType,
        amountVes: withdrawal.amountVes.toString(),
      },
      id,
    );
    const result = evaluation.partial ?? evaluation.liquidation!;
    if (!result.eligible) {
      throw new WithdrawalError('El retiro ya no cumple las reglas al aprobar', 422, {
        errors: result.errors,
      });
    }
  }
  await prisma.$transaction(async (tx) => {
    await tx.withdrawal.update({
      where: { id },
      data:
        decision === 'APPROVE'
          ? { status: 'APPROVED', approvedById: actor.id, approvedAt: new Date() }
          : {
              status: 'REJECTED',
              rejectedById: actor.id,
              rejectionReason: reason!.trim(),
            },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: decision === 'APPROVE' ? 'WITHDRAWAL_APPROVED' : 'WITHDRAWAL_REJECTED',
      entityName: 'Withdrawal',
      entityId: id,
      newValues: {
        reason: reason?.trim() || null,
        segregationOverride: segregation.segregationOverride,
      },
    });
  });
  return getWithdrawalDetail(id);
}

export async function cancelWithdrawal(id: string, reason: string | null, actor: Actor) {
  const withdrawal = await findWithdrawalOrThrow(prisma, id);
  if (withdrawal.status !== 'PENDING' && withdrawal.status !== 'APPROVED') {
    throw new WithdrawalError(
      `Solo se cancela un retiro pendiente o aprobado (estado ${withdrawal.status})`,
      409,
    );
  }
  await prisma.$transaction(async (tx) => {
    await tx.withdrawal.update({
      where: { id },
      data: { status: 'CANCELLED', cancelledById: actor.id, cancelledAt: new Date() },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'WITHDRAWAL_CANCELLED',
      entityName: 'Withdrawal',
      entityId: id,
      newValues: { reason: reason?.trim() || null },
    });
  });
  return getWithdrawalDetail(id);
}

export interface PayWithdrawalInput {
  referenceCode: string;
  paymentMethod: string;
  bankReference?: string | null;
  amountVes?: string | null;
  paymentDate?: string | null;
}

export async function payWithdrawal(id: string, input: PayWithdrawalInput, actor: Actor) {
  const reference = input.referenceCode?.trim().toUpperCase();
  if (!reference) throw new WithdrawalError('La referencia del pago es obligatoria', 422);
  if (!input.paymentMethod?.trim()) {
    throw new WithdrawalError('El método de pago es obligatorio (transferencia, pago móvil, efectivo...)', 422);
  }
  const paymentDate = input.paymentDate ? new Date(input.paymentDate) : new Date();
  if (Number.isNaN(paymentDate.getTime())) throw new WithdrawalError('Fecha de pago inválida', 422);

  const withdrawal = await findWithdrawalOrThrow(prisma, id);
  // Idempotencia: mismo retiro ya pagado con la misma referencia (y monto).
  if (withdrawal.status === 'PAID' && withdrawal.paymentReference === reference) {
    if (input.amountVes && !dec(input.amountVes).equals(dec(withdrawal.amountVes.toString()))) {
      throw new WithdrawalError(
        `La referencia ${reference} ya pagó Bs. ${withdrawal.amountVes.toString()}; monto distinto, no se duplicó nada`,
        409,
      );
    }
    return { ...(await getWithdrawalDetail(id)), idempotent: true };
  }
  const clash = await prisma.withdrawal.findFirst({
    where: { paymentReference: reference },
    select: { id: true, amountVes: true, status: true, paymentReference: true },
  });
  const duplicate = checkWithdrawalPaymentDuplicate(clash, {
    withdrawalId: id,
    amountVes: input.amountVes ?? withdrawal.amountVes.toString(),
  });
  if (duplicate === 'conflict') {
    throw new WithdrawalError(
      `La referencia ${reference} ya fue usada en otro pago; no se duplicó nada`,
      409,
    );
  }
  if (withdrawal.status !== 'APPROVED') {
    throw new WithdrawalError(`Solo se paga un retiro aprobado (estado ${withdrawal.status})`, 409);
  }
  if (
    withdrawal.type === 'PARTIAL' &&
    input.amountVes &&
    !dec(input.amountVes).equals(dec(withdrawal.amountVes.toString()))
  ) {
    throw new WithdrawalError(
      `El monto a pagar (Bs. ${input.amountVes}) no coincide con el aprobado (Bs. ${withdrawal.amountVes.toString()})`,
      409,
    );
  }

  await prisma.$transaction(async (tx) => {
    const fresh = await tx.withdrawal.findUnique({ where: { id } });
    if (!fresh || fresh.status !== 'APPROVED') {
      throw new WithdrawalError('El retiro cambió de estado; no se pagó dos veces', 409);
    }
    // Revalidación completa al pagar, dentro de la transacción.
    const evaluation = await evaluateWithdrawal(
      tx,
      {
        memberId: fresh.memberId,
        type: fresh.type as WithdrawalType,
        amountVes: fresh.amountVes.toString(),
      },
      id,
    );
    const result = evaluation.partial ?? evaluation.liquidation!;
    if (!result.eligible) {
      throw new WithdrawalError('El retiro ya no cumple las reglas al pagar', 422, {
        errors: result.errors,
      });
    }
    const account = await ensureAccount(tx, fresh.memberId);
    const bucketAllocations = result.bucketAllocations;
    const loanCrossings: Array<Record<string, string>> = [];
    let netVes = cents(fresh.amountVes.toString());

    if (fresh.type === 'TOTAL') {
      const liquidation = evaluation.liquidation!;
      netVes = liquidation.netVes;
      if (input.amountVes && !dec(input.amountVes).equals(netVes)) {
        throw new WithdrawalError(
          `El neto revalidado es Bs. ${netVes.toFixed(2)} y no coincide con el monto indicado (Bs. ${input.amountVes}); revisa haberes/deuda antes de pagar`,
          409,
        );
      }
      // Cruce de préstamos: capital vigente + interés vencido por préstamo.
      for (const entry of evaluation.debt!.loans) {
        if (entry.debt.totalVes.lessThanOrEqualTo(0)) {
          // Sin deuda de liquidación: cancelar igual (interés futuro condonado).
          await tx.loan.update({
            where: { id: entry.loan.id },
            data: { status: 'PAID', outstandingPrincipalVes: '0.00', outstandingTotalVes: '0.00' },
          });
          loanCrossings.push({
            loanId: entry.loan.id,
            amountVes: '0.00',
            principalVes: '0.00',
            interestVes: '0.00',
            futureInterestWaivedVes: entry.futureInterestWaivedVes.toFixed(2),
          });
          continue;
        }
        const cross = allocateLiquidationCross(entry.installments, evaluation.now);
        const paymentReference = `CRUCE-${id}-${entry.loan.id}`.toUpperCase();
        const payment = await tx.loanPayment.create({
          data: {
            loanId: entry.loan.id,
            amountVes: cross.totalVes.toFixed(2),
            principalVes: cross.principalVes.toFixed(2),
            interestVes: cross.interestVes.toFixed(2),
            referenceCode: paymentReference,
            paymentDate,
            source: 'WITHDRAWAL_CROSS',
            withdrawalId: id,
            allocations: cross.allocations as unknown as Prisma.InputJsonValue,
            createdById: actor.id,
          },
        });
        for (const alloc of cross.allocations) {
          await updateInstallmentAfterAllocation(
            tx,
            alloc.installmentId,
            dec(alloc.principalVes),
            dec(alloc.interestVes),
            paymentDate,
          );
        }
        if (cross.principalVes.greaterThan(0)) {
          await tx.savingsLedger.create({
            data: {
              accountId: account.id,
              transactionType: 'LOAN_GUARANTEE_RELEASE',
              amountVes: cross.principalVes.toFixed(2),
              referenceCode: `PAGO-${paymentReference}-LIBERACION`,
              description: `Liberación de garantía por cruce de liquidación ${reference}`,
              transactionDate: paymentDate,
              createdById: actor.id,
              withdrawalId: id,
            },
          });
        }
        await refreshLoanOutstanding(tx, entry.loan.id);
        // Cancelado por liquidación: el interés futuro queda condonado.
        await tx.loan.update({
          where: { id: entry.loan.id },
          data: { status: 'PAID', outstandingPrincipalVes: '0.00', outstandingTotalVes: '0.00' },
        });
        await auditTx(tx, {
          userId: actor.id,
          action: 'LOAN_PAYMENT_CREATED',
          entityName: 'LoanPayment',
          entityId: payment.id,
          newValues: {
            loanId: entry.loan.id,
            amountVes: cross.totalVes.toFixed(2),
            principalVes: cross.principalVes.toFixed(2),
            interestVes: cross.interestVes.toFixed(2),
            referenceCode: paymentReference,
            source: 'WITHDRAWAL_CROSS',
            withdrawalId: id,
            futureInterestWaivedVes: entry.futureInterestWaivedVes.toFixed(2),
          },
        });
        loanCrossings.push({
          loanId: entry.loan.id,
          paymentId: payment.id,
          amountVes: cross.totalVes.toFixed(2),
          principalVes: cross.principalVes.toFixed(2),
          interestVes: cross.interestVes.toFixed(2),
          futureInterestWaivedVes: entry.futureInterestWaivedVes.toFixed(2),
        });
      }
    }

    // Asientos de retiro por cubeta en el ledger inmutable.
    for (const alloc of bucketAllocations) {
      await tx.savingsLedger.create({
        data: {
          accountId: account.id,
          transactionType: fresh.type === 'TOTAL' ? 'TOTAL_WITHDRAWAL' : 'PARTIAL_WITHDRAWAL',
          amountVes: alloc.amountVes,
          referenceCode: `RETIRO-${reference}-${alloc.bucket}`,
          description:
            fresh.type === 'TOTAL'
              ? `Liquidación total de haberes (${alloc.bucket}) ref. ${reference}`
              : `Retiro parcial de haberes (${alloc.bucket}) ref. ${reference}`,
          transactionDate: paymentDate,
          createdById: actor.id,
          withdrawalId: id,
          haberesBucket: alloc.bucket,
        },
      });
    }
    await refreshAccountSummary(tx, account.id);

    await tx.withdrawal.update({
      where: { id },
      data: {
        status: 'PAID',
        amountVes: netVes.toFixed(2),
        haberesTotalVes: haberesTotal(evaluation.buckets).toFixed(2),
        debtVes: evaluation.liquidation ? evaluation.liquidation.debtVes.toFixed(2) : fresh.debtVes,
        paymentReference: reference,
        paymentMethod: input.paymentMethod.trim(),
        bankReference: input.bankReference?.trim() || null,
        paidById: actor.id,
        paidAt: paymentDate,
        bucketAllocations: bucketAllocations as unknown as Prisma.InputJsonValue,
        loanCrossings: loanCrossings as unknown as Prisma.InputJsonValue,
      },
    });
    if (fresh.type === 'TOTAL') {
      await tx.user.update({ where: { id: fresh.memberId }, data: { status: 'RETIRED' } });
    }
    await auditTx(tx, {
      userId: actor.id,
      action: 'WITHDRAWAL_PAID',
      entityName: 'Withdrawal',
      entityId: id,
      newValues: {
        memberId: fresh.memberId,
        type: fresh.type,
        amountVes: netVes.toFixed(2),
        haberesTotalVes: haberesTotal(evaluation.buckets).toFixed(2),
        debtVes: evaluation.liquidation?.debtVes.toFixed(2) ?? null,
        paymentReference: reference,
        paymentMethod: input.paymentMethod.trim(),
        bankReference: input.bankReference?.trim() || null,
        bucketAllocations,
        loanCrossings,
      },
    });
  });
  return { ...(await getWithdrawalDetail(id)), idempotent: false };
}

export async function reverseWithdrawal(id: string, reason: string, actor: Actor) {
  const withdrawal = await findWithdrawalOrThrow(prisma, id);
  if (withdrawal.status !== 'PAID') {
    throw new WithdrawalError(`Solo se reversa un retiro pagado (estado ${withdrawal.status})`, 409);
  }
  if (!reason || reason.trim().length < 5) {
    throw new WithdrawalError('El motivo del reverso es obligatorio', 422);
  }
  const segregation = canActSegregated({
    actorId: actor.id,
    actorRole: actor.role,
    createdById: withdrawal.paidById,
    reason,
    actionLabel: 'reversarlo',
  });
  if (!segregation.allowed) throw new WithdrawalError(segregation.reason ?? 'Sin permiso', 403);

  await prisma.$transaction(async (tx) => {
    const fresh = await tx.withdrawal.findUnique({ where: { id } });
    if (!fresh || fresh.status !== 'PAID') {
      throw new WithdrawalError('El retiro cambió de estado; no se reversó dos veces', 409);
    }
    const account = await ensureAccount(tx, fresh.memberId);
    // 1) Reversar pagos de cruce (restaura cuotas y re-bloquea garantía).
    const crossPayments = await tx.loanPayment.findMany({
      where: { withdrawalId: id, isReversal: false },
      include: { reversedBy: { select: { id: true } } },
    });
    for (const payment of crossPayments) {
      if (!payment.reversedBy) {
        await reverseLoanPaymentTx(tx, payment.id, reason.trim(), actor, {
          segregationOverride: segregation.segregationOverride,
        });
      }
    }
    // Préstamos cancelados sin pago de cruce (deuda cero): reactivar si
    // aún tienen interés futuro por cobrar; si no, quedan PAID.
    const crossings = (fresh.loanCrossings ?? []) as Array<{ loanId: string; paymentId?: string }>;
    for (const crossing of crossings) {
      if (!crossing.paymentId) {
        const outstanding = await refreshLoanOutstanding(tx, crossing.loanId);
        if (outstanding.totalVes.lessThanOrEqualTo(0)) {
          await tx.loan.update({ where: { id: crossing.loanId }, data: { status: 'PAID' } });
        }
      }
    }
    // 2) Reversar asientos de retiro por cubeta.
    const entries = await tx.savingsLedger.findMany({
      where: { withdrawalId: id, isReversal: false },
      include: { reversedBy: { select: { id: true } } },
    });
    for (const entry of entries) {
      if (entry.transactionType !== 'PARTIAL_WITHDRAWAL' && entry.transactionType !== 'TOTAL_WITHDRAWAL') {
        continue; // la liberación de garantía la reversa reverseLoanPaymentTx
      }
      if (entry.reversedBy) continue;
      await tx.savingsLedger.create({
        data: {
          accountId: account.id,
          transactionType: entry.transactionType,
          amountVes: entry.amountVes.toString(),
          referenceCode: `REV-${entry.referenceCode}`,
          description: `Reverso de retiro ${fresh.paymentReference ?? id}`,
          transactionDate: new Date(),
          createdById: actor.id,
          isReversal: true,
          reversalOfId: entry.id,
          reversalReason: reason.trim(),
          withdrawalId: id,
          haberesBucket: entry.haberesBucket,
        },
      });
    }
    await refreshAccountSummary(tx, account.id);
    // 3) Estado del socio y del retiro.
    if (fresh.type === 'TOTAL') {
      const member = await tx.user.findUnique({ where: { id: fresh.memberId } });
      if (member?.status === 'RETIRED') {
        await tx.user.update({ where: { id: fresh.memberId }, data: { status: 'ACTIVE' } });
      }
    }
    await tx.withdrawal.update({
      where: { id },
      data: {
        status: 'REVERSED',
        reversedById: actor.id,
        reversedAt: new Date(),
        reversalReason: reason.trim(),
      },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'WITHDRAWAL_REVERSED',
      entityName: 'Withdrawal',
      entityId: id,
      newValues: {
        memberId: fresh.memberId,
        type: fresh.type,
        amountVes: fresh.amountVes.toString(),
        reason: reason.trim(),
        segregationOverride: segregation.segregationOverride,
      },
    });
  });
  return getWithdrawalDetail(id);
}

function serializeWithdrawal(w: {
  id: string;
  memberId: string;
  type: string;
  status: string;
  amountVes: { toString(): string };
  haberesTotalVes: { toString(): string } | null;
  debtVes: { toString(): string } | null;
  reason: string | null;
  requestedAt: Date;
  approvedAt: Date | null;
  rejectionReason: string | null;
  paymentReference: string | null;
  paymentMethod: string | null;
  bankReference: string | null;
  paidAt: Date | null;
  bucketAllocations: unknown;
  loanCrossings: unknown;
  reversedAt: Date | null;
  reversalReason: string | null;
  member?: { fullName: string; nationalId: string | null; status: string } | null;
}) {
  return {
    id: w.id,
    memberId: w.memberId,
    memberName: w.member?.fullName ?? null,
    memberCedula: w.member?.nationalId ?? null,
    memberStatus: w.member?.status ?? null,
    type: w.type,
    status: w.status,
    amountVes: w.amountVes.toString(),
    haberesTotalVes: w.haberesTotalVes?.toString() ?? null,
    debtVes: w.debtVes?.toString() ?? null,
    reason: w.reason,
    requestedAt: w.requestedAt.toISOString(),
    approvedAt: w.approvedAt?.toISOString() ?? null,
    rejectionReason: w.rejectionReason,
    paymentReference: w.paymentReference,
    paymentMethod: w.paymentMethod,
    bankReference: w.bankReference,
    paidAt: w.paidAt?.toISOString() ?? null,
    bucketAllocations: w.bucketAllocations ?? [],
    loanCrossings: w.loanCrossings ?? [],
    reversedAt: w.reversedAt?.toISOString() ?? null,
    reversalReason: w.reversalReason,
  };
}

export async function listWithdrawals(filters: { status?: string | null; memberId?: string | null }) {
  const withdrawals = await prisma.withdrawal.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
    },
    orderBy: { requestedAt: 'desc' },
    include: { member: { select: { fullName: true, nationalId: true, status: true } } },
  });
  return withdrawals.map(serializeWithdrawal);
}

export async function getWithdrawalDetail(id: string) {
  const withdrawal = await prisma.withdrawal.findUnique({
    where: { id },
    include: { member: { select: { fullName: true, nationalId: true, status: true } } },
  });
  if (!withdrawal) throw new WithdrawalError('Retiro no encontrado', 404);
  const entries = await prisma.savingsLedger.findMany({
    where: { withdrawalId: id },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      transactionType: true,
      amountVes: true,
      referenceCode: true,
      haberesBucket: true,
      isReversal: true,
      transactionDate: true,
    },
  });
  return {
    withdrawal: serializeWithdrawal(withdrawal),
    ledgerEntries: entries.map((e) => ({
      id: e.id,
      transactionType: e.transactionType,
      amountVes: e.amountVes.toString(),
      referenceCode: e.referenceCode,
      haberesBucket: e.haberesBucket,
      isReversal: e.isReversal,
      transactionDate: e.transactionDate.toISOString(),
    })),
  };
}

export async function memberWithdrawalSummary(memberId: string) {
  const { buckets } = await memberBuckets(prisma, memberId);
  const config = await loadWithdrawalConfig(prisma);
  const { availableVes, maxPartialVes } = availableForPartialWithdrawal(buckets, config);
  const withdrawals = await listWithdrawals({ memberId });
  return {
    availableVes: availableVes.toFixed(2),
    maxPartialVes: maxPartialVes.toFixed(2),
    blockedVes: buckets.blockedVes.toFixed(2),
    haberesTotalVes: haberesTotal(buckets).toFixed(2),
    withdrawals,
  };
}
