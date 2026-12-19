import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { z } from 'zod';

const createComprobanteSchema = z.object({
  fecha: z.string().datetime(),
  tipo: z.enum(['INGRESO', 'EGRESO', 'AJUSTE', 'APERTURA', 'CIERRE', 'TRASLADO']),
  descripcion: z.string().min(1, 'Descripción requerida'),
  referencia: z.string().optional(),
  asientos: z.array(
    z.object({
      cuentaContableId: z.string().min(1, 'Cuenta contable requerida'),
      debitoVes: z.number().nonnegative().default(0),
      creditoVes: z.number().nonnegative().default(0),
      debitoUsd: z.number().nonnegative().optional(),
      creditoUsd: z.number().nonnegative().optional(),
      concepto: z.string().optional(),
      referencia: z.string().optional(),
      orden: z.number().int().default(0),
    }),
  ).min(1, 'Al menos un asiento requerido'),
});

export async function GET(request: Request) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const tipo = url.searchParams.get('tipo');
  const estado = url.searchParams.get('estado');
  const fechaDesde = url.searchParams.get('fechaDesde');
  const fechaHasta = url.searchParams.get('fechaHasta');

  const where: any = {};
  if (tipo && tipo !== 'todos') {
    where.tipo = tipo;
  }
  if (estado && estado !== 'todos') {
    where.estado = estado;
  }
  if (fechaDesde) {
    where.fecha = { gte: new Date(fechaDesde) };
  }
  if (fechaHasta) {
    where.fecha = where.fecha || {};
    where.fecha.lte = new Date(fechaHasta);
  }

  const comprobantes = await prisma.comprobanteContable.findMany({
    where,
    include: {
      asientos: {
        include: {
          cuentaContable: {
            select: { codigo: true, nombre: true },
          },
        },
        orderBy: { orden: 'asc' },
      },
    },
    orderBy: { fecha: 'desc' },
  });

  return NextResponse.json({ comprobantes });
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

  const parse = createComprobanteSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  // Validar que el comprobante esté balanceado (débitos = créditos)
  const totalDebito = parse.data.asientos.reduce(
    (sum, a) => sum + a.debitoVes,
    0,
  );
  const totalCredito = parse.data.asientos.reduce(
    (sum, a) => sum + a.creditoVes,
    0,
  );

  if (Math.abs(totalDebito - totalCredito) > 0.0001) {
    return NextResponse.json(
      { error: 'El comprobante no está balanceado: débitos y créditos deben ser iguales' },
      { status: 422 },
    );
  }

  try {
    // Generar número de comprobante secuencial
    const ultimo = await prisma.comprobanteContable.findFirst({
      orderBy: { creadoEn: 'desc' },
      select: { numero: true },
    });

    const nextNumero = ultimo
      ? (parseInt(ultimo.numero.replace('COMP-', ''), 10) + 1).toString().padStart(6, '0')
      : '000001';
    const numero = `COMP-${nextNumero}`;

    const comprobante = await prisma.comprobanteContable.create({
      data: {
        numero,
        fecha: new Date(parse.data.fecha),
        tipo: parse.data.tipo,
        descripcion: parse.data.descripcion,
        referencia: parse.data.referencia,
        montoTotalVes: totalDebito,
        estado: 'BORRADOR',
        creadoPor: session.user!.id,
        asientos: {
          create: parse.data.asientos.map((a, index) => ({
            cuentaContableId: a.cuentaContableId,
            debitoVes: a.debitoVes,
            creditoVes: a.creditoVes,
            debitoUsd: a.debitoUsd,
            creditoUsd: a.creditoUsd,
            concepto: a.concepto,
            referencia: a.referencia,
            orden: a.orden,
          })),
        },
      },
      include: {
        asientos: {
          include: {
            cuentaContable: {
              select: { codigo: true, nombre: true },
            },
          },
          orderBy: { orden: 'asc' },
        },
      },
    });

    return NextResponse.json({ comprobante }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo crear el comprobante contable' }, { status: 500 });
  }
}
