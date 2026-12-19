import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { auth } from '../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../lib/rbac';

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const cuentas = await prisma.cuentaPorPagar.findMany({
    include: {
      factura: {
        include: {
          proveedor: {
            select: { id: true, rif: true, nombre: true },
          },
        },
      },
      pagos: {
        orderBy: { fecha: 'desc' },
      },
    },
    orderBy: { creadoEn: 'desc' },
  });

  return NextResponse.json({ cuentas });
}
