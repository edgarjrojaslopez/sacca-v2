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
    return NextResponse.json({ memberId, transactions: [] });
  }

  const transactions = await prisma.savingsLedger.findMany({
    where: { accountId: account.id },
    orderBy: { transactionDate: 'desc' },
  });

  return NextResponse.json({
    memberId,
    transactions: transactions.map((entry) => ({
      id: entry.id,
      transactionType: entry.transactionType,
      amountVes: Number(entry.amountVes),
      transactionDate: entry.transactionDate.toISOString(),
      description: entry.description,
    })),
  });
}
