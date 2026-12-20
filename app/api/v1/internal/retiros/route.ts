import { NextResponse } from 'next/server';
import { requireReader, requireWriter } from '@/lib/nomina-http';
import { createWithdrawal, listWithdrawals } from '@/lib/retiros-service';
import { withdrawalErrorResponse, withdrawalSchema } from '@/lib/retiros-http';
import { readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { error } = await requireReader();
  if (error) return error;
  const url = new URL(request.url);
  const withdrawals = await listWithdrawals({
    status: url.searchParams.get('status'),
    memberId: url.searchParams.get('memberId'),
  });
  return NextResponse.json({ withdrawals });
}

export async function POST(request: Request) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const parse = withdrawalSchema.safeParse(await readJson(request));
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  if (parse.data.type === 'PARTIAL' && !parse.data.amountVes) {
    return NextResponse.json({ error: 'El monto es obligatorio para retiro parcial' }, { status: 422 });
  }
  try {
    const detail = await createWithdrawal(parse.data, {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json(detail, { status: 201 });
  } catch (e) {
    return withdrawalErrorResponse(e, 'No se pudo crear la solicitud de retiro');
  }
}
