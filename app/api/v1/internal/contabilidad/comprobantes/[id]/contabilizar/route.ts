import { NextResponse } from 'next/server';
import prisma from '../../../../../../../../lib/prisma';
import { auth } from '../../../../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../../../../lib/rbac';
import { isBalanced, sumDec } from '../../../../../../../../lib/money';

export async function POST(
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

  const comprobante = await prisma.comprobanteContable.findUnique({
    where: { id },
    include: {
      asientos: true,
    },
  });

  if (!comprobante) {
    return NextResponse.json({ error: 'Comprobante no encontrado' }, { status: 404 });
  }

  if (comprobante.estado !== 'BORRADOR') {
    return NextResponse.json(
      { error: 'Solo se pueden contabilizar comprobantes en estado borrador' },
      { status: 403 },
    );
  }

  // Validar balance antes de contabilizar (aritmética decimal, Fase 0)
  const totalDebito = sumDec(comprobante.asientos.map((a: { debitoVes: { toString(): string } }) => a.debitoVes.toString()));
  const totalCredito = sumDec(comprobante.asientos.map((a: { creditoVes: { toString(): string } }) => a.creditoVes.toString()));

  if (!isBalanced([totalDebito], [totalCredito])) {
    return NextResponse.json(
      { error: 'El comprobante no está balanceado: no se puede contabilizar' },
      { status: 422 },
    );
  }

  try {
    const actualizado = await prisma.comprobanteContable.update({
      where: { id },
      data: {
        estado: 'CONTABILIZADO',
        contabilizadoEn: new Date(),
        contabilizadoPor: session.user!.id,
        montoTotalVes: totalDebito.toString(),
      },
      include: {
        asientos: {
          include: {
            cuentaContable: {
              select: { codigo: true, nombre: true },
            },
          },
          orderBy: { orden: 'asc' },
        },
      },
    });

    return NextResponse.json({ comprobante: actualizado });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'No se pudo contabilizar el comprobante' }, { status: 500 });
  }
}
