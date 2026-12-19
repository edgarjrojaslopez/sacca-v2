import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { auth } from '../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../lib/rbac';
import { z } from 'zod';

const createFacturaProveedorSchema = z.object({
  proveedorId: z.string().min(1, 'Proveedor requerido'),
  tipoDocumento: z.enum(['FACTURA', 'NOTA_CREDITO', 'NOTA_DEBITO']).default('FACTURA'),
  numeroFactura: z.string().min(1, 'Número de documento requerido'),
  fecha: z.string().datetime(),
  fechaVencimiento: z.string().datetime(),
  montoVes: z.number().positive('Monto VES debe ser positivo'),
  montoUsd: z.number().optional(),
  tasaAplicada: z.number().optional(),
  descripcion: z.string().optional(),
  referencia: z.string().optional(),
});

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const facturas = await prisma.facturaProveedor.findMany({
    include: {
      proveedor: {
        select: { id: true, rif: true, nombre: true },
      },
      cuentaPorPagar: true,
    },
    orderBy: { fecha: 'desc' },
  });

  return NextResponse.json({ facturas });
}

export async function POST(request: Request) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = createFacturaProveedorSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const factura = await prisma.facturaProveedor.create({
      data: {
        proveedorId: parse.data.proveedorId,
        tipoDocumento: parse.data.tipoDocumento,
        numeroFactura: parse.data.numeroFactura,
        fecha: new Date(parse.data.fecha),
        fechaVencimiento: new Date(parse.data.fechaVencimiento),
        montoVes: parse.data.montoVes,
        montoUsd: parse.data.montoUsd,
        tasaAplicada: parse.data.tasaAplicada,
        descripcion: parse.data.descripcion,
        referencia: parse.data.referencia,
        creadoPor: session.user.id,
      },
      include: {
        proveedor: {
          select: { id: true, rif: true, nombre: true },
        },
      },
    });

    // Cada documento genera su propia cuenta por pagar (registro contable
    // independiente; el saldo de la factura original no se modifica):
    //  - FACTURA:      CXP PENDIENTE por el monto total
    //  - NOTA_DEBITO:  CXP PENDIENTE (monto adicional a pagar)
    //  - NOTA_CREDITO: CXP CREDITO (saldo a favor del proveedor, liquidable
    //                   contra deudas o pago a rendir)
    const estadoCxp = parse.data.tipoDocumento === 'NOTA_CREDITO' ? 'CREDITO' : 'PENDIENTE';
    await prisma.cuentaPorPagar.create({
      data: {
        facturaId: factura.id,
        montoPendiente: factura.montoVes,
        montoPagado: 0,
        estado: estadoCxp,
      },
    });

    return NextResponse.json({ factura }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe una factura con ese número para este proveedor' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo crear la factura' }, { status: 500 });
  }
}
