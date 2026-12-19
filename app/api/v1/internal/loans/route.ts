import { NextResponse } from 'next/server';
import prisma from '../../../../../lib/prisma';
import { auth } from '../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../lib/rbac';

interface InstallmentAggregate {
  total: number;
  paid: number;
  overdue: number;
  pending: number;
  paidAmountVes: number;
}

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const loans = await prisma.loan.findMany({ orderBy: { disbursedAt: 'desc' } });

  if (loans.length === 0) {
    return NextResponse.json({ loans: [] });
  }

  const loanIds = loans.map((loan) => loan.id);
  const memberIds = Array.from(new Set(loans.map((loan) => loan.memberId)));
  const typeIds = Array.from(new Set(loans.map((loan) => loan.loanTypeId)));

  const [members, loanTypes, installments] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: memberIds } },
      select: { id: true, fullName: true },
    }),
    prisma.loanType.findMany({
      where: { id: { in: typeIds } },
      select: { id: true, name: true },
    }),
    prisma.loanInstallment.findMany({ where: { loanId: { in: loanIds } } }),
  ]);

  const memberNameById = new Map(members.map((member) => [member.id, member.fullName]));
  const typeNameById = new Map(loanTypes.map((type) => [type.id, type.name]));

  const aggregateByLoan = new Map<string, InstallmentAggregate>();
  for (const installment of installments) {
    const aggregate =
      aggregateByLoan.get(installment.loanId) ??
      { total: 0, paid: 0, overdue: 0, pending: 0, paidAmountVes: 0 };
    aggregate.total += 1;
    if (installment.status === 'PAID') {
      aggregate.paid += 1;
    } else if (installment.status === 'OVERDUE') {
      aggregate.overdue += 1;
    } else {
      aggregate.pending += 1;
    }
    aggregate.paidAmountVes += Number(installment.paidAmountVes ?? 0);
    aggregateByLoan.set(installment.loanId, aggregate);
  }

  return NextResponse.json({
    loans: loans.map((loan) => {
      const aggregate = aggregateByLoan.get(loan.id) ?? {
        total: 0,
        paid: 0,
        overdue: 0,
        pending: 0,
        paidAmountVes: 0,
      };
      return {
        id: loan.id,
        memberId: loan.memberId,
        memberName: memberNameById.get(loan.memberId) ?? loan.memberId,
        loanTypeName: typeNameById.get(loan.loanTypeId) ?? loan.loanTypeId,
        principalVes: Number(loan.principalVes),
        principalUsd: Number(loan.principalUsd ?? 0),
        interestRate: Number(loan.interestRate),
        termCount: loan.termCount,
        frequency: loan.frequency,
        status: loan.status,
        disbursedAt: loan.disbursedAt ? loan.disbursedAt.toISOString() : null,
        installmentsTotal: aggregate.total,
        installmentsPaid: aggregate.paid,
        installmentsOverdue: aggregate.overdue,
        installmentsPending: aggregate.pending,
        paidAmountVes: Math.round(aggregate.paidAmountVes * 10000) / 10000,
      };
    }),
  });
}
