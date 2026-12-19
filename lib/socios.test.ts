import { describe, expect, it } from 'vitest';
import {
  canReverseAporte,
  checkDuplicateReference,
  computeHaberes,
  normalizeReference,
  serializeHaberes,
  signedEntryAmount,
} from './socios';
import { authorizeInternal } from './rbac';

describe('computeHaberes (saldo desde el ledger)', () => {
  it('separa los 3 tipos de aporte y calcula total y disponible 80%', () => {
    const h = serializeHaberes(
      computeHaberes([
        { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000.00' },
        { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: '1500.00' },
        { transactionType: 'VOLUNTARY_DEPOSIT', amountVes: '500.00' },
      ]),
    );
    expect(h.memberContributionVes).toBe('1000.0000');
    expect(h.employerContributionVes).toBe('1500.0000');
    expect(h.voluntarySavingsVes).toBe('500.0000');
    expect(h.totalVes).toBe('3000.0000');
    expect(h.availableVes).toBe('2400.0000');
  });

  it('es exacto al céntimo con decimales', () => {
    const h = computeHaberes([
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '0.10' },
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '0.20' },
    ]);
    expect(h.totalVes.toFixed(2)).toBe('0.30');
  });

  it('el reverso resta de la misma cubeta y el saldo vuelve', () => {
    const entries = [
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000' },
      { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: '1500' },
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000', isReversal: true },
    ];
    const h = computeHaberes(entries);
    expect(h.memberContributionVes.toFixed(2)).toBe('0.00');
    expect(h.totalVes.toFixed(2)).toBe('1500.00');
    expect(signedEntryAmount(entries[2]).toFixed(2)).toBe('-1000.00');
  });

  it('el disponible nunca es negativo y descuenta lo bloqueado', () => {
    const h = computeHaberes([
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000' },
      { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: '900' },
    ]);
    expect(h.blockedAmountVes.toFixed(2)).toBe('900.00');
    expect(h.availableVes.toFixed(2)).toBe('0.00');
  });
});

describe('idempotencia por referencia', () => {
  it('normaliza la referencia', () => {
    expect(normalizeReference(' nom-001 ')).toBe('NOM-001');
  });

  it('misma referencia, tipo y monto = reintento sin duplicar', () => {
    expect(
      checkDuplicateReference(
        { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000.0000' },
        { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000' },
      ),
    ).toBe('same');
  });

  it('misma referencia con otro monto = conflicto', () => {
    expect(
      checkDuplicateReference(
        { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '1000' },
        { transactionType: 'MEMBER_CONTRIBUTION', amountVes: '999' },
      ),
    ).toBe('conflict');
    expect(checkDuplicateReference(null, { transactionType: 'X', amountVes: '1' })).toBe('new');
  });
});

describe('segregación del reverso', () => {
  it('auditor rechazado (solo lectura)', () => {
    expect(authorizeInternal('auditor', 'POST')).toBe(false);
    const d = canReverseAporte({
      actorId: 'aud1',
      actorRole: 'auditor',
      createdById: 'admin1',
      reason: 'Error de carga',
    });
    expect(d.allowed).toBe(false);
  });

  it('quien registró no puede reversar (rol board)', () => {
    const d = canReverseAporte({
      actorId: 'user1',
      actorRole: 'board',
      createdById: 'user1',
      reason: 'Error de carga',
    });
    expect(d.allowed).toBe(false);
  });

  it('otro usuario interno sí puede reversar', () => {
    const d = canReverseAporte({
      actorId: 'user2',
      actorRole: 'board',
      createdById: 'user1',
      reason: 'Error de carga',
    });
    expect(d).toEqual({ allowed: true, segregationOverride: false });
  });

  it('super_admin puede reversar lo propio solo con motivo y queda override', () => {
    const ok = canReverseAporte({
      actorId: 'admin1',
      actorRole: 'super_admin',
      createdById: 'admin1',
      reason: 'Monto cargado por error',
    });
    expect(ok).toEqual({ allowed: true, segregationOverride: true });
    const sinMotivo = canReverseAporte({
      actorId: 'admin1',
      actorRole: 'super_admin',
      createdById: 'admin1',
      reason: 'x',
    });
    expect(sinMotivo.allowed).toBe(false);
  });
});
