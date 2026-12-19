import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal } from '@/lib/rbac';
import { findSocio, refreshAccountSummary, serializeEntry, auditTx } from '@/lib/socios-service';
import {
  canReverseAporte,
  checkDuplicateReference,
  isAporteType,
  normalizeReference,
  serializeHaberes,
} from '@/lib/socios';

export const runtime = 'nodejs';

const reversoSchema = z.object({
  referenceCode: z.string().trim().min(3, 'La referencia del reverso es requerida').max(60),
  reason: z.string().trim().min(5, 'El motivo del reverso es obligatorio').max(255),
});

// Corrección de un aporte: nunca se edita ni se borra el original; se crea
// un movimiento de reverso enlazado, con motivo y segregación de funciones.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; ledgerId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteInternal(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id, ledgerId } = await params;
  const socio = await findSocio(id);
  if (!socio) return NextResponse.json({ error: 'Socio no encontrado' }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }
  const parse = reversoSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  const referenceCode = normalizeReference(parse.data.referenceCode);
  const account = await prisma.savingsAccount.findUnique({ where: { memberId: id } });
  if (!account) return NextResponse.json({ error: 'Socio sin cuenta de haberes' }, { status: 404 });

  const original = await prisma.savingsLedger.findFirst({
    where: { id: ledgerId, accountId: account.id },
    include: { reversedBy: { select: { id: true } } },
  });
  if (!original) return NextResponse.json({ error: 'Movimiento no encontrado' }, { status: 404 });
  if (original.isReversal) {
    return NextResponse.json({ error: 'Un reverso no se puede reversar' }, { status: 422 });
  }
  if (!isAporteType(original.transactionType)) {
    return NextResponse.json(
      { error: 'Solo se reversan aportes en esta fase' },
      { status: 422 },
    );
  }
  if (original.reversedBy) {
    return NextResponse.json({ error: 'Este aporte ya fue revertido' }, { status: 409 });
  }

  const decision = canReverseAporte({
    actorId: session.user.id!,
    actorRole: session.user.role,
    createdById: original.createdById,
    reason: parse.data.reason,
  });
  if (!decision.allowed) {
    return NextResponse.json({ error: decision.reason }, { status: 403 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.savingsLedger.findUnique({
        where: { accountId_referenceCode: { accountId: account.id, referenceCode } },
      });
      const duplicate = checkDuplicateReference(existing, {
        transactionType: original.transactionType,
        amountVes: original.amountVes.toString(),
      });
      if (duplicate === 'same' && existing?.isReversal && existing.reversalOfId === original.id) {
        return { entry: existing, duplicate: true, haberes: null };
      }
      if (existing) {
        throw Object.assign(new Error('REFERENCE_CONFLICT'), { code: 'REFERENCE_CONFLICT' });
      }
      const entry = await tx.savingsLedger.create({
        data: {
          accountId: account.id,
          transactionType: original.transactionType,
          amountVes: original.amountVes.toString(),
          referenceCode,
          description: `Reverso de ${original.referenceCode ?? original.id}`,
          transactionDate: new Date(),
          createdById: session.user!.id,
          isReversal: true,
          reversalOfId: original.id,
          reversalReason: parse.data.reason,
        },
      });
      const haberes = await refreshAccountSummary(tx, account.id);
      await auditTx(tx, {
        userId: session.user!.id,
        action: 'APORTE_REVERSED',
        entityName: 'SavingsLedger',
        entityId: entry.id,
        newValues: {
          socioId: id,
          reversalOfId: original.id,
          referenceCode,
          reason: parse.data.reason,
          segregationOverride: decision.segregationOverride,
        },
      });
      return { entry, duplicate: false, haberes };
    });

    return NextResponse.json(
      {
        movimiento: serializeEntry(result.entry),
        duplicate: result.duplicate,
        haberes: result.haberes ? serializeHaberes(result.haberes) : undefined,
        message: result.duplicate ? 'Reverso ya registrado; no se duplicó' : 'Aporte revertido',
      },
      { status: result.duplicate ? 200 : 201 },
    );
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === 'REFERENCE_CONFLICT' || code === 'P2002') {
      return NextResponse.json(
        { error: 'Esa referencia ya existe o el aporte ya fue revertido' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo reversar el aporte' }, { status: 500 });
  }
}
