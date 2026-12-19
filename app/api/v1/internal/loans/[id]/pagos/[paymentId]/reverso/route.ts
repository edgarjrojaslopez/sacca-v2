import { NextResponse } from 'next/server';
import { requireWriter } from '@/lib/nomina-http';
import { reverseLoanPayment } from '@/lib/prestamos-service';
import { loanErrorResponse, readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; paymentId: string }> },
) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const { paymentId } = await params;
  const body = (await readJson(request)) as { reason?: string };
  try {
    const detail = await reverseLoanPayment(paymentId, body.reason ?? '', {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json(detail);
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo reversar el pago');
  }
}
