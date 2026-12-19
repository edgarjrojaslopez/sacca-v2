import { NextResponse } from 'next/server';
import { previewPayroll } from '@/lib/nomina-service';
import { payrollErrorResponse, readPayrollForm, requireWriter } from '@/lib/nomina-http';

export const runtime = 'nodejs';

// Vista previa: valida sin escribir. El auditor no sube archivos (solo lectura).
export async function POST(request: Request) {
  const { error } = await requireWriter();
  if (error) return error;
  try {
    const input = await readPayrollForm(request);
    return NextResponse.json(await previewPayroll(input));
  } catch (e) {
    return payrollErrorResponse(e, 'No se pudo validar el archivo');
  }
}
