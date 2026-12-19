import { NextResponse } from 'next/server';
import { requireWriter } from '@/lib/nomina-http';
import { registerLoanPayment } from '@/lib/prestamos-service';
import { loanErrorResponse, readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const { id } = await params;
  const body = (await readJson(request)) as {
    amountVes?: string;
    referenceCode?: string;
    paymentDate?: string;
  };
  if (!body.amountVes || !/^\d+(\.\d{1,2})?$/.test(body.amountVes)) {
    return NextResponse.json({ error: 'Monto de pago inválido (ej. 621.94)' }, { status: 422 });
  }
  try {
    const detail = await registerLoanPayment(
      id,
      {
        amountVes: body.amountVes,
        referenceCode: body.referenceCode ?? '',
        paymentDate: body.paymentDate ?? null,
      },
      { id: session!.user!.id!, role: session!.user!.role },
    );
    return NextResponse.json(detail);
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo registrar el pago');
  }
}
