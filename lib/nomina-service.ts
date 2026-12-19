// Fase 2: servicio de nómina sobre Prisma.
// La vista previa es EFÍMERA (no escribe); la confirmación revalida todo en
// servidor y acredita el lote completo en una sola transacción (todo o nada).
import crypto from 'crypto';
import prisma from './prisma';
import {
  buildLoanPayments,
  buildMovements,
  normalizePeriod,
  parsePayrollCsv,
  serializeTotals,
  validatePreview,
  PreviewResult,
} from './nomina';
import { checkDuplicateReference, canReverseAporte } from './socios';
import { MEMBER_ROLE, ensureAccount, refreshAccountSummary, auditTx } from './socios-service';
import {
  applyLoanPaymentTx,
  LoanError,
  oldestActiveLoanWithBalance,
  reverseLoanPaymentTx,
} from './prestamos-service';

export interface PayrollInput {
  content: string;
  fileName?: string | null;
  period: string;
  accreditationDate: string;
  employerReference?: string | null;
  declaredTotal?: string | null;
}

export class PayrollError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 422, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function fileHash(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

async function loadPreview(input: PayrollInput) {
  const period = normalizePeriod(input.period);
  if (!period) {
    throw new PayrollError('Período inválido (ejemplo: 2026-12-Q1)', 422);
  }
  const accreditationDate = new Date(input.accreditationDate);
  if (Number.isNaN(accreditationDate.getTime())) {
    throw new PayrollError('Fecha de acreditación inválida', 422);
  }
  const parsed = parsePayrollCsv(input.content);
  const socios = await prisma.user.findMany({
    where: { internalRole: MEMBER_ROLE },
    select: { id: true, nationalId: true, fullName: true, status: true, employeeCode: true },
  });
  // Fase 3: préstamo activo más antiguo con saldo por socio (para abonos).
  const activeLoanBySocioId = new Map<string, { loanId: string; outstandingTotalVes: string }>();
  const needsLoanCheck = parsed.rows.some(
    (r) => r.loanPayment != null && Number(r.loanPayment) > 0,
  );
  if (needsLoanCheck) {
    for (const socio of socios) {
      const active = await oldestActiveLoanWithBalance(prisma, socio.id);
      if (active) {
        activeLoanBySocioId.set(socio.id, {
          loanId: active.loan.id,
          outstandingTotalVes: active.outstanding.totalVes.toFixed(2),
        });
      }
    }
  }
  const preview = validatePreview(parsed, socios, input.declaredTotal, activeLoanBySocioId);
  const hash = fileHash(input.content);
  const existingBatch = await prisma.payrollBatch.findUnique({
    where: { period_fileHash: { period, fileHash: hash } },
    select: { id: true, status: true, confirmedAt: true },
  });
  return { period, accreditationDate, parsed, preview, hash, existingBatch };
}

export function serializePreview(
  preview: PreviewResult,
  extra: { period: string; hash: string; existingBatch: unknown },
) {
  return {
    period: extra.period,
    fileHash: extra.hash,
    duplicateBatch: extra.existingBatch ?? null,
    canConfirm: preview.canConfirm && !extra.existingBatch,
    errors: preview.errors,
    totals: serializeTotals(preview.totals),
    declaredTotal: preview.declaredTotal,
    declaredDifference: preview.declaredDifference,
    rows: preview.rows.map((r) => ({
      line: r.line,
      cedula: r.cedula ?? r.cedulaRaw,
      socioId: r.socioId,
      socioName: r.socioName,
      socioStatus: r.socioStatus,
      employeeCode: r.employeeCode,
      member: r.member,
      employer: r.employer,
      voluntary: r.voluntary,
      loanPayment: r.loanPayment,
      loanId: r.loanId,
      loanOutstandingVes: r.loanOutstandingVes,
      errors: r.errors,
    })),
  };
}

export async function previewPayroll(input: PayrollInput) {
  const { period, preview, hash, existingBatch } = await loadPreview(input);
  return serializePreview(preview, { period, hash, existingBatch });
}

export async function confirmPayroll(
  input: PayrollInput,
  actor: { id: string; role: string | null | undefined },
) {
  const { period, accreditationDate, preview, hash, existingBatch } = await loadPreview(input);
  if (existingBatch) {
    throw new PayrollError(
      existingBatch.status === 'REVERSED'
        ? 'Este archivo ya fue cargado y reversado para el período; no se puede re-acreditar el mismo lote'
        : 'Este archivo ya fue confirmado para el período; no se duplicó ningún aporte',
      409,
      { batchId: existingBatch.id },
    );
  }
  if (!preview.canConfirm) {
    throw new PayrollError('El lote no pasó la validación; revisa la vista previa', 422, {
      errors: preview.errors,
      rows: preview.rows.filter((r) => r.errors.length > 0),
    });
  }
  const movements = buildMovements(period, preview.rows);
  const loanPayments = buildLoanPayments(period, preview.rows);
  if (movements.length === 0 && loanPayments.length === 0) {
    throw new PayrollError('El lote no tiene movimientos', 422);
  }

  try {
    const batch = await prisma.$transaction(async (tx) => {
      const created = await tx.payrollBatch.create({
        data: {
          period,
          accreditationDate,
          employerReference: input.employerReference?.trim() || null,
          fileName: input.fileName ?? null,
          fileHash: hash,
          totalMemberVes: preview.totals.member.toFixed(4),
          totalEmployerVes: preview.totals.employer.toFixed(4),
          totalVoluntaryVes: preview.totals.voluntary.toFixed(4),
          totalLoanPaymentVes: preview.totals.loanPayment.toFixed(4),
          totalGrandVes: preview.totals.grand.toFixed(4),
          declaredTotalVes: preview.declaredTotal,
          rowCount: preview.rows.length,
          movementCount: movements.length + loanPayments.length,
          status: 'CONFIRMED',
          uploadedById: actor.id,
          confirmedById: actor.id,
        },
      });

      const touchedAccounts = new Set<string>();
      for (const movement of movements) {
        const account = await ensureAccount(tx, movement.socioId);
        const existing = await tx.savingsLedger.findUnique({
          where: {
            accountId_referenceCode: {
              accountId: account.id,
              referenceCode: movement.referenceCode,
            },
          },
        });
        const duplicate = checkDuplicateReference(existing, movement);
        if (duplicate !== 'new') {
          throw new PayrollError(
            duplicate === 'same'
              ? `La referencia ${movement.referenceCode} ya fue acreditada; lote no aplicado`
              : `Conflicto: la referencia ${movement.referenceCode} existe con otro monto; lote no aplicado`,
            409,
          );
        }
        await tx.savingsLedger.create({
          data: {
            accountId: account.id,
            transactionType: movement.transactionType,
            amountVes: movement.amountVes,
            referenceCode: movement.referenceCode,
            description: `Nómina ${period}${input.employerReference ? ` · ${input.employerReference.trim()}` : ''}`,
            transactionDate: accreditationDate,
            createdById: actor.id,
            payrollBatchId: created.id,
          },
        });
        touchedAccounts.add(account.id);
      }
      for (const accountId of touchedAccounts) {
        await refreshAccountSummary(tx, accountId);
      }
      // Fase 3: abonos a préstamo dentro de la misma transacción del lote.
      for (const loanPayment of loanPayments) {
        try {
          await applyLoanPaymentTx(tx, {
            loanId: loanPayment.loanId,
            amountVes: loanPayment.amountVes,
            referenceCode: loanPayment.referenceCode,
            paymentDate: accreditationDate,
            source: 'PAYROLL',
            payrollBatchId: created.id,
            actor,
          });
        } catch (error) {
          if (error instanceof LoanError) {
            throw new PayrollError(error.message, error.status);
          }
          throw error;
        }
      }
      await auditTx(tx, {
        userId: actor.id,
        action: 'PAYROLL_BATCH_CONFIRMED',
        entityName: 'PayrollBatch',
        entityId: created.id,
        newValues: {
          period,
          fileHash: hash,
          employerReference: input.employerReference ?? null,
          totals: serializeTotals(preview.totals),
          rowCount: preview.rows.length,
          movementCount: movements.length + loanPayments.length,
          loanPaymentCount: loanPayments.length,
        },
      });
      return created;
    });
    return serializeBatch(batch);
  } catch (error) {
    if (error instanceof PayrollError) throw error;
    if ((error as { code?: string })?.code === 'P2002') {
      throw new PayrollError('Este lote o alguna referencia ya existe; no se duplicó nada', 409);
    }
    throw error;
  }
}

export function serializeBatch(batch: {
  id: string;
  period: string;
  accreditationDate: Date;
  employerReference: string | null;
  fileName: string | null;
  fileHash: string;
  totalMemberVes: { toString(): string };
  totalEmployerVes: { toString(): string };
  totalVoluntaryVes: { toString(): string };
  totalLoanPaymentVes?: { toString(): string } | null;
  totalGrandVes: { toString(): string };
  declaredTotalVes: { toString(): string } | null;
  rowCount: number;
  movementCount: number;
  status: string;
  confirmedById: string | null;
  reversedById: string | null;
  reversalReason: string | null;
  confirmedAt: Date;
  reversedAt: Date | null;
  confirmedBy?: { fullName: string; email: string } | null;
  reversedBy?: { fullName: string; email: string } | null;
}) {
  return {
    id: batch.id,
    period: batch.period,
    accreditationDate: batch.accreditationDate.toISOString(),
    employerReference: batch.employerReference,
    fileName: batch.fileName,
    fileHash: batch.fileHash,
    totals: {
      member: batch.totalMemberVes.toString(),
      employer: batch.totalEmployerVes.toString(),
      voluntary: batch.totalVoluntaryVes.toString(),
      loanPayment: batch.totalLoanPaymentVes?.toString() ?? '0',
      grand: batch.totalGrandVes.toString(),
    },
    declaredTotal: batch.declaredTotalVes?.toString() ?? null,
    rowCount: batch.rowCount,
    movementCount: batch.movementCount,
    status: batch.status,
    confirmedBy: batch.confirmedBy ?? null,
    reversedBy: batch.reversedBy ?? null,
    reversalReason: batch.reversalReason,
    confirmedAt: batch.confirmedAt.toISOString(),
    reversedAt: batch.reversedAt?.toISOString() ?? null,
  };
}

export async function reversePayrollBatch(
  batchId: string,
  reason: string,
  actor: { id: string; role: string | null | undefined },
) {
  const batch = await prisma.payrollBatch.findUnique({ where: { id: batchId } });
  if (!batch) throw new PayrollError('Lote no encontrado', 404);
  if (batch.status === 'REVERSED') throw new PayrollError('Este lote ya fue reversado', 409);

  const decision = canReverseAporte({
    actorId: actor.id,
    actorRole: actor.role,
    createdById: batch.confirmedById,
    reason,
  });
  if (!decision.allowed) throw new PayrollError(decision.reason ?? 'Sin permiso', 403);

  const entries = await prisma.savingsLedger.findMany({
    where: { payrollBatchId: batchId, isReversal: false },
    include: { reversedBy: { select: { id: true } } },
  });
  const loanPayments = await prisma.loanPayment.findMany({
    where: { payrollBatchId: batchId, isReversal: false },
    include: { reversedBy: { select: { id: true } } },
  });
  if (entries.length === 0 && loanPayments.length === 0) {
    throw new PayrollError('El lote no tiene movimientos', 422);
  }
  if (entries.some((e) => e.reversedBy) || loanPayments.some((pay) => pay.reversedBy)) {
    throw new PayrollError('Algún movimiento del lote ya fue reversado individualmente', 409);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const touchedAccounts = new Set<string>();
    for (const original of entries) {
      await tx.savingsLedger.create({
        data: {
          accountId: original.accountId,
          transactionType: original.transactionType,
          amountVes: original.amountVes.toString(),
          referenceCode: `REV-${original.referenceCode ?? original.id}`,
          description: `Reverso lote nómina ${batch.period}`,
          transactionDate: new Date(),
          createdById: actor.id,
          isReversal: true,
          reversalOfId: original.id,
          reversalReason: reason,
          payrollBatchId: batch.id,
        },
      });
      touchedAccounts.add(original.accountId);
    }
    for (const accountId of touchedAccounts) {
      await refreshAccountSummary(tx, accountId);
    }
    // Fase 3: reversar también los abonos a préstamo del lote.
    for (const loanPayment of loanPayments) {
      await reverseLoanPaymentTx(tx, loanPayment.id, reason, actor, {
        segregationOverride: decision.segregationOverride,
      });
    }
    const result = await tx.payrollBatch.update({
      where: { id: batch.id },
      data: {
        status: 'REVERSED',
        reversedById: actor.id,
        reversalReason: reason,
        reversedAt: new Date(),
      },
    });
    await auditTx(tx, {
      userId: actor.id,
      action: 'PAYROLL_BATCH_REVERSED',
      entityName: 'PayrollBatch',
      entityId: batch.id,
      newValues: {
        period: batch.period,
        reason,
        movementCount: entries.length + loanPayments.length,
        loanPaymentCount: loanPayments.length,
        segregationOverride: decision.segregationOverride,
      },
    });
    return result;
  });
  return serializeBatch(updated);
}
