import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { z } from 'zod';

export const runtime = 'nodejs';

// Función para generar el código completo formateado
function generarCodigoCompleto(codContable: string, codPrimerAuxiliar: string, codContableAuxiliar: string | null | undefined): string {
  const partes = [codContable.padStart(9, '0'), codPrimerAuxiliar.padStart(3, '0')];
  if (codContableAuxiliar) {
    partes.push(codContableAuxiliar.padStart(8, '0'));
  }
  return partes.join('.');
}

const getUpdateCuentaSchema = z.object({
  codContable: z.string().min(1).max(9, 'CodContable máximo 9 dígitos').optional(),
  codPrimerAuxiliar: z.string().min(1).max(3, 'CodPrimerAuxiliar máximo 3 dígitos').optional(),
  codContableAuxiliar: z.string().max(8, 'CodContableAuxiliar máximo 8 dígitos').optional().nullable(),
  nombre: z.string().min(1).optional(),
  clase: z.enum(['ACTIVOS', 'PASIVOS', 'PATRIMONIO', 'INGRESOS', 'GASTOS', 'IMPUESTOS', 'CUENTAORDEN']).optional(),
  naturaleza: z.enum(['DEUDORA', 'ACREDORA']).optional(),
  nivel: z.number().int().min(1).max(5).optional(),
  cuentaPadre: z.string().optional().nullable(),
  activo: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;

  const cuenta = await prisma.cuentaContable.findUnique({
    where: { id },
    include: {
      hijas: true,
      padre: true,
    },
  });

  if (!cuenta) {
    return NextResponse.json({ error: 'Cuenta contable no encontrada' }, { status: 404 });
  }

  return NextResponse.json({
    cuenta: {
      ...cuenta,
      codigoFormateado: generarCodigoCompleto(cuenta.codContable, cuenta.codPrimerAuxiliar, cuenta.codContableAuxiliar),
    }
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = getUpdateCuentaSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues },
      { status: 422 },
    );
  }

  // Obtener la cuenta actual para generar el nuevo código si cambia alguna parte
  const cuentaActual = await prisma.cuentaContable.findUnique({ where: { id } });
  if (!cuentaActual) {
    return NextResponse.json({ error: 'Cuenta contable no encontrada' }, { status: 404 });
  }

  // Determinar los nuevos valores (usar los actuales si no se proporcionan)
  const nuevoCodContable = parse.data.codContable ?? cuentaActual.codContable;
  const nuevoCodPrimerAuxiliar = parse.data.codPrimerAuxiliar ?? cuentaActual.codPrimerAuxiliar;
  const nuevoCodContableAuxiliar = parse.data.codContableAuxiliar !== undefined
    ? parse.data.codContableAuxiliar
    : cuentaActual.codContableAuxiliar;

  // Generar nuevo código completo
  const nuevoCodigoCompleto = generarCodigoCompleto(
    nuevoCodContable,
    nuevoCodPrimerAuxiliar,
    nuevoCodContableAuxiliar
  );

  try {
    const cuenta = await prisma.cuentaContable.update({
      where: { id },
      data: {
        ...(parse.data.codContable !== undefined && { codContable: parse.data.codContable.padStart(9, '0') }),
        ...(parse.data.codPrimerAuxiliar !== undefined && { codPrimerAuxiliar: parse.data.codPrimerAuxiliar.padStart(3, '0') }),
        ...(parse.data.codContableAuxiliar !== undefined && { codContableAuxiliar: parse.data.codContableAuxiliar?.padStart(8, '0') || null }),
        ...(parse.data.nombre !== undefined && { nombre: parse.data.nombre }),
        ...(parse.data.clase !== undefined && { clase: parse.data.clase }),
        ...(parse.data.naturaleza !== undefined && { naturaleza: parse.data.naturaleza }),
        ...(parse.data.nivel !== undefined && { nivel: parse.data.nivel }),
        ...(parse.data.cuentaPadre !== undefined && { cuentaPadre: parse.data.cuentaPadre }),
        ...(parse.data.activo !== undefined && { activo: parse.data.activo }),
        codigo: nuevoCodigoCompleto,
        actualizadoPor: session.user!.id,
        actualizadoEn: new Date(),
      },
    });

    return NextResponse.json({
      cuenta: {
        ...cuenta,
        codigoFormateado: generarCodigoCompleto(cuenta.codContable, cuenta.codPrimerAuxiliar, cuenta.codContableAuxiliar),
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe una cuenta con ese código' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo actualizar la cuenta contable' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    await prisma.cuentaContable.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Cuenta contable eliminada' });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo eliminar la cuenta contable' }, { status: 500 });
  }
}