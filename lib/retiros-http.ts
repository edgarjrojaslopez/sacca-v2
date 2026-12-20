import { NextResponse } from 'next/server';
import { z } from 'zod';
import { WithdrawalError } from './retiros-service';

export const withdrawalSchema = z.object({
  memberId: z.string().min(1, 'Selecciona el socio'),
  type: z.enum(['PARTIAL', 'TOTAL']),
  amountVes: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Monto inválido (ej. 5000.00)')
    .optional()
    .nullable(),
  reason: z.string().max(191).optional().nullable(),
});

export const payWithdrawalSchema = z.object({
  referenceCode: z.string().min(1, 'La referencia del pago es obligatoria').max(100),
  paymentMethod: z.string().min(1, 'El método de pago es obligatorio').max(100),
  bankReference: z.string().max(191).optional().nullable(),
  amountVes: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Monto inválido (ej. 5000.00)')
    .optional()
    .nullable(),
  paymentDate: z.string().optional().nullable(),
});

export const reasonSchema = z.object({
  reason: z.string().max(500).optional().nullable(),
});

export function withdrawalErrorResponse(error: unknown, fallback: string) {
  if (error instanceof WithdrawalError) {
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
