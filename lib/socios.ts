// Fase 1: lógica pura de socios y haberes (sin BD, testeable).
// El saldo SIEMPRE se deriva del ledger inmutable, en decimal (lib/money).
import Decimal from 'decimal.js';
import { dec, roundMoney } from './money';
import { canWriteInternal, InternalRole } from './rbac';

export const APORTE_TYPES = [
  'MEMBER_CONTRIBUTION',
  'EMPLOYER_CONTRIBUTION',
  'VOLUNTARY_DEPOSIT',
] as const;
export type AporteType = (typeof APORTE_TYPES)[number];

export const APORTE_LABELS: Record<AporteType, string> = {
  MEMBER_CONTRIBUTION: 'Aporte del socio',
  EMPLOYER_CONTRIBUTION: 'Aporte patronal',
  VOLUNTARY_DEPOSIT: 'Aporte voluntario',
};

export function isAporteType(value: string): value is AporteType {
  return (APORTE_TYPES as readonly string[]).includes(value);
}

export interface LedgerEntryLike {
  transactionType: string;
  amountVes: string | number | { toString(): string };
  isReversal?: boolean | null;
  // Fase 4: cubeta que descuenta un retiro (VOLUNTARY/MEMBER/EMPLOYER/DIVIDENDS).
  haberesBucket?: string | null;
}

const CREDIT = new Set([
  'MEMBER_CONTRIBUTION',
  'EMPLOYER_CONTRIBUTION',
  'VOLUNTARY_DEPOSIT',
  'DIVIDEND_CREDIT',
  'LOAN_GUARANTEE_RELEASE',
]);
const DEBIT = new Set(['PARTIAL_WITHDRAWAL', 'TOTAL_WITHDRAWAL', 'LOAN_GUARANTEE_LOCK']);

/** Efecto firmado de un movimiento; un reverso invierte el signo del original. */
export function signedEntryAmount(entry: LedgerEntryLike): Decimal {
  const amount = dec(entry.amountVes.toString());
  let signed: Decimal;
  if (CREDIT.has(entry.transactionType)) signed = amount;
  else if (DEBIT.has(entry.transactionType)) signed = amount.negated();
  else signed = new Decimal(0);
  return entry.isReversal ? signed.negated() : signed;
}

export interface Haberes {
  memberContributionVes: Decimal;
  employerContributionVes: Decimal;
  voluntarySavingsVes: Decimal;
  dividendsVes: Decimal;
  blockedAmountVes: Decimal;
  totalVes: Decimal;
  availableVes: Decimal;
}

/**
 * Saldos por tipo derivados del ledger.
 * - Cada aporte suma a su cubeta; su reverso resta de la misma cubeta.
 * - Retiros (Fase 4) restan de la cubeta indicada en haberesBucket
 *   (orden voluntario -> socio -> patronal) y del total; un retiro sin
 *   cubeta (heredado) resta solo del total.
 * - Disponible = 80% de (socio+patronal+voluntario) - bloqueado (specs.md),
 *   nunca negativo.
 */
export function computeHaberes(entries: readonly LedgerEntryLike[]): Haberes {
  let member = new Decimal(0);
  let employer = new Decimal(0);
  let voluntary = new Decimal(0);
  let dividends = new Decimal(0);
  let blocked = new Decimal(0);
  let total = new Decimal(0);

  for (const entry of entries) {
    const signed = signedEntryAmount(entry);
    switch (entry.transactionType) {
      case 'MEMBER_CONTRIBUTION':
        member = member.plus(signed);
        total = total.plus(signed);
        break;
      case 'EMPLOYER_CONTRIBUTION':
        employer = employer.plus(signed);
        total = total.plus(signed);
        break;
      case 'VOLUNTARY_DEPOSIT':
        voluntary = voluntary.plus(signed);
        total = total.plus(signed);
        break;
      case 'DIVIDEND_CREDIT':
        dividends = dividends.plus(signed);
        total = total.plus(signed);
        break;
      case 'PARTIAL_WITHDRAWAL':
      case 'TOTAL_WITHDRAWAL':
        total = total.plus(signed);
        if (entry.haberesBucket === 'MEMBER') member = member.plus(signed);
        else if (entry.haberesBucket === 'EMPLOYER') employer = employer.plus(signed);
        else if (entry.haberesBucket === 'VOLUNTARY') voluntary = voluntary.plus(signed);
        else if (entry.haberesBucket === 'DIVIDENDS') dividends = dividends.plus(signed);
        break;
      case 'LOAN_GUARANTEE_LOCK':
        blocked = blocked.plus(dec(entry.amountVes.toString()).times(entry.isReversal ? -1 : 1));
        break;
      case 'LOAN_GUARANTEE_RELEASE':
        blocked = blocked.minus(dec(entry.amountVes.toString()).times(entry.isReversal ? -1 : 1));
        break;
      default:
        break;
    }
  }

  const base = member.plus(employer).plus(voluntary);
  let available = base.times('0.8').minus(blocked);
  if (available.lessThan(0)) available = new Decimal(0);

  return {
    memberContributionVes: roundMoney(member),
    employerContributionVes: roundMoney(employer),
    voluntarySavingsVes: roundMoney(voluntary),
    dividendsVes: roundMoney(dividends),
    blockedAmountVes: roundMoney(blocked),
    totalVes: roundMoney(total),
    availableVes: roundMoney(available),
  };
}

export function serializeHaberes(h: Haberes): Record<string, string> {
  return {
    memberContributionVes: h.memberContributionVes.toFixed(4),
    employerContributionVes: h.employerContributionVes.toFixed(4),
    voluntarySavingsVes: h.voluntarySavingsVes.toFixed(4),
    dividendsVes: h.dividendsVes.toFixed(4),
    blockedAmountVes: h.blockedAmountVes.toFixed(4),
    totalVes: h.totalVes.toFixed(4),
    availableVes: h.availableVes.toFixed(4),
  };
}

/** Referencia normalizada para idempotencia (única por cuenta de haberes). */
export function normalizeReference(reference: string): string {
  return reference.trim().toUpperCase();
}

export type DuplicateCheck = 'new' | 'same' | 'conflict';

/** Misma referencia + mismo tipo/monto = reintento idempotente; si difiere, conflicto. */
export function checkDuplicateReference(
  existing: { transactionType: string; amountVes: string | number | { toString(): string } } | null,
  incoming: { transactionType: string; amountVes: string },
): DuplicateCheck {
  if (!existing) return 'new';
  const sameAmount = dec(existing.amountVes.toString()).equals(dec(incoming.amountVes));
  return existing.transactionType === incoming.transactionType && sameAmount ? 'same' : 'conflict';
}

export interface ReverseDecision {
  allowed: boolean;
  segregationOverride: boolean;
  reason?: string;
}

/**
 * Segregación de funciones del reverso:
 * - Auditor (solo lectura) y roles sin escritura: rechazado.
 * - Quien registró el aporte no puede reversarlo, salvo super_admin con
 *   motivo obligatorio (queda marcado como override en AuditLog). Esto
 *   permite operar instalaciones con un solo administrador sin perder
 *   trazabilidad; con un segundo usuario interno rige la segregación plena.
 */
export function canReverseAporte(params: {
  actorId: string;
  actorRole: string | null | undefined;
  createdById: string | null | undefined;
  reason: string;
}): ReverseDecision {
  if (!canWriteInternal(params.actorRole)) {
    return { allowed: false, segregationOverride: false, reason: 'Rol sin permiso de escritura' };
  }
  if (!params.reason || params.reason.trim().length < 5) {
    return { allowed: false, segregationOverride: false, reason: 'El motivo del reverso es obligatorio' };
  }
  if (params.createdById && params.createdById === params.actorId) {
    if (params.actorRole === InternalRole.SuperAdmin) {
      return { allowed: true, segregationOverride: true };
    }
    return {
      allowed: false,
      segregationOverride: false,
      reason: 'Quien registró el aporte no puede reversarlo; debe hacerlo otro usuario interno',
    };
  }
  return { allowed: true, segregationOverride: false };
}
