import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireReader } from '@/lib/nomina-http';

export const runtime = 'nodejs';

export async function GET() {
  const { error } = await requireReader();
  if (error) return error;
  const tipos = await prisma.loanType.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json({
    tipos: tipos.map((t) => ({
      id: t.id,
      name: t.name,
      maxInstallments: t.maxInstallments,
      annualInterestRate: t.annualInterestRate.toString(),
      maxHaberesPercentage: t.maxHaberesPercentage.toString(),
      isIndexedToUsd: t.isIndexedToUsd,
      requiresGuarantors: t.requiresGuarantors,
    })),
  });
}
