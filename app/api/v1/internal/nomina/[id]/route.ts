import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { serializeBatch } from '@/lib/nomina-service';
import { serializeEntry } from '@/lib/socios-service';
import { requireReader } from '@/lib/nomina-http';

export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireReader();
  if (error) return error;
  const { id } = await params;
  const batch = await prisma.payrollBatch.findUnique({
    where: { id },
    include: {
      confirmedBy: { select: { fullName: true, email: true } },
      reversedBy: { select: { fullName: true, email: true } },
      entries: {
        orderBy: [{ createdAt: 'asc' }],
        include: {
          account: { include: { member: { select: { fullName: true, nationalId: true } } } },
          createdBy: { select: { id: true, fullName: true, email: true } },
          reversedBy: { select: { id: true, referenceCode: true } },
          reversalOf: { select: { id: true, referenceCode: true } },
        },
      },
    },
  });
  if (!batch) return NextResponse.json({ error: 'Lote no encontrado' }, { status: 404 });
  return NextResponse.json({
    batch: serializeBatch(batch),
    entries: batch.entries.map((e) => ({
      ...serializeEntry(e),
      socioName: e.account.member.fullName,
      cedula: e.account.member.nationalId,
    })),
  });
}
