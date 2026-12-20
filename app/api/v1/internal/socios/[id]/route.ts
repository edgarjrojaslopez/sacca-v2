import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { findSocio, serializeSocio, getHaberes, serializeEntry, auditTx } from '@/lib/socios-service';
import { socioSchema } from '@/lib/socio-schema';
import { memberLoanSummary } from '@/lib/prestamos-service';
import { memberWithdrawalSummary } from '@/lib/retiros-service';

export const runtime = 'nodejs';

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasInternalAccess(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await params;
  const socio = await findSocio(id);
  if (!socio) return NextResponse.json({ error: 'Socio no encontrado' }, { status: 404 });
  const { haberes, entries } = await getHaberes(id);
  const prestamos = await memberLoanSummary(id);
  const retiros = await memberWithdrawalSummary(id);
  return NextResponse.json({
    socio: serializeSocio(socio),
    haberes,
    movimientos: entries.map(serializeEntry),
    prestamos,
    retiros,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteInternal(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await params;
  const existing = await findSocio(id);
  if (!existing) return NextResponse.json({ error: 'Socio no encontrado' }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }
  const parse = socioSchema.partial().safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  const data = parse.data;
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          ...(data.nationalId ? { nationalId: data.nationalId.toUpperCase() } : {}),
          ...(data.fullName ? { fullName: data.fullName } : {}),
          ...(data.email ? { email: data.email.toLowerCase() } : {}),
          ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
          ...(data.employeeCode !== undefined ? { employeeCode: data.employeeCode || null } : {}),
          ...(data.employer !== undefined ? { employer: data.employer || null } : {}),
          ...(data.jobTitle !== undefined ? { jobTitle: data.jobTitle || null } : {}),
          ...(data.hireDate !== undefined ? { hireDate: parseDate(data.hireDate) } : {}),
          ...(data.membershipDate !== undefined
            ? { membershipDate: parseDate(data.membershipDate) }
            : {}),
          ...(data.status ? { status: data.status } : {}),
          ...(data.bankAccount !== undefined ? { bankAccount: data.bankAccount || null } : {}),
          ...(data.monthlySalaryVes !== undefined
            ? { monthlySalaryVes: data.monthlySalaryVes }
            : {}),
          ...(data.beneficiaries !== undefined ? { beneficiaries: data.beneficiaries } : {}),
        },
      });
      await auditTx(tx, {
        userId: session.user!.id,
        action: data.status && data.status !== existing.status ? 'SOCIO_STATUS_CHANGED' : 'SOCIO_UPDATED',
        entityName: 'User',
        entityId: id,
        newValues: JSON.parse(JSON.stringify(data)) as never,
      });
      return user;
    });
    return NextResponse.json({ socio: serializeSocio(updated) });
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe un socio con esa cédula, correo o código de empleado' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo actualizar el socio' }, { status: 500 });
  }
}

// Un socio nunca se borra (menos con movimientos): se cambia su estado.
export async function DELETE() {
  return NextResponse.json(
    { error: 'Los socios no se borran; cambia su estado a retirado o suspendido' },
    { status: 405 },
  );
}
