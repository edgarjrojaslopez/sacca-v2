// Fase 3: servicio de préstamos sobre Prisma.
// - Solicitud PENDING -> APPROVED/REJECTED -> ACTIVE (desembolsado) -> PAID.
// - Al desembolsar se genera la tabla francesa en VES y se bloquea la
//   garantía en el ledger (LOAN_GUARANTEE_LOCK por el capital); cada pago
//   libera garantía por su porción de capital (LOAN_GUARANTEE_RELEASE).
//   Así el bloqueado del ledger = capital vigente desembolsado en Fase 3.
// - Pagos inmutables con referencia única; reverso enlazado que deshace las
//   asignaciones guardadas. Todo con AuditLog en la misma transacción.
import { Prisma } from '@prisma/client';
import Decimal from 'decimal.js';
import prisma from './prisma';
import { dec } from './money';
import { computeHaberes } from './socios';
import { MEMBER_ROLE, ensureAccount, refreshAccountSummary, auditTx } from './socios-service';
import {
  allocatePayment,
  buildSchedule,
  canActSegregated,
  cents,
  checkPaymentDuplicate,
  DEFAULT_LOAN_CONFIG,
  estimatePayment,
  evaluateEligibility,
  installmentStatus,
  LoanConfig,
  LoanFrequency,
  monthlyEquivalent,
  outstandingOf,
  PaymentAllocation,
} from './prestamos';

export class LoanError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 422, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

type Actor = { id: string; role: string | null | undefined };

export async function loadLoanConfig(
  client: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<LoanConfig> {
  const config = await client.configuracionSistema.findFirst({ where: { activo: true } });
  if (!config) return DEFAULT_LOAN_CONFIG;
  return {
    maxHaberesPercentage: dec(config.porcentajeMaxPrestamo.toString()),
    minMembershipMonths: config.plazoMesesMinimo,
    discountCapacityPercentage: dec(
      (config as { capacidadDescuentoPorcentaje?: { toString(): string } })
        .capacidadDescuentoPorcentaje?.toString() ?? '40',
    ),
    mandatoryContributionPercentage: dec(
      (config as { aporteObligatorioPorcentaje?: { toString(): string } })
        .aporteObligatorioPorcentaje?.toString() ?? '10',
    ),
  };
}

async function memberContext(
  client: Prisma.TransactionClient | typeof prisma,
  memberId: string,
) {
  const member = await client.user.findFirst({
    where: { id: memberId, internalRole: MEMBER_ROLE },
  });
  if (!member) throw new LoanError('Socio no encontrado', 404);
  const account = await client.savingsAccount.findUnique({ where: { memberId } });
  const entries = account
    ? await client.savingsLedger.findMany({
        where: { accountId: account.id },
        select: { transactionType: true, amountVes: true, isReversal: true, haberesBucket: true },
      })
    : [];
  const haberes = computeHaberes(entries);
  const haberesBase = haberes.memberContributionVes
    .plus(haberes.employerContributionVes)
    .plus(haberes.voluntarySavingsVes);
  const activeLoans = await client.loan.findMany({
    where: { memberId, status: 'ACTIVE' },
    select: { paymentVes: true, frequency: true },
  });
  let currentMonthly = new Decimal(0);
  for (const loan of activeLoans) {
    if (loan.paymentVes) {
      currentMonthly = currentMonthly.plus(
        monthlyEquivalent(dec(loan.paymentVes.toString()), loan.frequency as LoanFrequency),
      );
    }
  }
  return { member, account, haberes, haberesBase, currentMonthly };
}

export interface LoanApplicationInput {
  memberId: string;
  loanTypeId: string;
  amountVes: string;
  termCount: number;
  frequency: LoanFrequency;
  purpose?: string | null;
  seniorityExceptionReason?: string | null;
}

async function evaluateApplication(
  client: Prisma.TransactionClient | typeof prisma,
  input: LoanApplicationInput,
  actor: Actor,
) {
  const loanType = await client.loanType.findUnique({ where: { id: input.loanTypeId } });
  if (!loanType) throw new LoanError('Tipo de préstamo no encontrado', 404);
  const ctx = await memberContext(client, input.memberId);
  const config = await loadLoanConfig(client);
  const amount = dec(input.amountVes);
  const result = evaluateEligibility({
    memberStatus: ctx.member.status,
    membershipDate: ctx.member.membershipDate,
    monthlySalaryVes: dec(ctx.member.monthlySalaryVes.toString()),
    haberesBaseVes: ctx.haberesBase,
    blockedVes: ctx.haberes.blockedAmountVes,
    currentMonthlyPaymentsVes: ctx.currentMonthly,
    amountVes: amount,
    termCount: input.termCount,
    maxInstallments: loanType.maxInstallments,
    frequency: input.frequency,
    annualRatePct: dec(loanType.annualInterestRate.toString()),
    loanTypePercentage: dec(loanType.maxHaberesPercentage.toString()),
    config,
    now: new Date(),
    seniorityException: input.seniorityExceptionReason
      ? { actorRole: actor.role, reason: input.seniorityExceptionReason }
      : null,
  });
  return { loanType, ctx, config, amount, result };
}

export function serializeEligibility(result: ReturnType<typeof evaluateEligibility>) {
  return {
    eligible: result.eligible,
    errors: result.errors,
    warnings: result.warnings,
    paymentVes: result.paymentVes.toFixed(2),
    monthlyPaymentVes: result.monthlyPaymentVes.toFixed(2),
    availableVes: result.availableVes.toFixed(2),
    percentage: result.percentage.toFixed(2),
    capacityLimitVes: result.capacityLimitVes.toFixed(2),
    mandatoryContributionVes: result.mandatoryContributionVes.toFixed(2),
    totalDiscountVes: result.totalDiscountVes.toFixed(2),
    seniorityMonths: result.seniorityMonths,
  };
}

export async function simulateLoan(input: LoanApplicationInput, actor: Actor) {
  const { loanType, ctx, result } = await evaluateApplication(prisma, input, actor);
  return {
    loanType: { id: loanType.id, name: loanType.name },
    member: { id: ctx.member.id, fullName: ctx.member.fullName },
    haberesBaseVes: ctx.haberesBase.toFixed(2),
    blockedVes: ctx.haberes.blockedAmountVes.toFixed(2),
    currentMonthlyPaymentsVes: ctx.currentMonthly.toFixed(2),
    ...serializeEligibility(result),
  };
}

export async function createLoanApplication(input: LoanApplicationInput, actor: Actor) {
  const { loanType, result, amount } = await evaluateApplication(prisma, input, actor);
  if (!result.eligible) {
    throw new LoanError('La solicitud no cumple las reglas de préstamo', 422, {
      errors: result.errors,
    });
  }
  const loan = await prisma.$transaction(async (tx) => {
    const created = await tx.loan.create({
      data: {
        memberId: input.memberId,
        loanTypeId: input.loanTypeId,
        principalVes: cents(amount).toFixed(2),
        interestRate: loanType.annualInterestRate.toString(),
        termCount: input.termCount,
        frequency: input.frequency,
        status: 'PENDING',
        purpose: input.purpose?.trim() || null,
        requestedById: actor.id,
        requestedAt: new Date(),
        paymentVes: result.paymentVes.toFixed(2),
        seniorityExceptionReason: result.seniorityExceptionUsed
          ? input.seniorityExceptionReason?.trim()
          : null,
      },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'LOAN_APPLICATION_CREATED',
      entityName: 'Loan',
      entityId: created.id,
      newValues: {
        memberId: input.memberId,
        loanTypeId: input.loanTypeId,
        amountVes: cents(amount).toFixed(2),
        termCount: input.termCount,
        frequency: input.frequency,
        paymentVes: result.paymentVes.toFixed(2),
        seniorityExceptionUsed: result.seniorityExceptionUsed,
        seniorityExceptionReason: result.seniorityExceptionUsed
          ? input.seniorityExceptionReason
          : null,
      },
    });
    return created;
  });
  return getLoanDetail(loan.id);
}

async function findLoanOrThrow(id: string) {
  const loan = await prisma.loan.findUnique({ where: { id } });
  if (!loan) throw new LoanError('Préstamo no encontrado', 404);
  return loan;
}

export async function reviewLoan(
  id: string,
  decision: 'APPROVE' | 'REJECT',
  reason: string | null,
  actor: Actor,
) {
  const loan = await findLoanOrThrow(id);
  if (loan.status !== 'PENDING') {
    throw new LoanError(`Solo se puede revisar una solicitud pendiente (estado ${loan.status})`, 409);
  }
  const segregation = canActSegregated({
    actorId: actor.id,
    actorRole: actor.role,
    createdById: loan.requestedById,
    reason,
    actionLabel: decision === 'APPROVE' ? 'aprobarla' : 'rechazarla',
  });
  if (!segregation.allowed) throw new LoanError(segregation.reason ?? 'Sin permiso', 403);
  if (decision === 'REJECT' && (!reason || reason.trim().length < 5)) {
    throw new LoanError('El motivo del rechazo es obligatorio', 422);
  }
  if (decision === 'APPROVE') {
    // Revalidar reglas al aprobar: haberes/capacidad pudieron cambiar.
    const { result } = await evaluateApplication(
      prisma,
      {
        memberId: loan.memberId,
        loanTypeId: loan.loanTypeId,
        amountVes: loan.principalVes.toString(),
        termCount: loan.termCount,
        frequency: loan.frequency as LoanFrequency,
        seniorityExceptionReason: loan.seniorityExceptionReason,
      },
      // La excepción de antigüedad ya quedó registrada al crear; al aprobar
      // se respeta si el aprobador es super_admin o si ya venía exceptuada.
      loan.seniorityExceptionReason
        ? { id: actor.id, role: 'super_admin' }
        : actor,
    );
    if (!result.eligible) {
      throw new LoanError('La solicitud ya no cumple las reglas al momento de aprobar', 422, {
        errors: result.errors,
      });
    }
  }
  await prisma.$transaction(async (tx) => {
    await tx.loan.update({
      where: { id },
      data:
        decision === 'APPROVE'
          ? { status: 'APPROVED', approvedBy: actor.id, approvedAt: new Date() }
          : {
              status: 'REJECTED',
              rejectedById: actor.id,
              rejectionReason: reason?.trim(),
            },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: decision === 'APPROVE' ? 'LOAN_APPROVED' : 'LOAN_REJECTED',
      entityName: 'Loan',
      entityId: id,
      newValues: { reason: reason ?? null, segregationOverride: segregation.segregationOverride },
    });
  });
  return getLoanDetail(id);
}

export async function cancelLoan(id: string, reason: string | null, actor: Actor) {
  const loan = await findLoanOrThrow(id);
  if (loan.status !== 'PENDING' && loan.status !== 'APPROVED') {
    throw new LoanError('Solo se puede cancelar una solicitud pendiente o aprobada', 409);
  }
  await prisma.$transaction(async (tx) => {
    await tx.loan.update({
      where: { id },
      data: { status: 'CANCELLED', rejectionReason: reason?.trim() || loan.rejectionReason },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'LOAN_CANCELLED',
      entityName: 'Loan',
      entityId: id,
      newValues: { reason: reason ?? null },
    });
  });
  return getLoanDetail(id);
}

export async function disburseLoan(
  id: string,
  input: { disbursementDate?: string | null; referenceCode?: string | null },
  actor: Actor,
) {
  const loan = await findLoanOrThrow(id);
  if (loan.status === 'ACTIVE' || loan.status === 'PAID') {
    // Idempotente: repetir el desembolso no duplica cuotas ni garantía.
    return { ...(await getLoanDetail(id)), idempotent: true };
  }
  if (loan.status !== 'APPROVED') {
    throw new LoanError(`Solo se desembolsa un préstamo aprobado (estado ${loan.status})`, 409);
  }
  const disbursementDate = input.disbursementDate ? new Date(input.disbursementDate) : new Date();
  if (Number.isNaN(disbursementDate.getTime())) {
    throw new LoanError('Fecha de desembolso inválida', 422);
  }
  const reference = input.referenceCode?.trim().toUpperCase() || null;
  if (reference) {
    const clash = await prisma.loan.findFirst({
      where: { disbursementReference: reference, id: { not: id } },
      select: { id: true },
    });
    if (clash) throw new LoanError('Esa referencia de desembolso ya fue usada', 409);
  }
  const schedule = buildSchedule({
    principalVes: loan.principalVes.toString(),
    annualRatePct: loan.interestRate.toString(),
    termCount: loan.termCount,
    frequency: loan.frequency as LoanFrequency,
    disbursementDate,
  });
  const payment = estimatePayment({
    principalVes: loan.principalVes.toString(),
    annualRatePct: loan.interestRate.toString(),
    termCount: loan.termCount,
    frequency: loan.frequency as LoanFrequency,
  });
  const outstanding = outstandingOf(
    schedule.map((row) => ({
      id: String(row.installmentNumber),
      installmentNumber: row.installmentNumber,
      dueDate: row.dueDate,
      principalDueVes: row.principalVes,
      interestDueVes: row.interestVes,
      paidPrincipalVes: new Decimal(0),
      paidInterestVes: new Decimal(0),
    })),
  );

  await prisma.$transaction(async (tx) => {
    const fresh = await tx.loan.findUnique({ where: { id } });
    if (!fresh || fresh.status !== 'APPROVED') {
      throw new LoanError('El préstamo cambió de estado; no se desembolsó dos veces', 409);
    }
    for (const row of schedule) {
      await tx.loanInstallment.create({
        data: {
          loanId: id,
          installmentNumber: row.installmentNumber,
          dueDate: row.dueDate,
          principalDueVes: row.principalVes.toFixed(2),
          interestDueVes: row.interestVes.toFixed(2),
          totalDueVes: row.totalVes.toFixed(2),
          status: 'PENDING',
        },
      });
    }
    // Bloqueo de garantía en el ledger de haberes.
    const account = await ensureAccount(tx, loan.memberId);
    await tx.savingsLedger.create({
      data: {
        accountId: account.id,
        transactionType: 'LOAN_GUARANTEE_LOCK',
        amountVes: cents(loan.principalVes.toString()).toFixed(2),
        referenceCode: `PRESTAMO-${id}-GARANTIA`,
        description: `Garantía bloqueada por desembolso de préstamo ${reference ?? id}`,
        transactionDate: disbursementDate,
        createdById: actor.id,
      },
    });
    await refreshAccountSummary(tx, account.id);
    await tx.loan.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        disbursedAt: disbursementDate,
        disbursedById: actor.id,
        disbursementReference: reference,
        paymentVes: payment.toFixed(2),
        outstandingPrincipalVes: outstanding.principalVes.toFixed(2),
        outstandingTotalVes: outstanding.totalVes.toFixed(2),
      },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'LOAN_DISBURSED',
      entityName: 'Loan',
      entityId: id,
      newValues: {
        disbursementDate: disbursementDate.toISOString(),
        referenceCode: reference,
        principalVes: loan.principalVes.toString(),
        paymentVes: payment.toFixed(2),
        installments: schedule.length,
        totalInterestVes: outstanding.interestVes.toFixed(2),
      },
    });
  });
  return { ...(await getLoanDetail(id)), idempotent: false };
}

export function toInstallmentLike(inst: {
  id: string;
  installmentNumber: number;
  dueDate: Date;
  principalDueVes: { toString(): string } | null;
  interestDueVes: { toString(): string } | null;
  paidPrincipalVes: { toString(): string };
  paidInterestVes: { toString(): string };
}) {
  return {
    id: inst.id,
    installmentNumber: inst.installmentNumber,
    dueDate: inst.dueDate,
    principalDueVes: dec(inst.principalDueVes?.toString() ?? '0'),
    interestDueVes: dec(inst.interestDueVes?.toString() ?? '0'),
    paidPrincipalVes: dec(inst.paidPrincipalVes.toString()),
    paidInterestVes: dec(inst.paidInterestVes.toString()),
  };
}

export async function refreshLoanOutstanding(tx: Prisma.TransactionClient, loanId: string) {
  const installments = await tx.loanInstallment.findMany({ where: { loanId } });
  const outstanding = outstandingOf(installments.map(toInstallmentLike));
  const loan = await tx.loan.findUnique({ where: { id: loanId } });
  const nextStatus =
    loan && (loan.status === 'ACTIVE' || loan.status === 'PAID')
      ? outstanding.totalVes.lessThanOrEqualTo(0)
        ? 'PAID'
        : 'ACTIVE'
      : loan?.status;
  await tx.loan.update({
    where: { id: loanId },
    data: {
      outstandingPrincipalVes: outstanding.principalVes.toFixed(2),
      outstandingTotalVes: outstanding.totalVes.toFixed(2),
      ...(nextStatus ? { status: nextStatus } : {}),
    },
  });
  return outstanding;
}

export async function updateInstallmentAfterAllocation(
  tx: Prisma.TransactionClient,
  installmentId: string,
  deltaPrincipal: Decimal,
  deltaInterest: Decimal,
  paymentDate: Date,
) {
  const inst = await tx.loanInstallment.findUnique({ where: { id: installmentId } });
  if (!inst) throw new LoanError('Cuota no encontrada', 404);
  const paidPrincipal = cents(dec(inst.paidPrincipalVes.toString()).plus(deltaPrincipal));
  const paidInterest = cents(dec(inst.paidInterestVes.toString()).plus(deltaInterest));
  const duePrincipal = dec(inst.principalDueVes?.toString() ?? '0');
  const dueInterest = dec(inst.interestDueVes?.toString() ?? '0');
  const fullyPaid =
    paidPrincipal.greaterThanOrEqualTo(duePrincipal) &&
    paidInterest.greaterThanOrEqualTo(dueInterest);
  const paidSomething = paidPrincipal.plus(paidInterest).greaterThan(0);
  await tx.loanInstallment.update({
    where: { id: installmentId },
    data: {
      paidPrincipalVes: paidPrincipal.toFixed(2),
      paidInterestVes: paidInterest.toFixed(2),
      paidAmountVes: paidPrincipal.plus(paidInterest).toFixed(2),
      status: fullyPaid ? 'PAID' : paidSomething ? 'PARTIAL' : 'PENDING',
      paidAt: fullyPaid ? paymentDate : null,
    },
  });
}

/**
 * Aplica un pago dentro de una transacción existente (manual o nómina).
 * Idempotente por referencia única global.
 */
export async function applyLoanPaymentTx(
  tx: Prisma.TransactionClient,
  params: {
    loanId: string;
    amountVes: string;
    referenceCode: string;
    paymentDate: Date;
    source: 'MANUAL' | 'PAYROLL' | 'WITHDRAWAL_CROSS';
    payrollBatchId?: string | null;
    actor: Actor;
  },
) {
  const reference = params.referenceCode.trim().toUpperCase();
  const existing = await tx.loanPayment.findUnique({ where: { referenceCode: reference } });
  const duplicate = checkPaymentDuplicate(existing, {
    loanId: params.loanId,
    amountVes: params.amountVes,
  });
  if (duplicate === 'same' && existing) return { payment: existing, idempotent: true };
  if (duplicate === 'conflict') {
    throw new LoanError(
      `La referencia ${reference} ya existe con otro monto o préstamo; pago no aplicado`,
      409,
    );
  }
  const loan = await tx.loan.findUnique({ where: { id: params.loanId } });
  if (!loan) throw new LoanError('Préstamo no encontrado', 404);
  if (loan.status !== 'ACTIVE') {
    throw new LoanError(`Solo se abona a un préstamo activo (estado ${loan.status})`, 409);
  }
  const installments = await tx.loanInstallment.findMany({
    where: { loanId: params.loanId },
    orderBy: { installmentNumber: 'asc' },
  });
  if (installments.length === 0 || installments.every((i) => i.principalDueVes === null)) {
    throw new LoanError(
      'Este préstamo no tiene tabla de amortización en VES (demo/heredado); no admite abonos',
      422,
    );
  }
  let allocation;
  try {
    allocation = allocatePayment(
      installments.map(toInstallmentLike),
      cents(params.amountVes),
    );
  } catch (error) {
    throw new LoanError((error as Error).message, 422);
  }
  const payment = await tx.loanPayment.create({
    data: {
      loanId: params.loanId,
      amountVes: cents(params.amountVes).toFixed(2),
      principalVes: allocation.principalVes.toFixed(2),
      interestVes: allocation.interestVes.toFixed(2),
      referenceCode: reference,
      paymentDate: params.paymentDate,
      source: params.source,
      payrollBatchId: params.payrollBatchId ?? null,
      allocations: allocation.allocations as unknown as Prisma.InputJsonValue,
      createdById: params.actor.id,
    },
  });
  for (const alloc of allocation.allocations) {
    await updateInstallmentAfterAllocation(
      tx,
      alloc.installmentId,
      dec(alloc.principalVes),
      dec(alloc.interestVes),
      params.paymentDate,
    );
  }
  // Liberación de garantía por la porción de capital.
  if (allocation.principalVes.greaterThan(0)) {
    const account = await ensureAccount(tx, loan.memberId);
    await tx.savingsLedger.create({
      data: {
        accountId: account.id,
        transactionType: 'LOAN_GUARANTEE_RELEASE',
        amountVes: allocation.principalVes.toFixed(2),
        referenceCode: `PAGO-${reference}-LIBERACION`,
        description: `Liberación de garantía por pago ${reference}`,
        transactionDate: params.paymentDate,
        createdById: params.actor.id,
        payrollBatchId: params.payrollBatchId ?? null,
      },
    });
    await refreshAccountSummary(tx, account.id);
  }
  const outstanding = await refreshLoanOutstanding(tx, params.loanId);
  await auditTx(tx, {
    userId: params.actor.id,
    action: 'LOAN_PAYMENT_CREATED',
    entityName: 'LoanPayment',
    entityId: payment.id,
    newValues: {
      loanId: params.loanId,
      amountVes: cents(params.amountVes).toFixed(2),
      principalVes: allocation.principalVes.toFixed(2),
      interestVes: allocation.interestVes.toFixed(2),
      referenceCode: reference,
      source: params.source,
      payrollBatchId: params.payrollBatchId ?? null,
      outstandingTotalVes: outstanding.totalVes.toFixed(2),
    },
  });
  return { payment, idempotent: false };
}

export async function registerLoanPayment(
  loanId: string,
  input: { amountVes: string; referenceCode: string; paymentDate?: string | null },
  actor: Actor,
) {
  const paymentDate = input.paymentDate ? new Date(input.paymentDate) : new Date();
  if (Number.isNaN(paymentDate.getTime())) throw new LoanError('Fecha de pago inválida', 422);
  if (!input.referenceCode?.trim()) throw new LoanError('La referencia del pago es obligatoria', 422);
  const result = await prisma.$transaction((tx) =>
    applyLoanPaymentTx(tx, {
      loanId,
      amountVes: input.amountVes,
      referenceCode: input.referenceCode,
      paymentDate,
      source: 'MANUAL',
      actor,
    }),
  );
  return { ...(await getLoanDetail(loanId)), paymentId: result.payment.id, idempotent: result.idempotent };
}

/** Deshace un pago dentro de una transacción (reverso manual o de lote). */
export async function reverseLoanPaymentTx(
  tx: Prisma.TransactionClient,
  paymentId: string,
  reason: string,
  actor: Actor,
  options: { segregationOverride?: boolean } = {},
) {
  const original = await tx.loanPayment.findUnique({
    where: { id: paymentId },
    include: { reversedBy: { select: { id: true } }, loan: true },
  });
  if (!original) throw new LoanError('Pago no encontrado', 404);
  if (original.isReversal) throw new LoanError('Un reverso no se reversa', 409);
  if (original.reversedBy) throw new LoanError('Este pago ya fue reversado', 409);
  const allocations = (original.allocations ?? []) as unknown as PaymentAllocation[];
  const reversal = await tx.loanPayment.create({
    data: {
      loanId: original.loanId,
      amountVes: original.amountVes.toString(),
      principalVes: original.principalVes.toString(),
      interestVes: original.interestVes.toString(),
      referenceCode: `REV-${original.referenceCode}`,
      paymentDate: new Date(),
      source: original.source,
      payrollBatchId: original.payrollBatchId,
      allocations: original.allocations as Prisma.InputJsonValue,
      createdById: actor.id,
      isReversal: true,
      reversalOfId: original.id,
      reversalReason: reason,
    },
  });
  for (const alloc of allocations) {
    await updateInstallmentAfterAllocation(
      tx,
      alloc.installmentId,
      dec(alloc.principalVes).negated(),
      dec(alloc.interestVes).negated(),
      new Date(),
    );
  }
  if (dec(original.principalVes.toString()).greaterThan(0)) {
    const account = await ensureAccount(tx, original.loan.memberId);
    const release = await tx.savingsLedger.findUnique({
      where: {
        accountId_referenceCode: {
          accountId: account.id,
          referenceCode: `PAGO-${original.referenceCode}-LIBERACION`,
        },
      },
    });
    if (release && !release.isReversal) {
      const already = await tx.savingsLedger.findUnique({
        where: { reversalOfId: release.id },
        select: { id: true },
      });
      if (!already) {
        await tx.savingsLedger.create({
          data: {
            accountId: account.id,
            transactionType: 'LOAN_GUARANTEE_RELEASE',
            amountVes: original.principalVes.toString(),
            referenceCode: `REV-PAGO-${original.referenceCode}-LIBERACION`,
            description: `Reverso de liberación de garantía del pago ${original.referenceCode}`,
            transactionDate: new Date(),
            createdById: actor.id,
            isReversal: true,
            reversalOfId: release.id,
            reversalReason: reason,
            payrollBatchId: original.payrollBatchId,
          },
        });
        await refreshAccountSummary(tx, account.id);
      }
    }
  }
  const outstanding = await refreshLoanOutstanding(tx, original.loanId);
  await auditTx(tx, {
    userId: actor.id,
    action: 'LOAN_PAYMENT_REVERSED',
    entityName: 'LoanPayment',
    entityId: original.id,
    newValues: {
      loanId: original.loanId,
      referenceCode: original.referenceCode,
      reason,
      segregationOverride: options.segregationOverride ?? false,
      outstandingTotalVes: outstanding.totalVes.toFixed(2),
    },
  });
  return reversal;
}

export async function reverseLoanPayment(paymentId: string, reason: string, actor: Actor) {
  const original = await prisma.loanPayment.findUnique({ where: { id: paymentId } });
  if (!original) throw new LoanError('Pago no encontrado', 404);
  const decision = canActSegregated({
    actorId: actor.id,
    actorRole: actor.role,
    createdById: original.createdById,
    reason,
    actionLabel: 'reversarlo',
  });
  if (!decision.allowed) throw new LoanError(decision.reason ?? 'Sin permiso', 403);
  if (!reason || reason.trim().length < 5) {
    throw new LoanError('El motivo del reverso es obligatorio', 422);
  }
  await prisma.$transaction((tx) =>
    reverseLoanPaymentTx(tx, paymentId, reason.trim(), actor, {
      segregationOverride: decision.segregationOverride,
    }),
  );
  return getLoanDetail(original.loanId);
}

/** Préstamo activo más antiguo del socio con saldo (para abono por nómina). */
export async function oldestActiveLoanWithBalance(
  client: Prisma.TransactionClient | typeof prisma,
  memberId: string,
) {
  const loans = await client.loan.findMany({
    where: { memberId, status: 'ACTIVE' },
    orderBy: [{ disbursedAt: 'asc' }, { createdAt: 'asc' }],
    include: { installments: true },
  });
  for (const loan of loans) {
    if (loan.installments.length === 0 || loan.installments.every((i) => i.principalDueVes === null)) {
      continue;
    }
    const outstanding = outstandingOf(loan.installments.map(toInstallmentLike));
    if (outstanding.totalVes.greaterThan(0)) {
      return { loan, outstanding };
    }
  }
  return null;
}

export function serializeLoanSummary(
  loan: {
    id: string;
    memberId: string;
    principalVes: { toString(): string };
    interestRate: { toString(): string };
    termCount: number;
    frequency: string;
    status: string;
    purpose: string | null;
    requestedAt: Date | null;
    approvedAt: Date | null;
    rejectionReason: string | null;
    disbursedAt: Date | null;
    disbursementReference: string | null;
    paymentVes: { toString(): string } | null;
    outstandingPrincipalVes: { toString(): string };
    outstandingTotalVes: { toString(): string };
    member?: { fullName: string; nationalId: string | null } | null;
    loanType?: { name: string } | null;
  },
  installments: Array<{
    id: string;
    installmentNumber: number;
    dueDate: Date;
    principalDueVes: { toString(): string } | null;
    interestDueVes: { toString(): string } | null;
    paidPrincipalVes: { toString(): string };
    paidInterestVes: { toString(): string };
  }> = [],
) {
  const now = new Date();
  let overdueCount = 0;
  let maxDaysOverdue = 0;
  let paidCount = 0;
  for (const inst of installments) {
    const derived = installmentStatus(toInstallmentLike(inst), now);
    if (derived.status === 'OVERDUE') {
      overdueCount += 1;
      maxDaysOverdue = Math.max(maxDaysOverdue, derived.daysOverdue);
    }
    if (derived.status === 'PAID') paidCount += 1;
  }
  return {
    id: loan.id,
    memberId: loan.memberId,
    memberName: loan.member?.fullName ?? null,
    memberCedula: loan.member?.nationalId ?? null,
    loanTypeName: loan.loanType?.name ?? null,
    principalVes: loan.principalVes.toString(),
    interestRate: loan.interestRate.toString(),
    termCount: loan.termCount,
    frequency: loan.frequency,
    status: loan.status,
    purpose: loan.purpose,
    requestedAt: loan.requestedAt?.toISOString() ?? null,
    approvedAt: loan.approvedAt?.toISOString() ?? null,
    rejectionReason: loan.rejectionReason,
    disbursedAt: loan.disbursedAt?.toISOString() ?? null,
    disbursementReference: loan.disbursementReference,
    paymentVes: loan.paymentVes?.toString() ?? null,
    outstandingPrincipalVes: loan.outstandingPrincipalVes.toString(),
    outstandingTotalVes: loan.outstandingTotalVes.toString(),
    installmentsTotal: installments.length,
    installmentsPaid: paidCount,
    installmentsOverdue: overdueCount,
    maxDaysOverdue,
  };
}

export async function listLoans(filters: { status?: string | null; memberId?: string | null }) {
  const loans = await prisma.loan.findMany({
    where: {
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
    },
    orderBy: [{ createdAt: 'desc' }],
    take: 200,
    include: {
      member: { select: { fullName: true, nationalId: true } },
      loanType: { select: { name: true } },
      installments: true,
    },
  });
  return loans.map((loan) => serializeLoanSummary(loan, loan.installments));
}

export async function getLoanDetail(id: string) {
  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      member: { select: { fullName: true, nationalId: true, email: true } },
      loanType: true,
      requestedBy: { select: { fullName: true, email: true } },
      approvedByUser: { select: { fullName: true, email: true } },
      disbursedBy: { select: { fullName: true, email: true } },
      installments: { orderBy: { installmentNumber: 'asc' } },
      payments: {
        orderBy: [{ paymentDate: 'asc' }, { createdAt: 'asc' }],
        include: {
          createdBy: { select: { fullName: true, email: true } },
          reversedBy: { select: { id: true, referenceCode: true } },
        },
      },
    },
  });
  if (!loan) throw new LoanError('Préstamo no encontrado', 404);
  const now = new Date();
  const outstanding = outstandingOf(loan.installments.map(toInstallmentLike));
  return {
    loan: {
      ...serializeLoanSummary(loan, loan.installments),
      memberEmail: loan.member.email,
      loanType: {
        id: loan.loanType.id,
        name: loan.loanType.name,
        maxInstallments: loan.loanType.maxInstallments,
        annualInterestRate: loan.loanType.annualInterestRate.toString(),
        maxHaberesPercentage: loan.loanType.maxHaberesPercentage.toString(),
      },
      requestedBy: loan.requestedBy,
      approvedBy: loan.approvedByUser,
      disbursedBy: loan.disbursedBy,
      seniorityExceptionReason: loan.seniorityExceptionReason,
      outstandingPrincipalCalcVes: outstanding.principalVes.toFixed(2),
      outstandingInterestCalcVes: outstanding.interestVes.toFixed(2),
      outstandingTotalCalcVes: outstanding.totalVes.toFixed(2),
    },
    installments: loan.installments.map((inst) => {
      const derived = installmentStatus(toInstallmentLike(inst), now);
      return {
        id: inst.id,
        installmentNumber: inst.installmentNumber,
        dueDate: inst.dueDate.toISOString(),
        principalDueVes: inst.principalDueVes?.toString() ?? null,
        interestDueVes: inst.interestDueVes?.toString() ?? null,
        totalDueVes: inst.totalDueVes?.toString() ?? null,
        paidPrincipalVes: inst.paidPrincipalVes.toString(),
        paidInterestVes: inst.paidInterestVes.toString(),
        paidAmountVes: inst.paidAmountVes?.toString() ?? '0',
        status: inst.principalDueVes === null ? inst.status : derived.status,
        daysOverdue: derived.daysOverdue,
      };
    }),
    payments: loan.payments.map((payment) => ({
      id: payment.id,
      amountVes: payment.amountVes.toString(),
      principalVes: payment.principalVes.toString(),
      interestVes: payment.interestVes.toString(),
      referenceCode: payment.referenceCode,
      paymentDate: payment.paymentDate.toISOString(),
      source: payment.source,
      isReversal: payment.isReversal,
      reversalReason: payment.reversalReason,
      status: payment.isReversal ? 'REVERSO' : payment.reversedBy ? 'REVERTIDO' : 'REGISTRADO',
      createdBy: payment.createdBy,
    })),
  };
}

export async function memberLoanSummary(memberId: string) {
  const loans = await prisma.loan.findMany({
    where: { memberId },
    orderBy: [{ createdAt: 'desc' }],
    include: {
      member: { select: { fullName: true, nationalId: true } },
      loanType: { select: { name: true } },
      installments: true,
    },
  });
  const summaries = loans.map((loan) => serializeLoanSummary(loan, loan.installments));
  const active = summaries.filter((l) => l.status === 'ACTIVE');
  return {
    loans: summaries,
    activeCount: active.length,
    outstandingPrincipalVes: active
      .reduce((acc, l) => acc.plus(dec(l.outstandingPrincipalVes)), new Decimal(0))
      .toFixed(2),
    outstandingTotalVes: active
      .reduce((acc, l) => acc.plus(dec(l.outstandingTotalVes)), new Decimal(0))
      .toFixed(2),
  };
}
