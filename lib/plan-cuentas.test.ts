import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const requireCjs = createRequire(import.meta.url);
const plan = requireCjs('../prisma/seeds/plan-cuentas.cjs');

describe('plan de cuentas SUDECA (lógica pura del seed)', () => {
  it('formatea y calcula padres por posición', () => {
    expect(plan.formatear('112010200')).toBe('112.01.02.00');
    expect(plan.codigoPadre9('100000000')).toBeNull();
    expect(plan.codigoPadre9('110000000')).toBe('100000000');
    expect(plan.codigoPadre9('112010201')).toBe('112010200');
  });

  it('detecta duplicados, códigos inválidos y huérfanos', () => {
    const csv = [
      'CodContable;CodPrimerAux;CodContableAux;DesCuenta',
      '100000000;000;00000000;ACTIVO',
      '100000000;000;00000000;ACTIVO DUPLICADO',
      '123;000;00000000;INVALIDA',
      '112010201;000;00000000;HUERFANA',
    ].join('\n');
    const { cuentas, errores } = plan.parsePlanCuentasCsv(csv);
    expect(cuentas).toHaveLength(2);
    expect(errores.length).toBeGreaterThanOrEqual(3);
  });

  it('la fuente canónica trae 1.205 cuentas, 7 raíces y 0 huérfanos', () => {
    const csvPath = path.join(process.cwd(), 'docs', 'cuentas_principales.csv');
    const { cuentas, errores, huerfanas } = plan.parsePlanCuentasCsv(
      readFileSync(csvPath, 'utf8'),
    );
    expect(errores).toEqual([]);
    expect(cuentas).toHaveLength(1205);
    expect(cuentas.filter((c: { nivel: number }) => c.nivel === 1)).toHaveLength(7);
    expect(huerfanas).toBe(0);
    for (const c of cuentas) {
      expect(c.codContable).toMatch(/^\d{9}$/);
      expect(c.codPrimerAuxiliar).toMatch(/^\d{3}$/);
      expect(c.codContableAuxiliar).toMatch(/^\d{8}$/);
    }
  });
});
