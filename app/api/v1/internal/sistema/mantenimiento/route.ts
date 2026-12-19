import { NextResponse } from 'next/server';
import prisma from '../../../../../../lib/prisma';
import { auth } from '../../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../../lib/rbac';

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const logs = await prisma.logMantenimientoBD.findMany({
    orderBy: { ejecutadoEn: 'desc' },
    take: 50,
  });

  return NextResponse.json({ logs });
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

  const {
    tipoOperacion,
    descripcion,
    detalle,
    estado,
    duracionSegundos,
  } = body as {
    tipoOperacion?: string;
    descripcion?: string;
    detalle?: unknown;
    estado?: string;
    duracionSegundos?: number;
  };

  if (!tipoOperacion || !descripcion) {
    return NextResponse.json({ error: 'tipoOperacion y descripcion son requeridos' }, { status: 400 });
  }

  try {
    const log = await prisma.logMantenimientoBD.create({
      data: {
        tipoOperacion: tipoOperacion as any,
        descripcion,
        detalle: detalle ?? undefined,
        estado: estado ?? 'EXITOSO',
        ejecutadoPor: session.user!.id,
        duracionSegundos: duracionSegundos ?? null,
      },
    });

    return NextResponse.json({ log }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo registrar el log de mantenimiento' }, { status: 500 });
  }
}
