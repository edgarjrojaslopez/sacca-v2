import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { auth } from '../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../lib/rbac';
import { RIF_REGEX, PAGO_MOVIL_REGEX, normalizeRif } from '../../../../../lib/validators';
import { z } from 'zod';

const createProveedorSchema = z
  .object({
    // 1. Identificación legal y fiscal
    rif: z
      .string()
      .trim()
      .regex(
        RIF_REGEX,
        'RIF inválido: debe ser J-, V-, E-, G-, C- o P- + 8 dígitos y dígito de verificación (ej. J-12345678-9)',
      ),
    nombre: z.string().trim().min(1, 'Razón social requerida'),
    direccion: z.string().trim().optional(),
    telefono: z.string().trim().optional(),
    email: z.string().trim().email().optional(),
    // 2. Perfil tributario
    tipoPersona: z
      .enum(['NATURAL_RESIDENTE', 'NATURAL_NO_RESIDENTE', 'JURIDICA_DOMICILIADA', 'JURIDICA_NO_DOMICILIADA'])
      .optional(),
    condicionIva: z.enum(['ORDINARIO', 'FORMAL', 'NO_SUJETO']).optional(),
    retencionIva: z.number().min(0, 'No puede ser negativo').max(100, 'No puede superar 100%').optional(),
    agenteRetencion: z.boolean().optional(),
    sujetoRetencionIsler: z.boolean().optional(),
    codigoActividad: z.string().trim().optional(),
    codigoMunicipal: z.string().trim().optional(),
    // 3. Datos bancarios y financieros
    monedaOperacion: z.enum(['VES', 'USD', 'MULTIMONEDA']).optional(),
    banco: z.string().trim().optional(),
    numeroCuenta: z
      .string()
      .trim()
      .regex(/^\d{20}$/, 'La cuenta bancaria debe tener exactamente 20 dígitos')
      .optional(),
    tipoCuenta: z.enum(['CORRIENTE', 'AHORRO']).optional(),
    titularCuenta: z.string().trim().optional(),
    documentoTitular: z.string().trim().optional(),
    pagoMovilBanco: z.string().trim().optional(),
    pagoMovilTelefono: z
      .string()
      .trim()
      .regex(PAGO_MOVIL_REGEX, 'El teléfono de pago móvil debe tener 11 dígitos (ej. 0412-7254310)')
      .optional(),
    pagoMovilDocumento: z.string().trim().optional(),
    cuentaCustodia: z.string().trim().optional(),
    zelle: z.string().trim().optional(),
    wireInternacional: z.string().trim().optional(),
    billeteraDigital: z.string().trim().optional(),
    // 4. Parámetros contables y comerciales
    cuentaContableId: z.string().trim().optional(),
    diasCredito: z.number().int().min(0, 'No puede ser negativo').optional(),
    fechaVencimientoRif: z.string().trim().optional(),
    status: z.enum(['ACTIVO', 'INACTIVO', 'SUSPENDIDO']).optional(),
  })
  .refine((data) => !data.numeroCuenta || data.banco, {
    message: 'Indique el banco cuando proporcione un número de cuenta',
    path: ['banco'],
  })
  .refine((data) => !data.pagoMovilTelefono || data.pagoMovilBanco, {
    message: 'Indique el banco para el pago móvil',
    path: ['pagoMovilBanco'],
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

  const proveedores = await prisma.proveedor.findMany({
    orderBy: { nombre: 'asc' },
    include: {
      _count: {
        select: { facturas: true },
      },
    },
  });

  return NextResponse.json({ proveedores });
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

  const parse = createProveedorSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  const { rif, ...data } = parse.data;
  const rifNormalizado = normalizeRif(rif);

  try {
    const proveedor = await prisma.proveedor.create({
      data: {
        rif: rifNormalizado,
        nombre: data.nombre,
        direccion: data.direccion,
        telefono: data.telefono,
        email: data.email,
        tipoPersona: data.tipoPersona,
        condicionIva: data.condicionIva,
        retencionIva: data.retencionIva,
        agenteRetencion: data.agenteRetencion,
        sujetoRetencionIsler: data.sujetoRetencionIsler,
        codigoActividad: data.codigoActividad,
        codigoMunicipal: data.codigoMunicipal,
        monedaOperacion: data.monedaOperacion,
        banco: data.banco,
        numeroCuenta: data.numeroCuenta,
        tipoCuenta: data.tipoCuenta,
        titularCuenta: data.titularCuenta,
        documentoTitular: data.documentoTitular,
        pagoMovilBanco: data.pagoMovilBanco,
        pagoMovilTelefono: data.pagoMovilTelefono,
        pagoMovilDocumento: data.pagoMovilDocumento,
        cuentaCustodia: data.cuentaCustodia,
        zelle: data.zelle,
        wireInternacional: data.wireInternacional,
        billeteraDigital: data.billeteraDigital,
        cuentaContableId: data.cuentaContableId,
        diasCredito: data.diasCredito,
        fechaVencimientoRif: data.fechaVencimientoRif
          ? new Date(data.fechaVencimientoRif)
          : undefined,
        status: data.status,
        creadoPor: session.user.id,
      },
    });

    return NextResponse.json({ proveedor }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe un proveedor con ese RIF' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo crear el proveedor' }, { status: 500 });
  }
}
