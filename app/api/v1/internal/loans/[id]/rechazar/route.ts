import { NextResponse } from 'next/server';
import { requireWriter } from '@/lib/nomina-http';
import { reviewLoan } from '@/lib/prestamos-service';
import { loanErrorResponse, readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const { id } = await params;
  const body = (await readJson(request)) as { reason?: string };
  try {
    const detail = await reviewLoan(id, 'REJECT', body.reason ?? null, {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json(detail);
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo rechazar el préstamo');
  }
}
