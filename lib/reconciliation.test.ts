import { describe, expect, it } from 'vitest';
import {
  compareToBaseline,
  expectedBuckets,
  grandTotal,
  isKnownTransactionType,
  reconcileMembers,
} from './reconciliation';

describe('expectedBuckets', () => {
  it('recalcula la cuenta del escenario seed sin diferencias', () => {
    // Réplica exacta de scripts/seed-scenario.js (cuenta + 6 movimientos).
    const { buckets, unknownTypes } = expectedBuckets([
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 15000 },
      { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: 30000 },
      { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: 5000 },
      { transactionType: 'DIVIDEND_CREDIT', amountVes: 250 },
      { transactionType: 'PARTIAL_WITHDRAWAL', amountVes: 3000 },
      { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: 40000 },
    ]);

    expect(unknownTypes).toEqual([]);
    expect(buckets).toEqual({
      memberContributionVes: 15000,
      employerContributionVes: 30000,
      voluntarySavingsVes: 2000,
      dividendsVes: 250,
      blockedAmountVes: 40000,
    });
  });

  it('marca tipos de transacción desconocidos', () => {
    const { unknownTypes } = expectedBuckets([
      { transactionType: 'WEIRD_TYPE', amountVes: 10 },
    ]);
    expect(unknownTypes).toEqual(['WEIRD_TYPE']);
  });

  it('liquida los buckets disponibles en el retiro total', () => {
    const { buckets } = expectedBuckets([
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 1000 },
      { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: 500 },
      { transactionType: 'TOTAL_WITHDRAWAL', amountVes: 1500 },
    ]);
    expect(buckets.memberContributionVes).toBe(0);
    expect(buckets.voluntarySavingsVes).toBe(0);
    expect(buckets.blockedAmountVes).toBe(0);
  });

  it('un retiro total no toca blockedAmountVes', () => {
    const { buckets } = expectedBuckets([
      { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: 40000 },
      { transactionType: 'TOTAL_WITHDRAWAL', amountVes: 0 },
    ]);
    expect(buckets.blockedAmountVes).toBe(40000);
  });

  it('la liberación de garantía descuenta del bloqueo', () => {
    const { buckets } = expectedBuckets([
      { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: 40000 },
      { transactionType: 'LOAN_GUARANTEE_RELEASE', amountVes: 15000 },
    ]);
    expect(buckets.blockedAmountVes).toBe(25000);
  });

  it('redondea ruido de punto flotante a 4 decimales', () => {
    const { buckets } = expectedBuckets([
      { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: 0.1 },
      { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: 0.2 },
    ]);
    expect(buckets.voluntarySavingsVes).toBe(0.3);
  });
});

describe('reconcileMembers', () => {
  it('aprueba cuando el ledger recalculado coincide con los saldos', () => {
    const report = reconcileMembers([
      {
        memberId: 'socio-1',
        actual: {
          memberContributionVes: 15000,
          employerContributionVes: 30000,
          voluntarySavingsVes: 2000,
          dividendsVes: 250,
          blockedAmountVes: 40000,
        },
        movements: [
          { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 15000 },
          { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: 30000 },
          { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: 5000 },
          { transactionType: 'DIVIDEND_CREDIT', amountVes: 250 },
          { transactionType: 'PARTIAL_WITHDRAWAL', amountVes: 3000 },
          { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: 40000 },
        ],
      },
    ]);

    expect(report.ok).toBe(true);
    expect(report.members[0].ok).toBe(true);
    expect(report.movementCount).toBe(6);
    expect(grandTotal(report.totals.actual)).toBe(87250);
  });

  it('reporta la diferencia bucket a bucket con tolerancia 0', () => {
    const report = reconcileMembers([
      {
        memberId: 'socio-2',
        actual: { memberContributionVes: 900 },
        movements: [
          { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 1000 },
        ],
      },
    ]);

    expect(report.ok).toBe(false);
    expect(report.members[0].diff.memberContributionVes).toBe(100);
    expect(report.members[0].ok).toBe(false);
    expect(report.totals.expected.memberContributionVes).toBe(1000);
    expect(report.totals.actual.memberContributionVes).toBe(900);
  });

  it('falla si el ledger tiene tipos desconocidos', () => {
    const report = reconcileMembers([
      {
        memberId: 'socio-3',
        actual: {},
        movements: [{ transactionType: 'OTRO', amountVes: 5 }],
      },
    ]);
    expect(report.ok).toBe(false);
    expect(report.unknownTypes).toEqual(['OTRO']);
  });

  it('falla si un mismo socio aparece dos veces', () => {
    const report = reconcileMembers([
      { memberId: 'dup', actual: {}, movements: [] },
      { memberId: 'dup', actual: {}, movements: [] },
    ]);
    expect(report.ok).toBe(false);
    expect(report.duplicateMemberIds).toEqual(['dup']);
  });

  it('concilia un conjunto vacío (sin datos migrados aún)', () => {
    const report = reconcileMembers([]);
    expect(report.ok).toBe(true);
    expect(report.movementCount).toBe(0);
    expect(grandTotal(report.totals.expected)).toBe(0);
  });
});

describe('compareToBaseline', () => {
  it('aprueba igualdad exacta', () => {
    expect(compareToBaseline(100.5, 100.5).ok).toBe(true);
  });

  it('rechaza cualquier diferencia (tolerancia 0)', () => {
    const check = compareToBaseline(100.5, 100.51);
    expect(check.ok).toBe(false);
    expect(check.diff).toBe(-0.01);
  });
});

describe('isKnownTransactionType', () => {
  it('acepta los 8 tipos del enum', () => {
    expect(isKnownTransactionType('MEMBER_CONTRIBUTION')).toBe(true);
    expect(isKnownTransactionType('TOTAL_WITHDRAWAL')).toBe(true);
  });

  it('rechaza tipos fuera del enum', () => {
    expect(isKnownTransactionType('WEIRD_TYPE')).toBe(false);
  });
});
