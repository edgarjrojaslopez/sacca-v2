import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { hasInternalAccess } from '@/lib/rbac';
import { findSocio, serializeSocio, serializeEntry } from '@/lib/socios-service';
import { APORTE_LABELS, computeHaberes, serializeHaberes, signedEntryAmount } from '@/lib/socios';

export const runtime = 'nodejs';

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

// Estado de cuenta por período: saldo inicial + movimientos del período +
// saldo final, todo derivado del ledger. ?from=YYYY-MM-DD&to=YYYY-MM-DD
// &format=csv para descargar.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasInternalAccess(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await params;
  const socio = await findSocio(id);
  if (!socio) return NextResponse.json({ error: 'Socio no encontrado' }, { status: 404 });

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const from = searchParams.get('from')
    ? new Date(`${searchParams.get('from')}T00:00:00`)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = searchParams.get('to')
    ? new Date(`${searchParams.get('to')}T23:59:59.999`)
    : now;
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return NextResponse.json({ error: 'Período inválido' }, { status: 422 });
  }

  const account = await prisma.savingsAccount.findUnique({ where: { memberId: id } });
  const all = account
    ? await prisma.savingsLedger.findMany({
        where: { accountId: account.id },
        orderBy: [{ transactionDate: 'asc' }, { createdAt: 'asc' }],
        include: {
          createdBy: { select: { id: true, fullName: true, email: true } },
          reversedBy: { select: { id: true, referenceCode: true } },
          reversalOf: { select: { id: true, referenceCode: true } },
        },
      })
    : [];

  const before = all.filter((e) => e.transactionDate < from);
  const period = all.filter((e) => e.transactionDate >= from && e.transactionDate <= to);
  const opening = computeHaberes(before);
  const closing = computeHaberes([...before, ...period]);
  const periodTotal = period.reduce(
    (acc, e) => acc.plus(signedEntryAmount(e)),
    opening.totalVes.times(0),
  );

  if (searchParams.get('format') === 'csv') {
    const lines: string[] = [
      ['SACCA - Estado de cuenta de haberes'].map(csvCell).join(';'),
      ['Socio', socio.fullName, 'Cedula', socio.nationalId ?? ''].map(csvCell).join(';'),
      ['Periodo', from.toISOString().slice(0, 10), 'al', to.toISOString().slice(0, 10)]
        .map(csvCell)
        .join(';'),
      ['Saldo inicial (Bs.)', opening.totalVes.toFixed(2)].map(csvCell).join(';'),
      '',
      ['Fecha', 'Tipo', 'Referencia', 'Descripcion', 'Monto firmado (Bs.)', 'Estado']
        .map(csvCell)
        .join(';'),
      ...period.map((e) =>
        [
          e.transactionDate.toISOString().slice(0, 10),
          (APORTE_LABELS as Record<string, string>)[e.transactionType] ?? e.transactionType,
          e.referenceCode ?? '',
          e.isReversal ? `Reverso: ${e.reversalReason ?? ''}` : e.description ?? '',
          signedEntryAmount(e).toFixed(2),
          e.isReversal ? 'REVERSO' : e.reversedBy ? 'REVERTIDO' : 'REGISTRADO',
        ]
          .map(csvCell)
          .join(';'),
      ),
      '',
      ['Movimientos del periodo (Bs.)', periodTotal.toFixed(2)].map(csvCell).join(';'),
      ['Saldo final (Bs.)', closing.totalVes.toFixed(2)].map(csvCell).join(';'),
      ['Aporte socio (Bs.)', closing.memberContributionVes.toFixed(2)].map(csvCell).join(';'),
      ['Aporte patronal (Bs.)', closing.employerContributionVes.toFixed(2)].map(csvCell).join(';'),
      ['Aporte voluntario (Bs.)', closing.voluntarySavingsVes.toFixed(2)].map(csvCell).join(';'),
      ['Disponible 80% (Bs.)', closing.availableVes.toFixed(2)].map(csvCell).join(';'),
    ];
    return new NextResponse(`\uFEFF${lines.join('\r\n')}`, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="estado-cuenta-${socio.nationalId ?? socio.id}.csv"`,
      },
    });
  }

  return NextResponse.json({
    socio: serializeSocio(socio),
    periodo: { from: from.toISOString(), to: to.toISOString() },
    saldoInicial: serializeHaberes(opening),
    movimientos: period.map((e) => ({
      ...serializeEntry(e),
      signedAmountVes: signedEntryAmount(e).toFixed(4),
    })),
    movimientosPeriodoVes: periodTotal.toFixed(4),
    saldoFinal: serializeHaberes(closing),
  });
}
