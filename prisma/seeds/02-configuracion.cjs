const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📖 02-configuracion: Configurando sistema...');

  // 1. ConfiguracionSistema
  await prisma.configuracionSistema.upsert({
    where: { id: 'config-unica' },
    update: {},
    create: {
      id: 'config-unica',
      nombreCaja: process.env.SACCA_CAJA_NOMBRE || 'Caja de Ahorros (configurar)',
      rifCaja: process.env.SACCA_CAJA_RIF || null,
      direccion: 'Caracas, Venezuela',
      telefono: '+58-212-0000000',
      email: 'admin@sacca.local',
      porcentajeMaxPrestamo: 80.00,
      plazoMesesMinimo: 6,
      tasaInteresDefault: 12.00,
      capacidadDescuentoPorcentaje: 40.00,
      aporteObligatorioPorcentaje: 10.00,
      retiroParcialTopePorcentaje: 100.00,
      retiroFrecuenciaMeses: 6,
      retiroAntiguedadMeses: 6,
      monedaBase: 'VES',
      requiereGarantia: true,
      activo: true,
    },
  });
  console.log('  ✅ ConfiguracionSistema');

  // 2. NumeracionDocumento
  const docs = [
    { tipoDocumento: 'COMPROBANTE_CONTABLE', prefijo: 'CC', numeroActual: 0, longitud: 8 },
    { tipoDocumento: 'FACTURA_PROVEEDOR', prefijo: 'FP', numeroActual: 0, longitud: 8 },
    { tipoDocumento: 'RECIBO_PAGO', prefijo: 'RP', numeroActual: 0, longitud: 8 },
    { tipoDocumento: 'ESTADO_CUENTA', prefijo: 'EC', numeroActual: 0, longitud: 8 },
    { tipoDocumento: 'SOLICITUD_PRESTAMO', prefijo: 'SP', numeroActual: 0, longitud: 8 },
    { tipoDocumento: 'RETIRO_HABERES', prefijo: 'RH', numeroActual: 0, longitud: 8 },
  ];
  for (const d of docs) {
    await prisma.numeracionDocumento.upsert({
      where: { tipoDocumento: d.tipoDocumento },
      update: {},
      create: d,
    });
  }
  console.log('  ✅ NumeracionDocumento (6 tipos)');

  // Sin tasa BCV de ejemplo: la tasa real se registra desde la app.

  console.log('\n✅ 02-configuracion completado');
  await prisma.$disconnect();
}

main().catch(e => { console.error('💥', e); process.exit(1); });