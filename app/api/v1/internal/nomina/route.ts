import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { serializeBatch } from '@/lib/nomina-service';
import { requireReader } from '@/lib/nomina-http';

export const runtime = 'nodejs';

export async function GET() {
  const { error } = await requireReader();
  if (error) return error;
  const batches = await prisma.payrollBatch.findMany({
    orderBy: { confirmedAt: 'desc' },
    take: 100,
    include: {
      confirmedBy: { select: { fullName: true, email: true } },
      reversedBy: { select: { fullName: true, email: true } },
    },
  });
  return NextResponse.json({ batches: batches.map(serializeBatch) });
}
