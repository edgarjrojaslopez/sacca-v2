import { NextResponse } from 'next/server';
import { z } from 'zod';
import { reversePayrollBatch } from '@/lib/nomina-service';
import { payrollErrorResponse, requireWriter } from '@/lib/nomina-http';

export const runtime = 'nodejs';

const schema = z.object({
  reason: z.string().trim().min(5, 'El motivo del reverso es obligatorio').max(255),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireWriter();
  if (error) return error;
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }
  const parse = schema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  try {
    const batch = await reversePayrollBatch(id, parse.data.reason, {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json({ batch, message: 'Lote reversado' });
  } catch (e) {
    return payrollErrorResponse(e, 'No se pudo reversar el lote');
  }
}
