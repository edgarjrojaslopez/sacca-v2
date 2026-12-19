import { NextResponse } from 'next/server';
import { z } from 'zod';
import { LoanError } from './prestamos-service';

export const loanApplicationSchema = z.object({
  memberId: z.string().min(1, 'Selecciona el socio'),
  loanTypeId: z.string().min(1, 'Selecciona el tipo de préstamo'),
  amountVes: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Monto inválido (ej. 7000.00)'),
  termCount: z.coerce.number().int().min(1, 'Plazo mínimo 1 cuota').max(360),
  frequency: z.enum(['BIWEEKLY', 'MONTHLY']),
  purpose: z.string().max(191).optional().nullable(),
  seniorityExceptionReason: z.string().max(191).optional().nullable(),
});

export function loanErrorResponse(error: unknown, fallback: string) {
  if (error instanceof LoanError) {
    return NextResponse.json(
      { error: error.message, details: error.details ?? undefined },
      { status: error.status },
    );
  }
  if ((error as { code?: string })?.code === 'P2002') {
    return NextResponse.json(
      { error: 'Ya existe un registro con esa referencia; no se duplicó nada' },
      { status: 409 },
    );
  }
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
