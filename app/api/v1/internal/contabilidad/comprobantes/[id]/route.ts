import { NextResponse } from 'next/server';
import prisma from '../../../../../../../lib/prisma';
import { auth } from '../../../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../../../lib/rbac';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  const comprobante = await prisma.comprobanteContable.findUnique({
    where: { id },
    include: {
      asientos: {
        include: {
          cuentaContable: {
            select: { codigo: true, nombre: true, clase: true, naturaleza: true },
          },
        },
        orderBy: { orden: 'asc' },
      },
    },
  });

  if (!comprobante) {
    return NextResponse.json({ error: 'Comprobante contable no encontrado' }, { status: 404 });
  }

  return NextResponse.json({ comprobante });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  // Solo se pueden editar comprobantes en borrador
  const existente = await prisma.comprobanteContable.findUnique({
    where: { id },
    select: { estado: true },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Comprobante no encontrado' }, { status: 404 });
  }
  if (existente.estado !== 'BORRADOR') {
    return NextResponse.json(
      { error: 'Solo se pueden editar comprobantes en estado borrador' },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const { fecha, tipo, descripcion, referencia } = body as {
    fecha?: string;
    tipo?: 'INGRESO' | 'EGRESO' | 'AJUSTE' | 'APERTURA' | 'CIERRE' | 'TRASLADO';
    descripcion?: string;
    referencia?: string;
  };

  try {
    const comprobante = await prisma.comprobanteContable.update({
      where: { id },
      data: {
        ...(fecha !== undefined && { fecha: new Date(fecha) }),
        ...(tipo !== undefined && { tipo }),
        ...(descripcion !== undefined && { descripcion }),
        ...(referencia !== undefined && { referencia }),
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

    return NextResponse.json({ comprobante });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo actualizar el comprobante' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  const existente = await prisma.comprobanteContable.findUnique({
    where: { id },
    select: { estado: true },
  });

  if (!existente) {
    return NextResponse.json({ error: 'Comprobante no encontrado' }, { status: 404 });
  }
  if (existente.estado !== 'BORRADOR') {
    return NextResponse.json(
      { error: 'Solo se pueden eliminar comprobantes en estado borrador' },
      { status: 403 },
    );
  }

  try {
    await prisma.comprobanteContable.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Comprobante eliminado' });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo eliminar el comprobante' }, { status: 500 });
  }
}
