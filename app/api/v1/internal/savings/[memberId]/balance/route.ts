import { NextResponse } from 'next/server';
import prisma from '../../../../../../../lib/prisma';
import { auth } from '../../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../../lib/rbac';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { memberId } = await params;

  const account = await prisma.savingsAccount.findFirst({
    where: { memberId },
  });

  if (!account) {
    return NextResponse.json(
      {
        memberId,
        memberContributionVes: 0,
        employerContributionVes: 0,
        voluntarySavingsVes: 0,
        dividendsVes: 0,
        blockedAmountVes: 0,
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    memberId,
    memberContributionVes: Number(account.memberContributionVes),
    employerContributionVes: Number(account.employerContributionVes),
    voluntarySavingsVes: Number(account.voluntarySavingsVes),
    dividendsVes: Number(account.dividendsVes),
    blockedAmountVes: Number(account.blockedAmountVes),
  });
}
