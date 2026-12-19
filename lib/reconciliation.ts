// Lógica pura de conciliación para las Fases 3 y 5 del plan de migración
// SUDECA (docs/designs/sudeca-mapping-and-migration.md, §4).
//
// Sin acceso a base de datos: los registros llegan como entradas planas, de modo
// que las mismas reglas sirven para conciliar staging (Fase 3) y las tablas
// definitivas (Fase 5), y puedan unit-testearse en lib/reconciliation.test.ts.
//
// Reglas de mapeo transactionType → bucket de savings_accounts:
//
//   MEMBER_CONTRIBUTION     → memberContributionVes   (+)
//   EMPLOYER_CONTRIBUTION   → employerContributionVes (+)
//   VOLUNTARY_DEPOSIT       → voluntarySavingsVes     (+)
//   DIVIDEND_CREDIT         → dividendsVes            (+)
//   PARTIAL_WITHDRAWAL      → voluntarySavingsVes     (−)
//   LOAN_GUARANTEE_LOCK     → blockedAmountVes        (+)
//   LOAN_GUARANTEE_RELEASE  → blockedAmountVes        (−)
//   TOTAL_WITHDRAWAL        → liquidación (ver LIQUIDATION_ORDER)
//
// Supuestos (confirmados contra scripts/seed-scenario.js, única implementación
// existente de escritura en savings_accounts):
//   - Un retiro parcial descuenta del ahorro voluntario.
//   - Un bloqueo por garantía incrementa blockedAmountVes sin tocar los otros
//     buckets: el dinero sigue siendo del socio, solo que restringido.
//   - Un retiro total (baja) liquida los buckets disponibles en LIQUIDATION_ORDER
//     y no toca blockedAmountVes: la garantía se libera con
//     LOAN_GUARANTEE_RELEASE. Con un retiro total real (importe = saldo
//     disponible) todos los buckets disponibles quedan en 0, independientemente
//     del orden.
// Si los estatutos cambian estas reglas, se ajustan aquí (un solo punto).

import { LEDGER_TRANSACTION_TYPES, roundToFourDecimals } from './savings';
import { dec } from './money';

export const BUCKET_KEYS = [
  'memberContributionVes',
  'employerContributionVes',
  'voluntarySavingsVes',
  'dividendsVes',
  'blockedAmountVes',
] as const;

export type BucketKey = (typeof BUCKET_KEYS)[number];

export type AccountBuckets = Record<BucketKey, number>;

export interface LedgerMovement {
  transactionType: string;
  amountVes: number | string;
}

export interface MemberRecord {
  memberId: string;
  actual: Partial<AccountBuckets>;
  movements: readonly LedgerMovement[];
}

interface BucketRule {
  bucket: BucketKey;
  sign: 1 | -1;
}

const BUCKET_RULES: Readonly<Record<string, BucketRule | undefined>> = {
  MEMBER_CONTRIBUTION: { bucket: 'memberContributionVes', sign: 1 },
  EMPLOYER_CONTRIBUTION: { bucket: 'employerContributionVes', sign: 1 },
  VOLUNTARY_DEPOSIT: { bucket: 'voluntarySavingsVes', sign: 1 },
  DIVIDEND_CREDIT: { bucket: 'dividendsVes', sign: 1 },
  PARTIAL_WITHDRAWAL: { bucket: 'voluntarySavingsVes', sign: -1 },
  LOAN_GUARANTEE_LOCK: { bucket: 'blockedAmountVes', sign: 1 },
  LOAN_GUARANTEE_RELEASE: { bucket: 'blockedAmountVes', sign: -1 },
};

// Orden en que un retiro total consume los buckets disponibles.
export const LIQUIDATION_ORDER: readonly BucketKey[] = Object.freeze([
  'voluntarySavingsVes',
  'memberContributionVes',
  'employerContributionVes',
  'dividendsVes',
]);

export function emptyBuckets(): AccountBuckets {
  return {
    memberContributionVes: 0,
    employerContributionVes: 0,
    voluntarySavingsVes: 0,
    dividendsVes: 0,
    blockedAmountVes: 0,
  };
}

export interface ExpectedBucketsResult {
  buckets: AccountBuckets;
  unknownTypes: string[];
}

// Recalcula los buckets de una cuenta a partir de sus movimientos de ledger.
export function expectedBuckets(
  movements: readonly LedgerMovement[],
): ExpectedBucketsResult {
  const buckets = emptyBuckets();
  const unknownTypes = new Set<string>();

  for (const movement of movements) {
    const amount = dec(movement.amountVes.toString()).toNumber();

    if (movement.transactionType === 'TOTAL_WITHDRAWAL') {
      let remaining = amount;
      for (const key of LIQUIDATION_ORDER) {
        if (remaining <= 0) break;
        const take = Math.min(Math.max(buckets[key], 0), remaining);
        buckets[key] -= take;
        remaining -= take;
      }
      // Importe mayor que el saldo disponible: se descuenta del ahorro
      // voluntario y queda negativo, lo que la conciliación reporta.
      if (remaining > 0) buckets.voluntarySavingsVes -= remaining;
      continue;
    }

    const rule = BUCKET_RULES[movement.transactionType];
    if (!rule) {
      unknownTypes.add(movement.transactionType);
      continue;
    }
    buckets[rule.bucket] += rule.sign * amount;
  }

  for (const key of BUCKET_KEYS) {
    buckets[key] = roundToFourDecimals(buckets[key]);
  }

  return { buckets, unknownTypes: Array.from(unknownTypes).sort() };
}

export interface MemberCheck {
  memberId: string;
  expected: AccountBuckets;
  actual: AccountBuckets;
  /** expected − actual; 0 en todos los buckets significa conciliado. */
  diff: AccountBuckets;
  ok: boolean;
}

export interface ReconciliationReport {
  ok: boolean;
  members: MemberCheck[];
  totals: { expected: AccountBuckets; actual: AccountBuckets };
  movementCount: number;
  unknownTypes: string[];
  duplicateMemberIds: string[];
}

// Conciliación por socio (Fase 3.1) y por cuenta (Fase 5.1): recalcula desde
// el ledger y compara bucket a bucket contra el saldo reportado. Tolerancia 0
// tras redondear a 4 decimales (semántica NUMERIC(18,4)).
export function reconcileMembers(
  records: readonly MemberRecord[],
): ReconciliationReport {
  const members: MemberCheck[] = [];
  const totalsExpected = emptyBuckets();
  const totalsActual = emptyBuckets();
  const unknownTypes = new Set<string>();
  const seenMemberIds = new Set<string>();
  const duplicateMemberIds = new Set<string>();
  let movementCount = 0;

  for (const record of records) {
    if (seenMemberIds.has(record.memberId)) {
      duplicateMemberIds.add(record.memberId);
    }
    seenMemberIds.add(record.memberId);

    const expected = expectedBuckets(record.movements);
    for (const type of expected.unknownTypes) unknownTypes.add(type);
    movementCount += record.movements.length;

    const actual = emptyBuckets();
    for (const key of BUCKET_KEYS) {
      actual[key] = roundToFourDecimals(dec((record.actual[key] ?? 0).toString()).toString());
    }

    const diff = emptyBuckets();
    let ok = true;
    for (const key of BUCKET_KEYS) {
      diff[key] = roundToFourDecimals(expected.buckets[key] - actual[key]);
      if (diff[key] !== 0) ok = false;
      totalsExpected[key] = roundToFourDecimals(
        totalsExpected[key] + expected.buckets[key],
      );
      totalsActual[key] = roundToFourDecimals(totalsActual[key] + actual[key]);
    }

    members.push({
      memberId: record.memberId,
      expected: expected.buckets,
      actual,
      diff,
      ok,
    });
  }

  const ok =
    members.every((member) => member.ok) &&
    unknownTypes.size === 0 &&
    duplicateMemberIds.size === 0;

  return {
    ok,
    members,
    totals: { expected: totalsExpected, actual: totalsActual },
    movementCount,
    unknownTypes: Array.from(unknownTypes).sort(),
    duplicateMemberIds: Array.from(duplicateMemberIds).sort(),
  };
}

// Total general de haberes de un conjunto de buckets (los 5, porque
// blockedAmountVes sigue siendo patrimonio del socio, solo que restringido).
export function grandTotal(buckets: AccountBuckets): number {
  return roundToFourDecimals(
    BUCKET_KEYS.reduce((sum, key) => sum + buckets[key], 0),
  );
}

export interface BaselineCheck {
  baseline: number;
  actual: number;
  diff: number;
  ok: boolean;
}

// Conciliación global (Fase 3.2 / Fase 5.2) contra la línea base congelada
// en la Fase 0. Tolerancia 0.
export function compareToBaseline(
  actual: number,
  baseline: number,
): BaselineCheck {
  const roundedActual = roundToFourDecimals(actual);
  const diff = roundToFourDecimals(roundedActual - baseline);
  return { baseline, actual: roundedActual, diff, ok: diff === 0 };
}

// Devuelve los tipos de transacción que el ledger acepta (enum de Prisma),
// reutilizando la lista canónica de lib/savings.ts.
export function isKnownTransactionType(transactionType: string): boolean {
  return (LEDGER_TRANSACTION_TYPES as readonly string[]).includes(
    transactionType,
  );
}
