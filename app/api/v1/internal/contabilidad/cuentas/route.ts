import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { z } from 'zod';

export const runtime = 'nodejs';

// Función para generar el código completo formateado SUDECA
// Formato: xxx.xx.xx.xx (9 dígitos) + xxx (3 dígitos) + xxxxxxxx (8 dígitos)
function generarCodigoCompleto(codContable: string, codPrimerAuxiliar: string, codContableAuxiliar: string | null | undefined): string {
  const cc = String(codContable || '000000000').padStart(9, '0');
  const cpa = String(codPrimerAuxiliar || '000').padStart(3, '0');
  const cca = codContableAuxiliar ? String(codContableAuxiliar).padStart(8, '0') : null;

  // Formato SUDECA para codContable: xxx.xx.xx.xx (4 segmentos: 3-2-2-2)
  const formattedCC = `${cc.substring(0, 3)}.${cc.substring(3, 5)}.${cc.substring(5, 7)}.${cc.substring(7, 9)}`;

  // codPrimerAuxiliar se agrega como segmento final sin formato interno
  if (cpa !== '000') {
    if (cca) {
      // CodContableAuxiliar (8 dígitos) como segmento con formato xxxxxxxx
      return `${formattedCC}.${cpa}.${cca}`;
    }
    return `${formattedCC}.${cpa}`;
  }

  return formattedCC;
}

// Función para parsear código completo y extraer las tres partes
// Formatos admitidos:
// - xxx.xx.xx.xx (9 dígitos) -> codContable solo
// - xxx.xx.xx.xx.xxx (12 dígitos) -> codContable + codPrimerAuxiliar
// - xxx.xx.xx.xx.xxx.xxxxxxxx (20 dígitos) -> codContable + codPrimerAuxiliar + codContableAuxiliar
function parsearCodigoCompleto(codigo: string): { codContable: string; codPrimerAuxiliar: string; codContableAuxiliar: string | null } {
  const partes = codigo.split('.');

  // Reconstruir codContable de los primeros 4 segmentos
  const cc = (partes[0] || '').padStart(3, '0');
  const cc2 = (partes[1] || '00').padStart(2, '0');
  const cc3 = (partes[2] || '00').padStart(2, '0');
  const cc4 = (partes[3] || '00').padStart(2, '0');
  const codContable = `${cc}${cc2}${cc3}${cc4}`;

  // codPrimerAuxiliar es el quinto segmento (3 dígitos)
  const codPrimerAuxiliar = partes[4]?.padStart(3, '0') || '000';

  // codContableAuxiliar es el sexto segmento (8 dígitos)
  const codContableAuxiliar = partes[5]?.padStart(8, '0') || null;

  return { codContable, codPrimerAuxiliar, codContableAuxiliar };
}

const createCuentaSchema = z.object({
  codContable: z.string().min(1).max(9, 'CodContable máximo 9 dígitos'),
  codPrimerAuxiliar: z.string().min(1).max(3, 'CodPrimerAuxiliar máximo 3 dígitos'),
  codContableAuxiliar: z.string().max(8, 'CodContableAuxiliar máximo 8 dígitos').optional().nullable(),
  nombre: z.string().min(1, 'Nombre requerido'),
  clase: z.enum(['ACTIVOS', 'PASIVOS', 'PATRIMONIO', 'INGRESOS', 'GASTOS', 'IMPUESTOS', 'CUENTAORDEN']),
  naturaleza: z.enum(['DEUDORA', 'ACREDORA']),
  nivel: z.number().int().min(1).max(5),
  cuentaPadre: z.string().optional().nullable(),
});

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasInternalAccess(role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const cuentas = await prisma.cuentaContable.findMany({
    where: { activo: true },
    orderBy: [
      { codContable: 'asc' },
      { codPrimerAuxiliar: 'asc' },
      { codContableAuxiliar: 'asc' },
    ],
  });

  if (cuentas.length === 0) {
    return NextResponse.json({ error: 'No hay cuentas en el sistema' }, { status: 404 });
  }

  // Agregar código formateado a cada cuenta
  const cuentasConCodigo = cuentas.map(cuenta => ({
    ...cuenta,
    codigoFormateado: generarCodigoCompleto(cuenta.codContable, cuenta.codPrimerAuxiliar, cuenta.codContableAuxiliar),
    codigoNormalizado: `${cuenta.codContable}.${cuenta.codPrimerAuxiliar}${cuenta.codContableAuxiliar ? `.${cuenta.codContableAuxiliar}` : ''}`,
  }));

  console.log('Cuentas encontradas:', cuentas.length);

  return NextResponse.json({ cuentas: cuentasConCodigo });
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

  const parse = createCuentaSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.flatten() },
      { status: 422 },
    );
  }

  // Generar código completo único
  const codigoCompleto = generarCodigoCompleto(
    parse.data.codContable,
    parse.data.codPrimerAuxiliar,
    parse.data.codContableAuxiliar
  );

  try {
    const cuenta = await prisma.cuentaContable.create({
      data: {
        codigo: codigoCompleto,
        codContable: parse.data.codContable.padStart(9, '0'),
        codPrimerAuxiliar: parse.data.codPrimerAuxiliar.padStart(3, '0'),
        codContableAuxiliar: parse.data.codContableAuxiliar?.padStart(8, '0') || null,
        nombre: parse.data.nombre,
        clase: parse.data.clase,
        naturaleza: parse.data.naturaleza,
        nivel: parse.data.nivel,
        cuentaPadre: parse.data.cuentaPadre,
        creadoPor: session.user!.id,
      },
    });

    return NextResponse.json({
      cuenta: {
        ...cuenta,
        codigoFormateado: generarCodigoCompleto(cuenta.codContable, cuenta.codPrimerAuxiliar, cuenta.codContableAuxiliar),
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe una cuenta con ese código' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo crear la cuenta contable' }, { status: 500 });
  }
}