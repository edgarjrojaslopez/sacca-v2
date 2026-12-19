import { NextResponse } from 'next/server';
import { requireReader } from '@/lib/nomina-http';
import { getLoanDetail } from '@/lib/prestamos-service';
import { loanErrorResponse } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireReader();
  if (error) return error;
  const { id } = await params;
  try {
    return NextResponse.json(await getLoanDetail(id));
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo cargar el préstamo');
  }
}
