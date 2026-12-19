import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import {
  allocatePayment,
  availableForLoan,
  buildSchedule,
  canActSegregated,
  checkPaymentDuplicate,
  DEFAULT_LOAN_CONFIG,
  estimatePayment,
  evaluateEligibility,
  installmentStatus,
  membershipMonths,
  outstandingOf,
} from './prestamos';
import { buildLoanPayments, parsePayrollCsv, payrollTotals, validatePreview } from './nomina';
import { canWriteInternal } from './rbac';

const baseEligibility = {
  memberStatus: 'ACTIVE',
  membershipDate: new Date('2020-02-01'),
  monthlySalaryVes: new Decimal(15000),
  haberesBaseVes: new Decimal(13500),
  blockedVes: new Decimal(0),
  currentMonthlyPaymentsVes: new Decimal(0),
  amountVes: new Decimal(7000),
  termCount: 12,
  maxInstallments: 60,
  frequency: 'MONTHLY' as const,
  annualRatePct: new Decimal(12),
  loanTypePercentage: new Decimal(80),
  config: DEFAULT_LOAN_CONFIG,
  now: new Date('2026-12-19'),
};

describe('amortización francesa', () => {
  it('cuota exacta 7000 al 12% a 12 meses = 621.94 y capital suma exacto', () => {
    const schedule = buildSchedule({
      principalVes: '7000',
      annualRatePct: 12,
      termCount: 12,
      frequency: 'MONTHLY',
      disbursementDate: new Date('2026-12-19'),
    });
    expect(schedule).toHaveLength(12);
    expect(schedule[0].totalVes.toFixed(2)).toBe('621.94');
    expect(schedule[0].principalVes.toFixed(2)).toBe('551.94');
    expect(schedule[0].interestVes.toFixed(2)).toBe('70.00');
    expect(schedule[11].totalVes.toFixed(2)).toBe('621.98');
    const principalSum = schedule.reduce((acc, r) => acc.plus(r.principalVes), new Decimal(0));
    expect(principalSum.toFixed(2)).toBe('7000.00');
    expect(schedule[11].balanceAfterVes.toFixed(2)).toBe('0.00');
    expect(schedule[0].dueDate.toISOString().slice(0, 10)).toBe('2027-01-19');
  });

  it('quincenal vence cada 14 días y tasa 0 reparte el capital', () => {
    const schedule = buildSchedule({
      principalVes: '1000',
      annualRatePct: 0,
      termCount: 4,
      frequency: 'BIWEEKLY',
      disbursementDate: new Date('2026-12-19'),
    });
    expect(schedule.map((r) => r.totalVes.toFixed(2))).toEqual([
      '250.00',
      '250.00',
      '250.00',
      '250.00',
    ]);
    expect(schedule[0].dueDate.toISOString().slice(0, 10)).toBe('2027-01-02');
    expect(
      estimatePayment({
        principalVes: '7000',
        annualRatePct: 12,
        termCount: 12,
        frequency: 'MONTHLY',
      }).toFixed(2),
    ).toBe('621.94');
  });
});

describe('disponibilidad 80% con bloqueado', () => {
  it('13500 de haberes sin bloqueo: disponible 10800', () => {
    const { availableVes } = availableForLoan({
      haberesBaseVes: new Decimal(13500),
      blockedVes: new Decimal(0),
      configPercentage: new Decimal(80),
      loanTypePercentage: new Decimal(80),
    });
    expect(availableVes.toFixed(2)).toBe('10800.00');
  });

  it('tras desembolsar 7000 y pagar la cuota 1, bloqueado 6448.06 y disponible 4351.94', () => {
    const { availableVes } = availableForLoan({
      haberesBaseVes: new Decimal(13500),
      blockedVes: new Decimal('6448.06'),
      configPercentage: new Decimal(80),
      loanTypePercentage: new Decimal(80),
    });
    expect(availableVes.toFixed(2)).toBe('4351.94');
  });

  it('tipo al 50% limita más que la configuración al 80%', () => {
    const { percentage, availableVes } = availableForLoan({
      haberesBaseVes: new Decimal(10000),
      blockedVes: new Decimal(0),
      configPercentage: new Decimal(80),
      loanTypePercentage: new Decimal(50),
    });
    expect(percentage.toFixed(0)).toBe('50');
    expect(availableVes.toFixed(2)).toBe('5000.00');
  });
});

describe('elegibilidad: antigüedad, capacidad y monto', () => {
  it('solicitud válida de la prueba en vivo', () => {
    const result = evaluateEligibility(baseEligibility);
    expect(result.eligible).toBe(true);
    expect(result.paymentVes.toFixed(2)).toBe('621.94');
    expect(result.availableVes.toFixed(2)).toBe('10800.00');
    expect(result.capacityLimitVes.toFixed(2)).toBe('6000.00');
    expect(result.mandatoryContributionVes.toFixed(2)).toBe('1500.00');
    expect(result.totalDiscountVes.toFixed(2)).toBe('2121.94');
  });

  it('monto 12000 supera el 80% y se rechaza con el máximo', () => {
    const result = evaluateEligibility({ ...baseEligibility, amountVes: new Decimal(12000) });
    expect(result.eligible).toBe(false);
    expect(result.errors.join(' ')).toContain('10800.00');
  });

  it('antigüedad menor a 6 meses bloquea; excepción super_admin con motivo pasa', () => {
    const recent = { ...baseEligibility, membershipDate: new Date('2026-10-01') };
    expect(membershipMonths(recent.membershipDate, recent.now)).toBe(2);
    expect(evaluateEligibility(recent).eligible).toBe(false);
    const excepted = evaluateEligibility({
      ...recent,
      seniorityException: { actorRole: 'super_admin', reason: 'Emergencia de salud' },
    });
    expect(excepted.eligible).toBe(true);
    expect(excepted.seniorityExceptionUsed).toBe(true);
    const notAdmin = evaluateEligibility({
      ...recent,
      seniorityException: { actorRole: 'board', reason: 'Emergencia de salud' },
    });
    expect(notAdmin.eligible).toBe(false);
  });

  it('capacidad: salario bajo o cuotas vigentes altas bloquean', () => {
    const lowSalary = evaluateEligibility({
      ...baseEligibility,
      monthlySalaryVes: new Decimal(2000),
    });
    expect(lowSalary.eligible).toBe(false);
    expect(lowSalary.errors.join(' ')).toContain('Capacidad de descuento');
    const noSalary = evaluateEligibility({
      ...baseEligibility,
      monthlySalaryVes: new Decimal(0),
    });
    expect(noSalary.eligible).toBe(false);
    expect(noSalary.errors.join(' ')).toContain('salario');
  });

  it('socio no activo y plazo mayor al máximo bloquean', () => {
    expect(evaluateEligibility({ ...baseEligibility, memberStatus: 'RETIRED' }).eligible).toBe(false);
    expect(evaluateEligibility({ ...baseEligibility, termCount: 61 }).eligible).toBe(false);
  });
});

describe('aplicación de pagos y cancelación', () => {
  const schedule = buildSchedule({
    principalVes: '7000',
    annualRatePct: 12,
    termCount: 12,
    frequency: 'MONTHLY',
    disbursementDate: new Date('2026-12-19'),
  });
  const installments = schedule.map((row) => ({
    id: `cuota-${row.installmentNumber}`,
    installmentNumber: row.installmentNumber,
    dueDate: row.dueDate,
    principalDueVes: row.principalVes,
    interestDueVes: row.interestVes,
    paidPrincipalVes: new Decimal(0),
    paidInterestVes: new Decimal(0),
  }));

  it('pago de la cuota 1: interés 70 y capital 551.94; saldo capital 6448.06', () => {
    const allocation = allocatePayment(installments, new Decimal('621.94'));
    expect(allocation.interestVes.toFixed(2)).toBe('70.00');
    expect(allocation.principalVes.toFixed(2)).toBe('551.94');
    expect(allocation.allocations).toHaveLength(1);
    const after = installments.map((inst) =>
      inst.installmentNumber === 1
        ? {
            ...inst,
            paidPrincipalVes: new Decimal(allocation.allocations[0].principalVes),
            paidInterestVes: new Decimal(allocation.allocations[0].interestVes),
          }
        : inst,
    );
    expect(outstandingOf(after).principalVes.toFixed(2)).toBe('6448.06');
    expect(installmentStatus(after[0], new Date('2026-12-19')).status).toBe('PAID');
  });

  it('pago parcial cubre primero el interés; pago mayor al saldo se rechaza', () => {
    const partial = allocatePayment(installments, new Decimal('100'));
    expect(partial.interestVes.toFixed(2)).toBe('70.00');
    expect(partial.principalVes.toFixed(2)).toBe('30.00');
    expect(() => allocatePayment(installments, new Decimal('99999'))).toThrow(/supera el saldo/);
  });

  it('cancelar todo el saldo deja el préstamo en cero', () => {
    const total = outstandingOf(installments).totalVes;
    expect(total.toFixed(2)).toBe('7463.32');
    const allocation = allocatePayment(installments, total);
    expect(allocation.principalVes.toFixed(2)).toBe('7000.00');
    expect(allocation.interestVes.toFixed(2)).toBe('463.32');
    expect(allocation.allocations).toHaveLength(12);
  });

  it('cuota vencida marca mora con días', () => {
    const derived = installmentStatus(installments[0], new Date('2027-02-18'));
    expect(derived.status).toBe('OVERDUE');
    expect(derived.daysOverdue).toBe(30);
  });
});

describe('segregación, idempotencia y auditor', () => {
  it('quien crea no aprueba; super_admin con motivo es override', () => {
    expect(
      canActSegregated({
        actorId: 'u1',
        actorRole: 'board',
        createdById: 'u1',
        reason: 'ok motivo',
        actionLabel: 'aprobarla',
      }).allowed,
    ).toBe(false);
    const override = canActSegregated({
      actorId: 'u1',
      actorRole: 'super_admin',
      createdById: 'u1',
      reason: 'Instalación con un solo administrador',
      actionLabel: 'aprobarla',
    });
    expect(override.allowed).toBe(true);
    expect(override.segregationOverride).toBe(true);
    expect(
      canActSegregated({
        actorId: 'u2',
        actorRole: 'board',
        createdById: 'u1',
        actionLabel: 'aprobarla',
      }).allowed,
    ).toBe(true);
  });

  it('auditor no puede escribir (aprobar, desembolsar, pagar, reversar)', () => {
    expect(canWriteInternal('auditor')).toBe(false);
    expect(
      canActSegregated({
        actorId: 'aud1',
        actorRole: 'auditor',
        createdById: 'u1',
        reason: 'motivo válido',
        actionLabel: 'reversarlo',
      }).allowed,
    ).toBe(false);
  });

  it('misma referencia de pago y monto = idempotente; otro monto = conflicto', () => {
    const existing = { loanId: 'L1', amountVes: '621.9400', isReversal: false };
    expect(checkPaymentDuplicate(existing, { loanId: 'L1', amountVes: '621.94' })).toBe('same');
    expect(checkPaymentDuplicate(existing, { loanId: 'L1', amountVes: '100.00' })).toBe('conflict');
    expect(checkPaymentDuplicate(null, { loanId: 'L1', amountVes: '621.94' })).toBe('new');
  });
});

describe('abono por nómina', () => {
  const csv =
    'cedula,aporte_socio,aporte_patronal,aporte_voluntario,abono_prestamo\n' +
    'V-99999999,100.00,150.00,0.00,621.94\n';
  const socios = [
    { id: 'socio-f3', nationalId: 'V-99999999', fullName: 'Prueba Fase 3', status: 'ACTIVE' },
  ];

  it('parsea abono_prestamo y el total del lote lo incluye: 871.94', () => {
    const parsed = parsePayrollCsv(csv);
    expect(parsed.fileErrors).toEqual([]);
    expect(parsed.rows[0].loanPayment).toBe('621.9400');
    const totals = payrollTotals(parsed.rows);
    expect(totals.loanPayment.toFixed(2)).toBe('621.94');
    expect(totals.grand.toFixed(2)).toBe('871.94');
  });

  it('previa válida con préstamo activo y saldo suficiente; referencia determinística', () => {
    const parsed = parsePayrollCsv(csv);
    const preview = validatePreview(parsed, socios, '871.94', new Map([
      ['socio-f3', { loanId: 'L1', outstandingTotalVes: '6841.38' }],
    ]));
    expect(preview.canConfirm).toBe(true);
    const payments = buildLoanPayments('2027-01-Q1', preview.rows);
    expect(payments).toHaveLength(1);
    expect(payments[0].referenceCode).toBe('NOM-2027-01-Q1-V99999999-ABONO');
    expect(payments[0].amountVes).toBe('621.9400');
  });

  it('previa bloquea abono sin préstamo activo o mayor que el saldo', () => {
    const parsed = parsePayrollCsv(csv);
    const noLoan = validatePreview(parsed, socios, null, new Map());
    expect(noLoan.canConfirm).toBe(false);
    expect(noLoan.rows[0].errors.join(' ')).toContain('sin préstamo activo');
    const over = validatePreview(parsed, socios, null, new Map([
      ['socio-f3', { loanId: 'L1', outstandingTotalVes: '500.00' }],
    ]));
    expect(over.canConfirm).toBe(false);
    expect(over.rows[0].errors.join(' ')).toContain('supera el saldo deudor');
  });

  it('CSV sin columna de abono sigue funcionando como en Fase 2', () => {
    const parsed = parsePayrollCsv(
      'cedula,aporte_socio,aporte_patronal\nV-99999999,100.00,150.00\n',
    );
    expect(parsed.rows[0].loanPayment).toBe('0.0000');
    expect(payrollTotals(parsed.rows).grand.toFixed(2)).toBe('250.00');
  });
});
