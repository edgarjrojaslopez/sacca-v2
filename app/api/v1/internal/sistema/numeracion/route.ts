import { NextResponse } from 'next/server';
import prisma from '../../../../../../lib/prisma';
import { auth } from '../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../lib/rbac';
import { z } from 'zod';

const updateNumeracionSchema = z.object({
  prefijo: z.string().optional(),
  numeroActual: z.number().int().min(0).optional(),
  longitud: z.number().int().min(1).max(10).optional(),
  activo: z.boolean().optional(),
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

  const numeraciones = await prisma.numeracionDocumento.findMany({
    orderBy: { tipoDocumento: 'asc' },
  });

  return NextResponse.json({ numeraciones });
}

export async function PATCH(request: Request) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (role !== 'super_admin' && role !== 'super_administrador') {
    return NextResponse.json({ error: 'Forbidden: se requiere rol Super Administrador' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const { tipoDocumento, ...rest } = body as {
    tipoDocumento?: string;
    prefijo?: string;
    numeroActual?: number;
    longitud?: number;
    activo?: boolean;
  };

  if (!tipoDocumento) {
    return NextResponse.json({ error: 'tipoDocumento es requerido' }, { status: 400 });
  }

  const parse = updateNumeracionSchema.safeParse(rest);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const existente = await prisma.numeracionDocumento.findUnique({
      where: { tipoDocumento: tipoDocumento as any },
    });

    let numeracion;
    if (!existente) {
      numeracion = await prisma.numeracionDocumento.create({
        data: {
          tipoDocumento: tipoDocumento as any,
          ...parse.data,
          creadoPor: session.user!.id,
        },
      });
    } else {
      numeracion = await prisma.numeracionDocumento.update({
        where: { tipoDocumento: tipoDocumento as any },
        data: {
          ...parse.data,
          actualizadoPor: session.user!.id,
        },
      });
    }

    return NextResponse.json({ numeracion });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo actualizar la numeración' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (role !== 'super_admin' && role !== 'super_administrador') {
    return NextResponse.json({ error: 'Forbidden: se requiere rol Super Administrador' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const { tipoDocumento } = body as {
    tipoDocumento?: string;
  };

  if (!tipoDocumento) {
    return NextResponse.json({ error: 'tipoDocumento es requerido' }, { status: 400 });
  }

  try {
    const numeracion = await prisma.numeracionDocumento.update({
      where: { tipoDocumento: tipoDocumento as any },
      data: {
        numeroActual: {
          increment: 1,
        },
        actualizadoPor: session.user!.id,
      },
    });

    const prefijo = numeracion.prefijo ?? '';
    const numeroFormateado = numeracion.numeroActual
      .toString()
      .padStart(numeracion.longitud, '0');

    return NextResponse.json({
      numero: `${prefijo}${numeroFormateado}`,
      tipoDocumento: numeracion.tipoDocumento,
      numeroActual: numeracion.numeroActual,
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo generar el número de documento' }, { status: 500 });
  }
}
