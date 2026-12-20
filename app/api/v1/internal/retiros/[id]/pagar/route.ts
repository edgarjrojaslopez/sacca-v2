import { NextResponse } from 'next/server';
import { requireWriter } from '@/lib/nomina-http';
import { payWithdrawal } from '@/lib/retiros-service';
import { withdrawalErrorResponse, payWithdrawalSchema } from '@/lib/retiros-http';
import { readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const { id } = await params;
  const parse = payWithdrawalSchema.safeParse(await readJson(request));
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  try {
    const detail = await payWithdrawal(id, parse.data, { id: session!.user!.id!, role: session!.user!.role });
    return NextResponse.json(detail);
  } catch (e) {
    return withdrawalErrorResponse(e, 'No se pudo pagar el retiro');
  }
}
