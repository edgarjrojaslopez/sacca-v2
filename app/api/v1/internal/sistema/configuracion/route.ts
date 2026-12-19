import { NextResponse } from 'next/server';
import prisma from '../../../../../../lib/prisma';
import { auth } from '../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../lib/rbac';
import { z } from 'zod';

const updateConfigSchema = z.object({
  nombreCaja: z.string().min(1).optional(),
  rifCaja: z.string().optional().nullable(),
  direccion: z.string().optional().nullable(),
  telefono: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  porcentajeMaxPrestamo: z.number().min(0).max(100).optional(),
  plazoMesesMinimo: z.number().int().min(1).optional(),
  tasaInteresDefault: z.number().min(0).optional(),
  monedaBase: z.string().min(1).optional(),
  requiereGarantia: z.boolean().optional(),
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

  const config = await prisma.configuracionSistema.findFirst();

  if (!config) {
    return NextResponse.json({ error: 'No hay configuración del sistema' }, { status: 404 });
  }

  return NextResponse.json({ configuracion: config });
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

  const parse = updateConfigSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const existente = await prisma.configuracionSistema.findFirst();

    let config;
    if (!existente) {
      config = await prisma.configuracionSistema.create({
        data: {
          ...parse.data,
          creadoPor: session.user!.id,
        },
      });
    } else {
      config = await prisma.configuracionSistema.update({
        where: { id: existente.id },
        data: {
          ...parse.data,
          actualizadoPor: session.user!.id,
        },
      });
    }

    return NextResponse.json({ configuracion: config });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo actualizar la configuración' }, { status: 500 });
  }
}
