import { NextResponse } from 'next/server';
import { confirmPayroll } from '@/lib/nomina-service';
import { payrollErrorResponse, readPayrollForm, requireWriter } from '@/lib/nomina-http';

export const runtime = 'nodejs';

// Confirmación: revalida todo en servidor y acredita el lote (todo o nada).
export async function POST(request: Request) {
  const { session, error } = await requireWriter();
  if (error) return error;
  try {
    const input = await readPayrollForm(request);
    const batch = await confirmPayroll(input, {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json({ batch, message: 'Lote de nómina confirmado' }, { status: 201 });
  } catch (e) {
    return payrollErrorResponse(e, 'No se pudo confirmar el lote');
  }
}
