import { NextResponse } from 'next/server';
import { requireWriter } from '@/lib/nomina-http';
import { disburseLoan } from '@/lib/prestamos-service';
import { loanErrorResponse, readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const { id } = await params;
  const body = (await readJson(request)) as {
    disbursementDate?: string;
    referenceCode?: string;
  };
  try {
    const detail = await disburseLoan(
      id,
      { disbursementDate: body.disbursementDate ?? null, referenceCode: body.referenceCode ?? null },
      { id: session!.user!.id!, role: session!.user!.role },
    );
    return NextResponse.json(detail);
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo desembolsar el préstamo');
  }
}
