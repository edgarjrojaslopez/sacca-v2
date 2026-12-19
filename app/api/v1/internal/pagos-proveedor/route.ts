import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { auth } from '../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../lib/rbac';
import { z } from 'zod';

const createPagoProveedorSchema = z.object({
  cuentaPorPagarId: z.string().min(1, 'Cuenta por pagar requerida'),
  monto: z.number().positive('Monto debe ser positivo'),
  fecha: z.string().datetime(),
  tipoComprobante: z.enum([
    'TRANSFERENCIA',
    'PAGO_MOVIL',
    'ZELLE',
    'EFECTIVO',
    'CHEQUE',
  ]),
  referencia: z.string().optional(),
  comprobante: z.string().optional(),
});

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

  const parse = createPagoProveedorSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const pago = await prisma.$transaction(async (tx) => {
      // Crear el pago
      const nuevoPago = await tx.pagoProveedor.create({
        data: {
          cuentaPorPagarId: parse.data.cuentaPorPagarId,
          monto: parse.data.monto,
          fecha: new Date(parse.data.fecha),
          tipoComprobante: parse.data.tipoComprobante,
          referencia: parse.data.referencia,
          comprobante: parse.data.comprobante,
          creadoPor: session.user!.id,
        },
      });

      // Actualizar la cuenta por pagar
      const cuenta = await tx.cuentaPorPagar.update({
        where: { id: parse.data.cuentaPorPagarId },
        data: {
          montoPagado: {
            increment: parse.data.monto,
          },
          montoPendiente: {
            decrement: parse.data.monto,
          },
          estado:
            parse.data.monto >=
            Number(
              (
                await tx.cuentaPorPagar.findUnique({
                  where: { id: parse.data.cuentaPorPagarId },
                  select: { montoPendiente: true },
                })
              )?.montoPendiente ?? 0
            )
              ? 'PAGADA'
              : 'PARCIAL',
        },
      });

      return { pago: nuevoPago, cuenta };
    });

    return NextResponse.json({ pago: pago.pago, cuenta: pago.cuenta }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo registrar el pago' }, { status: 500 });
  }
}
