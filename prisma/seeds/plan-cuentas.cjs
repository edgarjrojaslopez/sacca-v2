// Lógica pura del plan de cuentas SUDECA (Fase 0), sin acceso a BD.
// Fuente canónica: docs/cuentas_principales.csv (1.205 cuentas, código de
// 9 dígitos). Jerarquía posicional: dígitos significativos 1, 2, 3, 5, 7, 9.

const POSICIONES = [1, 2, 3, 5, 7, 9];

const CLASE_POR_DIGITO = {
  1: 'ACTIVOS',
  2: 'PASIVOS',
  3: 'PATRIMONIO',
  4: 'INGRESOS',
  5: 'GASTOS',
  6: 'CUENTAORDEN',
  7: 'CUENTAORDEN',
};

const NATURALEZA_POR_DIGITO = {
  1: 'DEUDORA',
  2: 'ACREDORA',
  3: 'ACREDORA',
  4: 'ACREDORA',
  5: 'DEUDORA',
  6: 'DEUDORA',
  7: 'ACREDORA',
};

function formatear(codigo9) {
  return `${codigo9.slice(0, 3)}.${codigo9.slice(3, 5)}.${codigo9.slice(5, 7)}.${codigo9.slice(7, 9)}`;
}

function profundidad(codigo9) {
  for (let i = POSICIONES.length - 1; i >= 0; i--) {
    if (codigo9[POSICIONES[i] - 1] !== '0') return i; // 0..5
  }
  return 0;
}

function codigoPadre9(codigo9) {
  const d = profundidad(codigo9);
  for (let i = d - 1; i >= 0; i--) {
    if (codigo9[POSICIONES[i] - 1] !== '0') {
      const len = POSICIONES[i];
      return codigo9.slice(0, len) + '0'.repeat(9 - len);
    }
  }
  return null;
}

/**
 * Parsea el CSV canónico. Devuelve { cuentas, errores }.
 * Cada cuenta trae todos los campos SUDECA que exige el esquema Prisma.
 */
function parsePlanCuentasCsv(content) {
  const lines = String(content).replace(/^\uFEFF/, '').split(/\r?\n/);
  const cuentas = [];
  const errores = [];
  const vistos = new Set();

  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const cols = raw.split(';');
    const codContable = (cols[0] || '').trim();
    const codPrimerAuxiliar = (cols[1] || '').trim() || '000';
    const codContableAuxiliar = (cols[2] || '').trim() || '00000000';
    const nombre = (cols[3] || '').trim();
    const tipo = (cols[29] || '').trim(); // MA / MO en la fuente

    if (!/^\d{9}$/.test(codContable)) {
      errores.push(`Línea ${i + 1}: código inválido "${codContable}"`);
      continue;
    }
    if (!/^\d{3}$/.test(codPrimerAuxiliar) || !/^\d{8}$/.test(codContableAuxiliar)) {
      errores.push(`Línea ${i + 1}: auxiliares inválidos en ${codContable}`);
      continue;
    }
    if (!nombre) {
      errores.push(`Línea ${i + 1}: cuenta ${codContable} sin nombre`);
      continue;
    }
    if (vistos.has(codContable)) {
      errores.push(`Línea ${i + 1}: código duplicado ${codContable}`);
      continue;
    }
    vistos.add(codContable);

    const padre9 = codigoPadre9(codContable);
    cuentas.push({
      codigo: formatear(codContable),
      codContable,
      codPrimerAuxiliar,
      codContableAuxiliar,
      nombre,
      descripcion: tipo ? `Tipo SUDECA: ${tipo}` : null,
      clase: CLASE_POR_DIGITO[codContable[0]],
      naturaleza: NATURALEZA_POR_DIGITO[codContable[0]],
      nivel: profundidad(codContable) + 1,
      codigoPadre: padre9 ? formatear(padre9) : null,
    });
  }

  // Huérfanos: padre calculado que no existe en la propia fuente.
  const codigos = new Set(cuentas.map((c) => c.codigo));
  const huerfanas = cuentas.filter(
    (c) => c.codigoPadre && !codigos.has(c.codigoPadre),
  );
  for (const h of huerfanas) {
    errores.push(`Cuenta ${h.codigo} huérfana: falta su padre ${h.codigoPadre}`);
  }

  return { cuentas, errores, huerfanas: huerfanas.length };
}

module.exports = {
  POSICIONES,
  formatear,
  profundidad,
  codigoPadre9,
  parsePlanCuentasCsv,
};
