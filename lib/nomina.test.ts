import { describe, expect, it } from 'vitest';
import {
  buildMovements,
  normalizeCedula,
  parseAmount,
  parsePayrollCsv,
  payrollReference,
  validatePreview,
} from './nomina';
import { canReverseAporte, checkDuplicateReference } from './socios';

const SOCIOS = [
  { id: 's1', nationalId: 'V-12345678', fullName: 'Juan Pérez', status: 'ACTIVE', employeeCode: 'EMP-001' },
  { id: 's2', nationalId: 'V-23456789', fullName: 'María González', status: 'ACTIVE', employeeCode: 'EMP-002' },
  { id: 's3', nationalId: 'V-34567890', fullName: 'Carlos Rodríguez', status: 'RETIRED', employeeCode: 'EMP-003' },
];

describe('parseAmount', () => {
  it('acepta formatos venezolano y anglosajón', () => {
    expect(parseAmount('1000.50')).toBe('1000.5000');
    expect(parseAmount('1000,50')).toBe('1000.5000');
    expect(parseAmount('1.000,50')).toBe('1000.5000');
    expect(parseAmount('1,000.50')).toBe('1000.5000');
    expect(parseAmount('1.000')).toBe('1000.0000');
    expect(parseAmount('Bs. 2.500,75')).toBe('2500.7500');
    expect(parseAmount('-100')).toBe('-100.0000');
  });
  it('rechaza formatos inválidos', () => {
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1.2.3')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('10,00000')).toBeNull();
  });
});

describe('normalizeCedula', () => {
  it('normaliza variantes', () => {
    expect(normalizeCedula('v12345678')).toBe('V-12345678');
    expect(normalizeCedula('12345678')).toBe('V-12345678');
    expect(normalizeCedula('E-8765432')).toBe('E-8765432');
    expect(normalizeCedula('XYZ')).toBeNull();
  });
});

describe('parsePayrollCsv', () => {
  it('parsea coma y punto decimal', () => {
    const r = parsePayrollCsv(
      'cedula,aporte_socio,aporte_patronal,aporte_voluntario\nV-12345678,1000.00,1500.00,500.00\n',
    );
    expect(r.fileErrors).toEqual([]);
    expect(r.rows[0].errors).toEqual([]);
    expect(r.rows[0].member).toBe('1000.0000');
  });
  it('parsea punto y coma con coma decimal (Excel venezolano)', () => {
    const r = parsePayrollCsv(
      'cedula;aporte_socio;aporte_patronal\nV-12345678;1.000,50;1.500,25\n',
    );
    expect(r.delimiter).toBe(';');
    expect(r.rows[0].member).toBe('1000.5000');
    expect(r.rows[0].employer).toBe('1500.2500');
    expect(r.rows[0].voluntary).toBe('0.0000');
  });
  it('marca duplicadas, negativos e inválidos', () => {
    const r = parsePayrollCsv(
      [
        'cedula,aporte_socio,aporte_patronal',
        'V-12345678,100,100',
        'V-12345678,100,100',
        'V-23456789,-50,100',
        'V-34567890,abc,100',
        'V-99999999,0,0',
      ].join('\n'),
    );
    expect(r.rows[1].errors.join(' ')).toMatch(/duplicada/);
    expect(r.rows[2].errors.join(' ')).toMatch(/negativo/);
    expect(r.rows[3].errors.join(' ')).toMatch(/inválido/);
    expect(r.rows[4].errors.join(' ')).toMatch(/ningún monto/);
  });
  it('exige columnas mínimas', () => {
    const r = parsePayrollCsv('nombre,monto\nJuan,100\n');
    expect(r.fileErrors.length).toBeGreaterThan(0);
    expect(r.rows).toEqual([]);
  });
});

describe('validatePreview', () => {
  const csv = [
    'cedula,aporte_socio,aporte_patronal,aporte_voluntario',
    'V-12345678,1000.00,1500.00,500.00',
    'V-23456789,800.00,1200.00,0.00',
  ].join('\n');

  it('totales de control exactos y confirmable', () => {
    const v = validatePreview(parsePayrollCsv(csv), SOCIOS, '5000.00');
    expect(v.totals.member.toFixed(2)).toBe('1800.00');
    expect(v.totals.employer.toFixed(2)).toBe('2700.00');
    expect(v.totals.voluntary.toFixed(2)).toBe('500.00');
    expect(v.totals.grand.toFixed(2)).toBe('5000.00');
    expect(v.canConfirm).toBe(true);
  });
  it('total declarado distinto bloquea', () => {
    const v = validatePreview(parsePayrollCsv(csv), SOCIOS, '4999.00');
    expect(v.canConfirm).toBe(false);
    expect(v.declaredDifference).toBe('1.0000');
  });
  it('cédula no encontrada y socio retirado bloquean', () => {
    const bad = [
      'cedula,aporte_socio,aporte_patronal',
      'V-99999999,100,100',
      'V-34567890,100,100',
    ].join('\n');
    const v = validatePreview(parsePayrollCsv(bad), SOCIOS);
    expect(v.canConfirm).toBe(false);
    expect(v.rows[0].errors.join(' ')).toMatch(/no encontrada/);
    expect(v.rows[1].errors.join(' ')).toMatch(/no activo/);
  });
});

describe('referencias y movimientos', () => {
  it('referencia determinística sin guion en la cédula', () => {
    expect(payrollReference('2026-12-Q1', 'V-12345678', 'MEMBER_CONTRIBUTION'))
      .toBe('NOM-2026-12-Q1-V12345678-SOCIO');
    expect(payrollReference('2026-12-Q1', 'V-12345678', 'VOLUNTARY_DEPOSIT'))
      .toBe('NOM-2026-12-Q1-V12345678-VOLUNTARIO');
  });
  it('montos en cero no generan movimiento', () => {
    const csv = 'cedula,aporte_socio,aporte_patronal,aporte_voluntario\nV-12345678,1000,1500,0\n';
    const v = validatePreview(parsePayrollCsv(csv), SOCIOS);
    const movements = buildMovements('2026-12-Q1', v.rows);
    expect(movements).toHaveLength(2);
    expect(movements.map((m) => m.referenceCode)).toEqual([
      'NOM-2026-12-Q1-V12345678-SOCIO',
      'NOM-2026-12-Q1-V12345678-PATRONAL',
    ]);
  });
  it('idempotencia y conflicto por referencia', () => {
    const existing = { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000.0000' };
    expect(checkDuplicateReference(existing, { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000' })).toBe('same');
    expect(checkDuplicateReference(existing, { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '900' })).toBe('conflict');
    expect(checkDuplicateReference(null, { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000' })).toBe('new');
  });
});

describe('segregación de reverso de lote', () => {
  it('auditor rechazado, confirmante no reversa, otro sí, super_admin override', () => {
    const base = { createdById: 'u1', reason: 'Lote equivocado' };
    expect(canReverseAporte({ ...base, actorId: 'u2', actorRole: 'auditor' }).allowed).toBe(false);
    expect(canReverseAporte({ ...base, actorId: 'u1', actorRole: 'board' }).allowed).toBe(false);
    expect(canReverseAporte({ ...base, actorId: 'u2', actorRole: 'board' }).allowed).toBe(true);
    const override = canReverseAporte({ ...base, actorId: 'u1', actorRole: 'super_admin' });
    expect(override.allowed).toBe(true);
    expect(override.segregationOverride).toBe(true);
  });
});
