import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { z } from 'zod';

export const runtime = 'nodejs';

const createBancoSchema = z.object({
  codigo: z.string().length(4, 'El código debe tener 4 dígitos'),
  nombre: z.string().min(1, 'El nombre es requerido'),
  rif: z.string().optional(),
  tipo: z.string().optional(),
  activo: z.boolean().optional(),
  cuentaContableId: z.string().optional().nullable(),
  saldoActualVes: z.number().optional(),
  saldoActualUsd: z.number().optional(),
});

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasInternalAccess(role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const bancos = await prisma.banco.findMany({
    where: { activo: true },
    orderBy: { nombre: 'asc' },
    include: {
      cuentaContable: {
        select: { id: true, codigo: true, nombre: true },
      },
    },
  });

  return NextResponse.json({ bancos });
}

export async function POST(request: Request) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteInternal(role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = createBancoSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const banco = await prisma.banco.create({
      data: {
        codigo: parse.data.codigo,
        nombre: parse.data.nombre,
        rif: parse.data.rif,
        tipo: parse.data.tipo,
        activo: parse.data.activo ?? true,
        cuentaContableId: parse.data.cuentaContableId,
        saldoActualVes: parse.data.saldoActualVes ?? 0,
        saldoActualUsd: parse.data.saldoActualUsd ?? 0,
        creadoPor: session.user!.id,
      },
      include: {
        cuentaContable: {
          select: { id: true, codigo: true, nombre: true },
        },
      },
    });

    return NextResponse.json({ banco }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe un banco con ese código' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo crear el banco' }, { status: 500 });
  }
}