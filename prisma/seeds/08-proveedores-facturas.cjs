const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📖 08-proveedores-facturas: Creando proveedores y facturas...');

  // Cuentas contables para proveedores (gasto: 531, 532, 533)
  const ctaHonorarios = await prisma.cuentaContable.findFirst({ where: { codigo: '531.01' } });
  const ctaServicios = await prisma.cuentaContable.findFirst({ where: { codigo: '532.01' } });
  const ctaAlquiler = await prisma.cuentaContable.findFirst({ where: { codigo: '533.01' } });

  const proveedores = [
    {
      rif: 'J-12345678-9',
      nombre: 'Contadores Asociados CA',
      contacto: 'Lic. Juan Contador',
      telefono: '+58-212-5551111',
      email: 'contadores@asociados.com',
      direccion: 'Av. Principal, Edif. Contable, Piso 3, Caracas',
      tipoPersona: 'JURIDICA_DOMICILIADA',
      condicionIva: 'ORDINARIO',
      retencionIva: 75.00,
      agenteRetencion: true,
      cuentaContableId: ctaHonorarios?.id,
      diasCredito: 30,
    },
    {
      rif: 'J-98765432-1',
      nombre: 'Electricidad de Caracas CA',
      contacto: 'Atención al Cliente',
      telefono: '+58-212-5552222',
      email: 'clientes@edc.com',
      direccion: 'Centro Comercial Eléctrico, Caracas',
      tipoPersona: 'JURIDICA_DOMICILIADA',
      condicionIva: 'ORDINARIO',
      cuentaContableId: ctaServicios?.id,
      diasCredito: 15,
    },
    {
      rif: 'J-55555555-5',
      nombre: 'Inmobiliaria Oficina Central CA',
      contacto: 'Lic. Ana Inmobiliaria',
      telefono: '+58-212-5553333',
      email: 'admin@inmobiliaria.com',
      direccion: 'Torre Empresarial, Piso 10, Caracas',
      tipoPersona: 'JURIDICA_DOMICILIADA',
      condicionIva: 'ORDINARIO',
      cuentaContableId: ctaAlquiler?.id,
      diasCredito: 5,
    },
    {
      rif: 'V-11111111-1',
      nombre: 'Carlos Pérez (Servicios Generales)',
      contacto: 'Carlos Pérez',
      telefono: '+58-414-1112233',
      email: 'carlos.perez@servicios.com',
      direccion: 'Urbanización Los Servicios, Caracas',
      tipoPersona: 'NATURAL_RESIDENTE',
      condicionIva: 'NO_SUJETO',
      cuentaContableId: ctaServicios?.id,
      diasCredito: 0,
    },
  ];

  for (const p of proveedores) {
    const prov = await prisma.proveedor.upsert({
      where: { rif: p.rif },
      update: p,
      create: p,
    });

    // Factura de ejemplo por proveedor (idempotente por número demo)
    const numeroDemo = `DEMO-FAC-${p.rif}`;
    const yaExiste = await prisma.facturaProveedor.findFirst({
      where: { proveedorId: prov.id, numeroFactura: numeroDemo },
    });
    if (yaExiste) continue;
    await prisma.facturaProveedor.create({
      data: {
        proveedorId: prov.id,
        tipoDocumento: 'FACTURA',
        numeroFactura: numeroDemo,
        fecha: new Date(),
        fechaVencimiento: new Date(Date.now() + p.diasCredito * 24 * 60 * 60 * 1000),
        montoVes: 1500000,
        estado: 'PENDIENTE',
        descripcion: `Servicios profesionales - ${prov.nombre}`,
      },
    });
  }
  console.log(`  ✅ Proveedores (${proveedores.length}) con facturas iniciales`);

  console.log('\n✅ 08-proveedores-facturas completado');
  await prisma.$disconnect();
}

main().catch(e => { console.error('💥', e); process.exit(1); });