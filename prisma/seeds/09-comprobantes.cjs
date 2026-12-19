const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📖 09-comprobantes: Creando comprobantes contables de prueba...');

  // Obtener algunas cuentas contables de ejemplo
  // Buscamos cuentas de activo, pasivo y patrimonio para crear un balance
  const cuentas = await prisma.cuentaContable.findMany({
    select: { id: true, codigo: true, nombre: true },
    take: 10, // Tomamos las primeras 10 para tener variedad
  });

  if (cuentas.length < 4) {
    console.error('⚠️  No se encontraron suficientes cuentas para el seed. Asegúrate de ejecutar primero el seed de cuentas.');
    console.log('   Cuentas encontradas:', cuentas.length);
    return;
  }

  // Obtener usuarios para el campo creadoPor
  const usuarios = await prisma.user.findMany({
    select: { id: true, email: true },
    take: 2,
  });

  const adminId = usuarios[0]?.id || 'admin-default';

  // Función para obtener cuenta por posición del array
  const getCuenta = (index) => cuentas[index % cuentas.length]?.id;

  // Comprobantes de ejemplo
  const comprobantesDatos = [
    {
      tipo: 'APERTURA',
      estado: 'VALIDADO',
      descripcion: 'Apertura de caja inicial',
      referencia: 'APERT-001',
      fecha: '2024-01-01',
      asientos: [
        { cuentaIndex: 0, debito: 500000, credito: 0, concepto: 'Efectivo inicial' },
        { cuentaIndex: 8, debito: 0, credito: 500000, concepto: 'Capital social inicial' },
      ],
    },
    {
      tipo: 'INGRESO',
      estado: 'VALIDADO',
      descripcion: 'Venta de producto A',
      referencia: 'FACT-001',
      fecha: '2024-02-15',
      asientos: [
        { cuentaIndex: 1, debito: 0, credito: 1500000, concepto: 'Venta producto A' },
        { cuentaIndex: 9, debito: 1500000, credito: 0, concepto: 'Ingresos ventas' },
      ],
    },
    {
      tipo: 'EGRESO',
      estado: 'BORRADOR',
      descripcion: 'Pago a proveedor B',
      referencia: 'PAGO-001',
      asientos: [
        { cuentaIndex: 9, debito: 850000, credito: 0, concepto: 'Gastos operativos' },
        { cuentaIndex: 0, debito: 0, credito: 850000, concepto: 'Pago efectivo' },
      ],
    },
    {
      tipo: 'AJUSTE',
      estado: 'BORRADOR',
      descripcion: 'Ajuste por discrepancia contable',
      asientos: [
        { cuentaIndex: 0, debito: 25000, credito: 0, concepto: 'Corrección ajuste' },
        { cuentaIndex: 1, debito: 0, credito: 25000, concepto: 'Ajuste inversión' },
      ],
    },
    {
      tipo: 'TRASLADO',
      estado: 'VALIDADO',
      descripcion: 'Transferencia entre bancos',
      referencia: 'TRANS-001',
      asientos: [
        { cuentaIndex: 1, debito: 0, credito: 2000000, concepto: 'Salida bancaria' },
        { cuentaIndex: 2, debito: 2000000, credito: 0, concepto: 'Entrada bancaria' },
      ],
    },
  ];

  let contador = 0;

  for (const c of comprobantesDatos) {
    contador++;
    const numero = `COMP-${String(contador).padStart(6, '0')}`;

    const asientos = c.asientos.map(a => ({
      cuentaContableId: getCuenta(a.cuentaIndex),
      debitoVes: a.debito,
      creditoVes: a.credito,
      concepto: a.concepto,
      orden: c.asientos.indexOf(a),
    }));

    const totalDebito = asientos.reduce((s, a) => s + a.debitoVes, 0);

    const yaExiste = await prisma.comprobanteContable.findUnique({ where: { numero } });
    if (yaExiste) { console.log(`  ↷ ${numero} ya existe (demo), se omite`); continue; }
    try {
      await prisma.comprobanteContable.create({
        data: {
          numero,
          fecha: c.fecha ? new Date(c.fecha) : new Date(),
          tipo: c.tipo,
          estado: c.estado,
          descripcion: c.descripcion,
          referencia: c.referencia,
          montoTotalVes: totalDebito,
          creadoPor: adminId,
          asientos: {
            create: asientos,
          },
        },
      });
    } catch (e) {
      console.warn(`⚠️  Error creando comprobante "${c.descripcion}":`, e.message);
    }
  }

  const total = await prisma.comprobanteContable.count();
  console.log(`  ✅ Comprobantes creados. Total en BD: ${total}`);

  console.log('\n✅ 09-comprobantes completado');
  await prisma.$disconnect();
}

main().catch(e => {
  console.error('💥 Error:', e);
  process.exit(1);
});