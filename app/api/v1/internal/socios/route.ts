import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { canWriteInternal, hasInternalAccess } from '@/lib/rbac';
import { MEMBER_ROLE, serializeSocio, ensureAccount, auditTx } from '@/lib/socios-service';
import { computeHaberes, serializeHaberes } from '@/lib/socios';
import { socioSchema } from '@/lib/socio-schema';

export const runtime = 'nodejs';

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasInternalAccess(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') ?? '').trim();
  const status = searchParams.get('status') ?? '';

  const socios = await prisma.user.findMany({
    where: {
      internalRole: MEMBER_ROLE,
      ...(status ? { status: status as never } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { nationalId: { contains: q } },
              { email: { contains: q } },
              { employeeCode: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { fullName: 'asc' },
    include: {
      savingsAccount: {
        include: {
          ledger: { select: { transactionType: true, amountVes: true, isReversal: true, haberesBucket: true } },
        },
      },
    },
  });

  return NextResponse.json({
    socios: socios.map((s) => ({
      ...serializeSocio(s),
      haberes: serializeHaberes(computeHaberes(s.savingsAccount?.ledger ?? [])),
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteInternal(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }
  const parse = socioSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  const data = parse.data;
  try {
    const socio = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          nationalId: data.nationalId.toUpperCase(),
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone || null,
          employeeCode: data.employeeCode || null,
          employer: data.employer || null,
          jobTitle: data.jobTitle || null,
          hireDate: parseDate(data.hireDate),
          membershipDate: parseDate(data.membershipDate) ?? new Date(),
          status: data.status ?? 'ACTIVE',
          bankAccount: data.bankAccount || null,
          monthlySalaryVes: data.monthlySalaryVes ?? '0',
          beneficiaries: data.beneficiaries ?? [],
          internalRole: MEMBER_ROLE,
          passwordHash: null,
        },
      });
      await ensureAccount(tx, created.id);
      await auditTx(tx, {
        userId: session.user!.id,
        action: 'SOCIO_CREATED',
        entityName: 'User',
        entityId: created.id,
        newValues: { nationalId: created.nationalId, fullName: created.fullName, email: created.email },
      });
      return created;
    });
    return NextResponse.json({ socio: serializeSocio(socio) }, { status: 201 });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe un socio con esa cédula, correo o código de empleado' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo crear el socio' }, { status: 500 });
  }
}
