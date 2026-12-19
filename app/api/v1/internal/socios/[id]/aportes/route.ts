import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal } from '@/lib/rbac';
import {
  findSocio,
  ensureAccount,
  refreshAccountSummary,
  serializeEntry,
  auditTx,
} from '@/lib/socios-service';
import {
  APORTE_TYPES,
  checkDuplicateReference,
  normalizeReference,
  serializeHaberes,
} from '@/lib/socios';
import { dec } from '@/lib/money';

export const runtime = 'nodejs';

const aporteSchema = z.object({
  transactionType: z.enum(APORTE_TYPES),
  amountVes: z.string().regex(/^\d+(\.\d{1,4})?$/, 'Monto inválido'),
  referenceCode: z.string().trim().min(3, 'La referencia es requerida').max(60),
  transactionDate: z.string().optional(),
  description: z.string().trim().max(255).optional().nullable(),
});

// Registrar un aporte: entra al ledger inmutable. Repetir la misma
// referencia (por cuenta) no duplica: devuelve el movimiento existente.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteInternal(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await params;
  const socio = await findSocio(id);
  if (!socio) return NextResponse.json({ error: 'Socio no encontrado' }, { status: 404 });
  if (socio.status !== 'ACTIVE') {
    return NextResponse.json(
      { error: 'Solo se registran aportes a socios activos' },
      { status: 422 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }
  const parse = aporteSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  const data = parse.data;
  if (dec(data.amountVes).lessThanOrEqualTo(0)) {
    return NextResponse.json({ error: 'El monto debe ser mayor que cero' }, { status: 422 });
  }
  const referenceCode = normalizeReference(data.referenceCode);
  const transactionDate = data.transactionDate ? new Date(data.transactionDate) : new Date();
  if (Number.isNaN(transactionDate.getTime())) {
    return NextResponse.json({ error: 'Fecha inválida' }, { status: 422 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const account = await ensureAccount(tx, id);
      const existing = await tx.savingsLedger.findUnique({
        where: { accountId_referenceCode: { accountId: account.id, referenceCode } },
      });
      const duplicate = checkDuplicateReference(existing, data);
      if (duplicate === 'same' && existing) {
        return { entry: existing, duplicate: true, haberes: null };
      }
      if (duplicate === 'conflict') {
        throw Object.assign(new Error('REFERENCE_CONFLICT'), { code: 'REFERENCE_CONFLICT' });
      }
      const entry = await tx.savingsLedger.create({
        data: {
          accountId: account.id,
          transactionType: data.transactionType,
          amountVes: data.amountVes,
          referenceCode,
          description: data.description || null,
          transactionDate,
          createdById: session.user!.id,
        },
      });
      const haberes = await refreshAccountSummary(tx, account.id);
      await auditTx(tx, {
        userId: session.user!.id,
        action: 'APORTE_CREATED',
        entityName: 'SavingsLedger',
        entityId: entry.id,
        newValues: {
          socioId: id,
          transactionType: data.transactionType,
          amountVes: data.amountVes,
          referenceCode,
        },
      });
      return { entry, duplicate: false, haberes };
    });

    return NextResponse.json(
      {
        movimiento: serializeEntry(result.entry),
        duplicate: result.duplicate,
        haberes: result.haberes ? serializeHaberes(result.haberes) : undefined,
        message: result.duplicate
          ? 'Referencia ya registrada; no se duplicó el aporte'
          : 'Aporte registrado',
      },
      { status: result.duplicate ? 200 : 201 },
    );
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === 'REFERENCE_CONFLICT') {
      return NextResponse.json(
        { error: 'Esa referencia ya existe con otro tipo o monto' },
        { status: 409 },
      );
    }
    if ((error as { code?: string })?.code === 'P2002') {
      return NextResponse.json(
        { error: 'Esa referencia ya fue registrada para este socio' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo registrar el aporte' }, { status: 500 });
  }
}
