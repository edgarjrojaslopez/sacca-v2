 import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { auth } from '../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../lib/rbac';
import { z } from 'zod';

const createExchangeRateSchema = z.object({
  rate: z.number().positive(),
  source: z.string().min(1),
  effectiveDate: z.string().datetime(),
});

export async function POST(
  request: Request,
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = createExchangeRateSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json({ error: 'Datos de entrada inválidos', details: parse.error.flatten() }, { status: 422 });
  }

  const { rate, source, effectiveDate } = parse.data;

  try {
    const newRate = await prisma.exchangeRate.create({
      data: {
        currencyPair: 'USD/VES',
        rate,
        source,
        effectiveDate: new Date(effectiveDate),
      },
    });

    return NextResponse.json({
      id: newRate.id,
      currencyPair: newRate.currencyPair,
      rate: Number(newRate.rate),
      source: newRate.source,
      effectiveDate: newRate.effectiveDate.toISOString(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe una tasa para la fecha indicada' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo registrar la tasa' }, { status: 500 });
  }
}
