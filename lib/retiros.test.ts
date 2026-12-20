import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import { computeHaberes } from './socios';
import { canActSegregated } from './prestamos';
import {
  allocateBuckets,
  allocateLiquidationCross,
  availableForPartialWithdrawal,
  BucketBalances,
  canWriteWithdrawal,
  checkWithdrawalPaymentDuplicate,
  DEFAULT_WITHDRAWAL_CONFIG,
  evaluateLiquidation,
  evaluatePartialWithdrawal,
  liquidationDebtOf,
} from './retiros';

const buckets = (over: Partial<Record<keyof BucketBalances, string>> = {}): BucketBalances => ({
  memberVes: new Decimal(over.memberVes ?? '6000'),
  employerVes: new Decimal(over.employerVes ?? '6000'),
  voluntaryVes: new Decimal(over.voluntaryVes ?? '1500'),
  dividendsVes: new Decimal(over.dividendsVes ?? '0'),
  blockedVes: new Decimal(over.blockedVes ?? '0'),
});

const partialInput = (over: Record<string, unknown> = {}) => ({
  memberStatus: 'ACTIVE',
  membershipDate: new Date('2025-01-15'),
  buckets: buckets(),
  amountVes: new Decimal('5000'),
  lastPaidPartialAt: null,
  hasOpenPartial: false,
  config: DEFAULT_WITHDRAWAL_CONFIG,
  now: new Date('2026-12-20'),
  ...over,
});

describe('retiros: disponible y tope', () => {
  it('disponible = 80% de haberes menos bloqueado (13.500 -> 10.800)', () => {
    const { availableVes, maxPartialVes } = availableForPartialWithdrawal(
      buckets(),
      DEFAULT_WITHDRAWAL_CONFIG,
    );
    expect(availableVes.toFixed(2)).toBe('10800.00');
    expect(maxPartialVes.toFixed(2)).toBe('10800.00');
  });

  it('con préstamo bloqueado de 7.000 el disponible baja a 3.800 y nunca toca la garantía', () => {
    const b = buckets({ blockedVes: '7000' });
    expect(availableForPartialWithdrawal(b, DEFAULT_WITHDRAWAL_CONFIG).availableVes.toFixed(2)).toBe(
      '3800.00',
    );
    const tooMuch = evaluatePartialWithdrawal(
      partialInput({ buckets: b, amountVes: new Decimal('3800.01') }),
    );
    expect(tooMuch.eligible).toBe(false);
    const exact = evaluatePartialWithdrawal(
      partialInput({ buckets: b, amountVes: new Decimal('3800') }),
    );
    expect(exact.eligible).toBe(true);
  });

  it('tope configurable 50% del disponible limita el máximo a 5.400', () => {
    const config = { ...DEFAULT_WITHDRAWAL_CONFIG, partialCapPercentage: new Decimal(50) };
    const { maxPartialVes } = availableForPartialWithdrawal(buckets(), config);
    expect(maxPartialVes.toFixed(2)).toBe('5400.00');
  });

  it('retiro de 11.000 sobre disponible 10.800 se rechaza', () => {
    const result = evaluatePartialWithdrawal(
      partialInput({ amountVes: new Decimal('11000') }),
    );
    expect(result.eligible).toBe(false);
    expect(result.errors.join(' ')).toContain('10800.00');
  });
});

describe('retiros: orden de cubetas voluntario -> socio -> patronal', () => {
  it('5.000 descuenta voluntario 1.500 y socio 3.500; patronal intacto', () => {
    expect(allocateBuckets(buckets(), new Decimal('5000'))).toEqual([
      { bucket: 'VOLUNTARY', amountVes: '1500.00' },
      { bucket: 'MEMBER', amountVes: '3500.00' },
    ]);
  });

  it('10.800 descuenta voluntario, socio y parte del patronal sin negativos', () => {
    expect(allocateBuckets(buckets(), new Decimal('10800'))).toEqual([
      { bucket: 'VOLUNTARY', amountVes: '1500.00' },
      { bucket: 'MEMBER', amountVes: '6000.00' },
      { bucket: 'EMPLOYER', amountVes: '3300.00' },
    ]);
  });

  it('los saldos por cubeta derivados del ledger cuadran tras el retiro y su reverso', () => {
    const aportes = [
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '6000' },
      { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: '6000' },
      { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: '1500' },
    ];
    const retiro = [
      { transactionType: 'PARTIAL_WITHDRAWAL', amountVes: '1500', haberesBucket: 'VOLUNTARY' },
      { transactionType: 'PARTIAL_WITHDRAWAL', amountVes: '3500', haberesBucket: 'MEMBER' },
    ];
    const despues = computeHaberes([...aportes, ...retiro]);
    expect(despues.voluntarySavingsVes.toFixed(2)).toBe('0.00');
    expect(despues.memberContributionVes.toFixed(2)).toBe('2500.00');
    expect(despues.employerContributionVes.toFixed(2)).toBe('6000.00');
    expect(despues.totalVes.toFixed(2)).toBe('8500.00');
    expect(despues.availableVes.toFixed(2)).toBe('6800.00');

    const reverso = retiro.map((e) => ({ ...e, isReversal: true }));
    const restaurado = computeHaberes([...aportes, ...retiro, ...reverso]);
    expect(restaurado.totalVes.toFixed(2)).toBe('13500.00');
    expect(restaurado.memberContributionVes.toFixed(2)).toBe('6000.00');
    expect(restaurado.voluntarySavingsVes.toFixed(2)).toBe('1500.00');
    expect(restaurado.availableVes.toFixed(2)).toBe('10800.00');
  });
});

describe('retiros: antigüedad y frecuencia', () => {
  it('antigüedad menor a 6 meses bloquea el parcial', () => {
    const result = evaluatePartialWithdrawal(
      partialInput({ membershipDate: new Date('2026-09-01') }),
    );
    expect(result.eligible).toBe(false);
    expect(result.errors.join(' ')).toContain('Antigüedad insuficiente');
  });

  it('sin fecha de ingreso no se puede verificar antigüedad', () => {
    const result = evaluatePartialWithdrawal(partialInput({ membershipDate: null }));
    expect(result.eligible).toBe(false);
  });

  it('frecuencia: segundo parcial antes de 6 meses se bloquea con fecha próxima', () => {
    const result = evaluatePartialWithdrawal(
      partialInput({
        lastPaidPartialAt: new Date('2026-01-15'),
        now: new Date('2026-06-01'),
        membershipDate: new Date('2024-01-15'),
      }),
    );
    expect(result.eligible).toBe(false);
    expect(result.nextAllowedAt?.toISOString().slice(0, 10)).toBe('2026-07-15');
    const allowed = evaluatePartialWithdrawal(
      partialInput({
        lastPaidPartialAt: new Date('2026-01-15'),
        now: new Date('2026-07-15'),
        membershipDate: new Date('2024-01-15'),
      }),
    );
    expect(allowed.eligible).toBe(true);
  });

  it('socio no activo o con solicitud abierta no puede retirar', () => {
    expect(evaluatePartialWithdrawal(partialInput({ memberStatus: 'RETIRED' })).eligible).toBe(false);
    expect(evaluatePartialWithdrawal(partialInput({ hasOpenPartial: true })).eligible).toBe(false);
  });
});

describe('retiros: liquidación total', () => {
  const totalBuckets = buckets({
    memberVes: '8000',
    employerVes: '8000',
    voluntaryVes: '4000',
    blockedVes: '5000',
  });

  it('haberes 20.000 - deuda 5.000 = neto 15.000, cubetas a cero', () => {
    const result = evaluateLiquidation({
      memberStatus: 'ACTIVE',
      buckets: totalBuckets,
      debtVes: new Decimal('5000'),
    });
    expect(result.eligible).toBe(true);
    expect(result.haberesTotalVes.toFixed(2)).toBe('20000.00');
    expect(result.netVes.toFixed(2)).toBe('15000.00');
    expect(
      result.bucketAllocations.reduce((acc, a) => acc + Number(a.amountVes), 0),
    ).toBe(20000);
  });

  it('deuda mayor que haberes bloquea y muestra saldo a cobrar, sin neto negativo', () => {
    const result = evaluateLiquidation({
      memberStatus: 'ACTIVE',
      buckets: totalBuckets,
      debtVes: new Decimal('21000'),
    });
    expect(result.eligible).toBe(false);
    expect(result.amountOwedByMemberVes.toFixed(2)).toBe('1000.00');
    expect(result.netVes.toFixed(2)).toBe('0.00');
    expect(result.errors.join(' ')).toContain('saldo a cobrar');
  });

  it('deuda de liquidación = capital vigente + interés vencido, sin interés futuro', () => {
    const now = new Date('2026-12-20');
    const installments = [
      {
        id: '1',
        installmentNumber: 1,
        dueDate: new Date('2026-11-20'),
        principalDueVes: new Decimal('2500'),
        interestDueVes: new Decimal('100'),
        paidPrincipalVes: new Decimal('0'),
        paidInterestVes: new Decimal('0'),
      },
      {
        id: '2',
        installmentNumber: 2,
        dueDate: new Date('2027-01-20'),
        principalDueVes: new Decimal('2500'),
        interestDueVes: new Decimal('200'),
        paidPrincipalVes: new Decimal('0'),
        paidInterestVes: new Decimal('0'),
      },
    ];
    const debt = liquidationDebtOf(installments, now);
    expect(debt.principalVes.toFixed(2)).toBe('5000.00');
    expect(debt.overdueInterestVes.toFixed(2)).toBe('100.00');
    expect(debt.totalVes.toFixed(2)).toBe('5100.00');

    const cross = allocateLiquidationCross(installments, now);
    expect(cross.principalVes.toFixed(2)).toBe('5000.00');
    expect(cross.interestVes.toFixed(2)).toBe('100.00');
    expect(cross.allocations).toEqual([
      { installmentId: '1', installmentNumber: 1, principalVes: '2500.00', interestVes: '100.00' },
      { installmentId: '2', installmentNumber: 2, principalVes: '2500.00', interestVes: '0.00' },
    ]);
  });

  it('reverso de liquidación restaura cubetas y bloqueado en el ledger', () => {
    const aportes = [
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '8000' },
      { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: '8000' },
      { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: '4000' },
      { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: '5000' },
    ];
    const liquidacion = [
      { transactionType: 'LOAN_GUARANTEE_RELEASE', amountVes: '5000' },
      { transactionType: 'TOTAL_WITHDRAWAL', amountVes: '4000', haberesBucket: 'VOLUNTARY' },
      { transactionType: 'TOTAL_WITHDRAWAL', amountVes: '8000', haberesBucket: 'MEMBER' },
      { transactionType: 'TOTAL_WITHDRAWAL', amountVes: '8000', haberesBucket: 'EMPLOYER' },
    ];
    const despues = computeHaberes([...aportes, ...liquidacion]);
    expect(despues.totalVes.toFixed(2)).toBe('0.00');
    expect(despues.blockedAmountVes.toFixed(2)).toBe('0.00');

    const reverso = liquidacion.map((e) => ({ ...e, isReversal: true }));
    const restaurado = computeHaberes([...aportes, ...liquidacion, ...reverso]);
    expect(restaurado.totalVes.toFixed(2)).toBe('20000.00');
    expect(restaurado.blockedAmountVes.toFixed(2)).toBe('5000.00');
    expect(restaurado.memberContributionVes.toFixed(2)).toBe('8000.00');
  });
});

describe('retiros: idempotencia, segregación y auditor', () => {
  it('misma referencia y monto en el mismo retiro = reintento; otro monto/retiro = conflicto', () => {
    const existing = {
      id: 'w1',
      paymentReference: 'RET-001',
      amountVes: '5000.00',
      status: 'PAID',
    };
    expect(checkWithdrawalPaymentDuplicate(existing, { withdrawalId: 'w1', amountVes: '5000' })).toBe('same');
    expect(checkWithdrawalPaymentDuplicate(existing, { withdrawalId: 'w1', amountVes: '4000' })).toBe('conflict');
    expect(checkWithdrawalPaymentDuplicate(existing, { withdrawalId: 'w2', amountVes: '5000' })).toBe('conflict');
    expect(checkWithdrawalPaymentDuplicate(null, { withdrawalId: 'w1', amountVes: '5000' })).toBe('new');
  });

  it('quien crea no aprueba ni reversa; super_admin con motivo es override', () => {
    const own = canActSegregated({
      actorId: 'u1',
      actorRole: 'board',
      createdById: 'u1',
      reason: 'motivo válido',
      actionLabel: 'aprobarlo',
    });
    expect(own.allowed).toBe(false);
    const override = canActSegregated({
      actorId: 'u1',
      actorRole: 'super_admin',
      createdById: 'u1',
      reason: 'motivo válido',
      actionLabel: 'reversarlo',
    });
    expect(override.allowed).toBe(true);
    expect(override.segregationOverride).toBe(true);
    const other = canActSegregated({
      actorId: 'u2',
      actorRole: 'board',
      createdById: 'u1',
      reason: null,
      actionLabel: 'aprobarlo',
    });
    expect(other.allowed).toBe(true);
  });

  it('auditor es solo lectura', () => {
    expect(canWriteWithdrawal('auditor')).toBe(false);
    expect(canWriteWithdrawal('super_admin')).toBe(true);
    expect(canWriteWithdrawal('board')).toBe(true);
    expect(canWriteWithdrawal(null)).toBe(false);
    const auditorSegregation = canActSegregated({
      actorId: 'a1',
      actorRole: 'auditor',
      createdById: 'u1',
      reason: 'motivo válido',
      actionLabel: 'aprobarlo',
    });
    expect(auditorSegregation.allowed).toBe(false);
  });
});
