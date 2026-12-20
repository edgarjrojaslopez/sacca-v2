// Fase 1: servicio de socios/haberes sobre Prisma.
// Decisión de consistencia: SavingsAccount es un RESUMEN derivado; la fuente
// de verdad es SavingsLedger. Cada alta/reverso recalcula el resumen desde
// el ledger dentro de la misma transacción que inserta el movimiento.
import { Prisma } from '@prisma/client';
import prisma from './prisma';
import { computeHaberes, serializeHaberes } from './socios';

export const MEMBER_ROLE = 'member';

export function serializeSocio(user: {
  id: string;
  nationalId: string | null;
  employeeCode: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  employer: string | null;
  jobTitle: string | null;
  hireDate: Date | null;
  membershipDate: Date | null;
  status: string;
  bankAccount: string | null;
  monthlySalaryVes: { toString(): string };
  beneficiaries: unknown;
  createdAt: Date;
}) {
  return {
    id: user.id,
    nationalId: user.nationalId,
    employeeCode: user.employeeCode,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    employer: user.employer,
    jobTitle: user.jobTitle,
    hireDate: user.hireDate?.toISOString() ?? null,
    membershipDate: user.membershipDate?.toISOString() ?? null,
    status: user.status,
    bankAccount: user.bankAccount,
    monthlySalaryVes: user.monthlySalaryVes.toString(),
    beneficiaries: user.beneficiaries ?? [],
    createdAt: user.createdAt.toISOString(),
  };
}

export async function findSocio(id: string) {
  return prisma.user.findFirst({ where: { id, internalRole: MEMBER_ROLE } });
}

export async function ensureAccount(tx: Prisma.TransactionClient, memberId: string) {
  const existing = await tx.savingsAccount.findUnique({ where: { memberId } });
  if (existing) return existing;
  return tx.savingsAccount.create({ data: { memberId } });
}

/** Recalcula el resumen SavingsAccount desde el ledger (misma transacción). */
export async function refreshAccountSummary(tx: Prisma.TransactionClient, accountId: string) {
  const entries = await tx.savingsLedger.findMany({
    where: { accountId },
    select: { transactionType: true, amountVes: true, isReversal: true, haberesBucket: true },
  });
  const h = computeHaberes(entries);
  await tx.savingsAccount.update({
    where: { id: accountId },
    data: {
      memberContributionVes: h.memberContributionVes.toFixed(4),
      employerContributionVes: h.employerContributionVes.toFixed(4),
      voluntarySavingsVes: h.voluntarySavingsVes.toFixed(4),
      dividendsVes: h.dividendsVes.toFixed(4),
      blockedAmountVes: h.blockedAmountVes.toFixed(4),
    },
  });
  return h;
}

export async function getHaberes(memberId: string) {
  const account = await prisma.savingsAccount.findUnique({ where: { memberId } });
  if (!account) {
    return {
      account: null,
      haberes: serializeHaberes(computeHaberes([])),
      entries: [] as never[],
    };
  }
  const entries = await prisma.savingsLedger.findMany({
    where: { accountId: account.id },
    orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      createdBy: { select: { id: true, fullName: true, email: true } },
      reversedBy: { select: { id: true, referenceCode: true } },
      reversalOf: { select: { id: true, referenceCode: true } },
    },
  });
  return { account, haberes: serializeHaberes(computeHaberes(entries)), entries };
}

export function serializeEntry(entry: {
  id: string;
  transactionType: string;
  amountVes: { toString(): string };
  referenceCode: string | null;
  description: string | null;
  transactionDate: Date;
  createdAt: Date;
  isReversal: boolean;
  reversalOfId: string | null;
  reversalReason: string | null;
  createdBy?: { id: string; fullName: string; email: string } | null;
  reversedBy?: { id: string; referenceCode: string | null } | null;
  reversalOf?: { id: string; referenceCode: string | null } | null;
}) {
  return {
    id: entry.id,
    transactionType: entry.transactionType,
    amountVes: entry.amountVes.toString(),
    referenceCode: entry.referenceCode,
    description: entry.description,
    transactionDate: entry.transactionDate.toISOString(),
    createdAt: entry.createdAt.toISOString(),
    isReversal: entry.isReversal,
    reversalOfId: entry.reversalOfId,
    reversalReason: entry.reversalReason,
    createdBy: entry.createdBy ?? null,
    reversedBy: entry.reversedBy ?? null,
    reversalOf: entry.reversalOf ?? null,
    status: entry.isReversal ? 'REVERSO' : entry.reversedBy ? 'REVERTIDO' : 'REGISTRADO',
  };
}

export async function auditTx(
  tx: Prisma.TransactionClient,
  entry: {
    userId?: string;
    action: string;
    entityName: string;
    entityId: string;
    newValues?: Prisma.InputJsonValue;
  },
) {
  await tx.auditLog.create({ data: entry });
}
