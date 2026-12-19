// SEED OFICIAL: plan de cuentas SUDECA desde docs/cuentas_principales.csv.
// Idempotente: upsert por código; correrlo dos veces no duplica cuentas.
// No borra cuentas ajenas a la fuente (eso requiere decisión contable).
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { parsePlanCuentasCsv } = require('./plan-cuentas.cjs');

const prisma = new PrismaClient();

async function main() {
  const csvPath = path.join(__dirname, '..', '..', 'docs', 'cuentas_principales.csv');
  const { cuentas, errores } = parsePlanCuentasCsv(fs.readFileSync(csvPath, 'utf8'));
  if (errores.length > 0) {
    console.error('❌ La fuente del plan de cuentas tiene errores:');
    for (const e of errores.slice(0, 20)) console.error('   -', e);
    process.exit(1);
  }
  console.log(`📖 ${cuentas.length} cuentas válidas en la fuente canónica.`);

  // Fase 1: upsert de todas las cuentas con sus campos SUDECA, sin padre.
  for (const c of cuentas) {
    const data = {
      codContable: c.codContable,
      codPrimerAuxiliar: c.codPrimerAuxiliar,
      codContableAuxiliar: c.codContableAuxiliar,
      nombre: c.nombre,
      descripcion: c.descripcion,
      clase: c.clase,
      naturaleza: c.naturaleza,
      nivel: c.nivel,
      activo: true,
    };
    await prisma.cuentaContable.upsert({
      where: { codigo: c.codigo },
      update: data,
      create: { codigo: c.codigo, ...data },
    });
  }

  // Fase 2: vincular padres.
  const todas = await prisma.cuentaContable.findMany({
    where: { codContable: { in: cuentas.map((c) => c.codContable) } },
    select: { id: true, codigo: true },
  });
  const idPorCodigo = new Map(todas.map((a) => [a.codigo, a.id]));
  let vinculadas = 0;
  for (const c of cuentas) {
    const padreId = c.codigoPadre ? idPorCodigo.get(c.codigoPadre) : null;
    if (c.codigoPadre && !padreId) {
      console.error(`❌ Padre no encontrado para ${c.codigo}: ${c.codigoPadre}`);
      process.exit(1);
    }
    await prisma.cuentaContable.update({
      where: { codigo: c.codigo },
      data: { cuentaPadre: padreId },
    });
    if (padreId) vinculadas++;
  }

  // Verificación final sobre el conjunto canónico.
  const enBd = await prisma.cuentaContable.findMany({
    where: { codContable: { in: cuentas.map((c) => c.codContable) } },
    select: { nivel: true, cuentaPadre: true },
  });
  const raices = enBd.filter((c) => c.nivel === 1).length;
  const huerfanas = enBd.filter((c) => c.nivel > 1 && !c.cuentaPadre).length;
  console.log(`📊 Cuentas canónicas en BD: ${enBd.length} (esperado ${cuentas.length})`);
  console.log(`📊 Raíces: ${raices} | Vinculadas a padre: ${vinculadas} | Huérfanas: ${huerfanas}`);
  if (enBd.length !== cuentas.length || huerfanas !== 0) {
    console.error('❌ Verificación del plan de cuentas falló.');
    process.exit(1);
  }
  console.log('✅ Plan de cuentas SUDECA cargado y verificado.');
}

main()
  .catch((e) => { console.error('💥', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
