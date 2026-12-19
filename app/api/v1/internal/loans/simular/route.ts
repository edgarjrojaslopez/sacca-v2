import { NextResponse } from 'next/server';
import { requireReader } from '@/lib/nomina-http';
import { simulateLoan } from '@/lib/prestamos-service';
import { loanApplicationSchema, loanErrorResponse, readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

// Simulación sin escribir: también la puede usar el auditor (solo lectura).
export async function POST(request: Request) {
  const { error, session } = await requireReader();
  if (error) return error;
  const parse = loanApplicationSchema.safeParse(await readJson(request));
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  try {
    const result = await simulateLoan(parse.data, {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json(result);
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo simular el préstamo');
  }
}
