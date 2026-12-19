import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { z } from 'zod';

export const runtime = 'nodejs';

const updateBancoSchema = z.object({
  codigo: z.string().length(4, 'El código debe tener 4 dígitos').optional(),
  nombre: z.string().min(1, 'El nombre es requerido').optional(),
  rif: z.string().optional(),
  tipo: z.string().optional(),
  activo: z.boolean().optional(),
  cuentaContableId: z.string().optional().nullable(),
  saldoActualVes: z.number().optional(),
  saldoActualUsd: z.number().optional(),
});

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasInternalAccess(role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await context.params;

  const banco = await prisma.banco.findUnique({
    where: { id },
    include: {
      cuentaContable: {
        select: { id: true, codigo: true, nombre: true },
      },
    },
  });

  if (!banco) {
    return NextResponse.json({ error: 'Banco no encontrado' }, { status: 404 });
  }

  return NextResponse.json({ banco });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteInternal(role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = updateBancoSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const banco = await prisma.banco.update({
      where: { id },
      data: {
        ...parse.data,
        actualizadoPor: session.user!.id,
        actualizadoEn: new Date(),
      },
      include: {
        cuentaContable: {
          select: { id: true, codigo: true, nombre: true },
        },
      },
    });
    return NextResponse.json({ banco });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json({ error: 'Ya existe un banco con ese código' }, { status: 409 });
    }
    return NextResponse.json({ error: 'No se pudo actualizar el banco' }, { status: 500 });
  }
}