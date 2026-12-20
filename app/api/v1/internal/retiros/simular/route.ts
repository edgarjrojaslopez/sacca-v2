import { NextResponse } from 'next/server';
import { requireReader } from '@/lib/nomina-http';
import { simulateWithdrawal } from '@/lib/retiros-service';
import { withdrawalErrorResponse, withdrawalSchema } from '@/lib/retiros-http';
import { readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

// Simulación sin escribir: también la puede usar el auditor (solo lectura).
export async function POST(request: Request) {
  const { error } = await requireReader();
  if (error) return error;
  const parse = withdrawalSchema.safeParse(await readJson(request));
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  try {
    const result = await simulateWithdrawal({
      ...parse.data,
      amountVes: parse.data.amountVes ?? '0',
    });
    return NextResponse.json(result);
  } catch (e) {
    return withdrawalErrorResponse(e, 'No se pudo simular el retiro');
  }
}
