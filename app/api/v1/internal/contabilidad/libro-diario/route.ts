import { NextResponse } from 'next/server';
import prisma from '../../../../../../lib/prisma';
import { auth } from '../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../lib/rbac';

export async function GET(request: Request) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const fechaDesde = searchParams.get('desde');
  const fechaHasta = searchParams.get('hasta');
  const cuentaId = searchParams.get('cuentaId');

  const asientos = await prisma.asientoContable.findMany({
    where: {
      comprobante: {
        estado: 'CONTABILIZADO',
        ...(fechaDesde && { fecha: { gte: new Date(fechaDesde) } }),
        ...(fechaHasta && {
          fecha: {
            ...(fechaDesde ? { lte: new Date(fechaHasta) } : {}),
          },
        }),
        ...(cuentaId && { cuentaContableId: cuentaId }),
      },
    },
    include: {
      comprobante: {
        select: { numero: true, fecha: true, tipo: true, descripcion: true },
      },
      cuentaContable: {
        select: { codigo: true, nombre: true, clase: true, naturaleza: true },
      },
    },
    orderBy: [
      { comprobante: { fecha: 'asc' } },
      { comprobante: { numero: 'asc' } },
      { orden: 'asc' },
    ],
  });

  return NextResponse.json({ asientos });
}
