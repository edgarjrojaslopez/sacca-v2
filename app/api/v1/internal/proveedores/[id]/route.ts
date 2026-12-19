import { NextResponse } from 'next/server';
import prisma from '../../../../../../lib/prisma';
import { auth } from '../../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../../lib/rbac';
import { RIF_REGEX, PAGO_MOVIL_REGEX, normalizeRif } from '../../../../../../lib/validators';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';

const updateProveedorSchema = z
  .object({
    rif: z
      .string()
      .trim()
      .regex(
        RIF_REGEX,
        'RIF inválido: debe ser J-, V-, E-, G-, C- o P- + 8 dígitos y dígito de verificación',
      )
      .optional(),
    nombre: z.string().trim().min(1, 'Razón social requerida').optional(),
    direccion: z.string().trim().nullable().optional(),
    telefono: z.string().trim().nullable().optional(),
    email: z.string().trim().email().nullable().optional(),
    contacto: z.string().trim().nullable().optional(),
    tipoPersona: z
      .enum(['NATURAL_RESIDENTE', 'NATURAL_NO_RESIDENTE', 'JURIDICA_DOMICILIADA', 'JURIDICA_NO_DOMICILIADA'])
      .optional(),
    condicionIva: z.enum(['ORDINARIO', 'FORMAL', 'NO_SUJETO']).optional(),
    retencionIva: z.number().min(0).max(100).nullable().optional(),
    agenteRetencion: z.boolean().optional(),
    sujetoRetencionIsler: z.boolean().optional(),
    codigoActividad: z.string().trim().nullable().optional(),
    codigoMunicipal: z.string().trim().nullable().optional(),
    monedaOperacion: z.enum(['VES', 'USD', 'MULTIMONEDA']).optional(),
    banco: z.string().trim().nullable().optional(),
    numeroCuenta: z
      .string()
      .trim()
      .regex(/^\d{20}$/, 'La cuenta bancaria debe tener exactamente 20 dígitos')
      .nullable()
      .optional(),
    tipoCuenta: z.enum(['CORRIENTE', 'AHORRO']).optional(),
    titularCuenta: z.string().trim().nullable().optional(),
    documentoTitular: z.string().trim().nullable().optional(),
    pagoMovilBanco: z.string().trim().nullable().optional(),
    pagoMovilTelefono: z
      .string()
      .trim()
      .regex(PAGO_MOVIL_REGEX, 'El teléfono de pago móvil debe tener 11 dígitos (ej. 0412-7254310)')
      .nullable()
      .optional(),
    pagoMovilDocumento: z.string().trim().nullable().optional(),
    cuentaCustodia: z.string().trim().nullable().optional(),
    zelle: z.string().trim().nullable().optional(),
    wireInternacional: z.string().trim().nullable().optional(),
    billeteraDigital: z.string().trim().nullable().optional(),
    cuentaContableId: z.string().trim().nullable().optional(),
    diasCredito: z.number().int().min(0, 'No puede ser negativo').optional(),
    fechaVencimientoRif: z.string().trim().nullable().optional(),
    status: z.enum(['ACTIVO', 'INACTIVO', 'SUSPENDIDO']).optional(),
  })
  .refine((data) => !data.numeroCuenta || Boolean(data.banco) || data.banco === undefined, {
    message: 'Indique el banco cuando proporcione un número de cuenta',
    path: ['banco'],
  })
  .refine((data) => !data.pagoMovilTelefono || Boolean(data.pagoMovilBanco) || data.pagoMovilBanco === undefined, {
    message: 'Indique el banco para el pago móvil',
    path: ['pagoMovilBanco'],
  });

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

  const proveedor = await prisma.proveedor.findUnique({
    where: { id },
    include: {
      facturas: {
        orderBy: { fecha: 'desc' },
        take: 10,
      },
      cuentaContable: true,
    },
  });

  if (!proveedor) {
    return NextResponse.json({ error: 'Proveedor no encontrado' }, { status: 404 });
  }

  return NextResponse.json({ proveedor });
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = updateProveedorSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  const { rif, ...data } = parse.data;
  const patch: Record<string, unknown> = { ...data };
  if (rif !== undefined) {
    patch.rif = normalizeRif(rif);
  }
  if (data.fechaVencimientoRif !== undefined) {
    patch.fechaVencimientoRif = data.fechaVencimientoRif ? new Date(data.fechaVencimientoRif) : null;
  }

  try {
    const proveedor = await prisma.proveedor.update({
      where: { id },
      data: {
        ...(patch as Prisma.ProveedorUpdateInput),
        actualizadoPor: session.user.id,
      },
      include: {
        facturas: {
          orderBy: { fecha: 'desc' },
          take: 10,
        },
        cuentaContable: true,
      },
    });

    return NextResponse.json({ proveedor });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe un proveedor con ese RIF' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo actualizar el proveedor' }, { status: 500 });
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

  try {
    await prisma.proveedor.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Proveedor eliminado' });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo eliminar el proveedor' }, { status: 500 });
  }
}
