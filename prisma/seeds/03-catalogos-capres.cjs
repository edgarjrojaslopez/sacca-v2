const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📖 03-catalogos-capres: Cargando catálogos CAPRES...');

  // CatEstado (estados de Venezuela)
  const estados = [
    { codEstado: 1, nomEstado: 'Amazonas' }, { codEstado: 2, nomEstado: 'Anzoátegui' },
    { codEstado: 3, nomEstado: 'Apure' }, { codEstado: 4, nomEstado: 'Aragua' },
    { codEstado: 5, nomEstado: 'Barinas' }, { codEstado: 6, nomEstado: 'Bolívar' },
    { codEstado: 7, nomEstado: 'Carabobo' }, { codEstado: 8, nomEstado: 'Cojedes' },
    { codEstado: 9, nomEstado: 'Delta Amacuro' }, { codEstado: 10, nomEstado: 'Distrito Capital' },
    { codEstado: 11, nomEstado: 'Falcón' }, { codEstado: 12, nomEstado: 'Guárico' },
    { codEstado: 13, nomEstado: 'Lara' }, { codEstado: 14, nomEstado: 'Mérida' },
    { codEstado: 15, nomEstado: 'Miranda' }, { codEstado: 16, nomEstado: 'Monagas' },
    { codEstado: 17, nomEstado: 'Nueva Esparta' }, { codEstado: 18, nomEstado: 'Portuguesa' },
    { codEstado: 19, nomEstado: 'Sucre' }, { codEstado: 20, nomEstado: 'Táchira' },
    { codEstado: 21, nomEstado: 'Trujillo' }, { codEstado: 22, nomEstado: 'Vargas' },
    { codEstado: 23, nomEstado: 'Yaracuy' }, { codEstado: 24, nomEstado: 'Zulia' },
  ];
  for (const e of estados) {
    await prisma.catEstado.upsert({ where: { codEstado: e.codEstado }, update: {}, create: e });
  }
  console.log(`  ✅ CatEstado (${estados.length})`);

  // CatCapitania (muestra - completar según tu entidad)
  const capitanias = [
    { codCapitania: 1, nomCapitania: 'Capitanía Principal' },
    { codCapitania: 2, nomCapitania: 'Capitanía Alterna' },
  ];
  for (const c of capitanias) {
    await prisma.catCapitania.upsert({ where: { codCapitania: c.codCapitania }, update: {}, create: c });
  }
  console.log(`  ✅ CatCapitania (${capitanias.length})`);

  // CatCargo
  const cargos = [
    { codCargo: 1, denominacion: 'Gerente General' },
    { codCargo: 2, denominacion: 'Contador' },
    { codCargo: 3, denominacion: 'Tesorero' },
    { codCargo: 4, denominacion: 'Analista de Crédito' },
    { codCargo: 5, denominacion: 'Auxiliar Administrativo' },
    { codCargo: 6, denominacion: 'Auditor Interno' },
    { codCargo: 7, denominacion: 'Oficial de Cumplimiento' },
  ];
  for (const c of cargos) {
    await prisma.catCargo.upsert({ where: { codCargo: c.codCargo }, update: {}, create: c });
  }
  console.log(`  ✅ CatCargo (${cargos.length})`);

  // TipoNomina
  const nominas = [
    { codigoTN: 1, descripcion: 'Quincenal', frecuencia: 'Q' },
    { codigoTN: 2, descripcion: 'Mensual', frecuencia: 'M' },
    { codigoTN: 3, descripcion: 'Semanal', frecuencia: 'S' },
  ];
  for (const n of nominas) {
    await prisma.tipoNomina.upsert({ where: { codigoTN: n.codigoTN }, update: {}, create: n });
  }
  console.log(`  ✅ TipoNomina (${nominas.length})`);

  // TipoRetiro
  const retiros = [
    { codigoTipoRetiro: '01', descripcion: 'Retiro Voluntario' },
    { codigoTipoRetiro: '02', descripcion: 'Retiro por Cesantía' },
    { codigoTipoRetiro: '03', descripcion: 'Retiro por Jubilación' },
    { codigoTipoRetiro: '04', descripcion: 'Retiro por Fallecimiento' },
    { codigoTipoRetiro: '05', descripcion: 'Retiro por Invalidez' },
  ];
  for (const r of retiros) {
    await prisma.tipoRetiro.upsert({ where: { codigoTipoRetiro: r.codigoTipoRetiro }, update: {}, create: r });
  }
  console.log(`  ✅ TipoRetiro (${retiros.length})`);

  // MotivoRetiro
  const motivos = [
    { codigoMotivo: '01', descripcion: 'Renuncia Voluntaria' },
    { codigoMotivo: '02', descripcion: 'Despido Justificado' },
    { codigoMotivo: '03', descripcion: 'Jubilación' },
    { codigoMotivo: '04', descripcion: 'Fallecimiento' },
    { codigoMotivo: '05', descripcion: 'Invalidez Total' },
    { codigoMotivo: '06', descripcion: 'Fin de Contrato' },
    { codigoMotivo: '07', descripcion: 'Traslado' },
  ];
  for (const m of motivos) {
    await prisma.motivoRetiro.upsert({ where: { codigoMotivo: m.codigoMotivo }, update: {}, create: m });
  }
  console.log(`  ✅ MotivoRetiro (${motivos.length})`);

  // TipoInstrumento
  const instrumentos = [
    { codTipoInstrumento: 'CDT', descripcion: 'Certificado de Depósito a Término' },
    { codTipoInstrumento: 'BON', descripcion: 'Bonos' },
    { codTipoInstrumento: 'ACC', descripcion: 'Acciones' },
    { codTipoInstrumento: 'FDO', descripcion: 'Fondos de Inversión' },
  ];
  for (const i of instrumentos) {
    await prisma.tipoInstrumento.upsert({ where: { codTipoInstrumento: i.codTipoInstrumento }, update: {}, create: i });
  }
  console.log(`  ✅ TipoInstrumento (${instrumentos.length})`);

  console.log('\n✅ 03-catalogos-capres completado');
  await prisma.$disconnect();
}

main().catch(e => { console.error('💥', e); process.exit(1); });