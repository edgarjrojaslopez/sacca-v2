import { NextResponse } from 'next/server';
import prisma from '../../../../../../../lib/prisma';
import { generateBalanceStatementPdf } from '../../../../../../../lib/pdf';
import { createAuditLog } from '../../../../../../../lib/audit';
import { auth } from '../../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../../lib/rbac';

export async function GET(
  request: Request,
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
    return NextResponse.json({ error: 'No se encontró la cuenta de ahorro' }, { status: 404 });
  }

  const pdf = await generateBalanceStatementPdf({
    memberId,
    memberContributionVes: Number(account.memberContributionVes),
    employerContributionVes: Number(account.employerContributionVes),
    voluntarySavingsVes: Number(account.voluntarySavingsVes),
    dividendsVes: Number(account.dividendsVes),
    blockedAmountVes: Number(account.blockedAmountVes),
  });

  const forwardedFor = request.headers.get('x-forwarded-for');
  const ipAddress =
    forwardedFor?.split(',')[0]?.trim() ?? new URL(request.url).hostname ?? 'unknown';

  await createAuditLog({
    userId: memberId,
    action: 'STATEMENT_PDF_GENERATED',
    entityName: 'SavingsAccount',
    entityId: account.id,
    newValues: {
      memberContributionVes: Number(account.memberContributionVes),
      employerContributionVes: Number(account.employerContributionVes),
      voluntarySavingsVes: Number(account.voluntarySavingsVes),
      dividendsVes: Number(account.dividendsVes),
      blockedAmountVes: Number(account.blockedAmountVes),
    },
    ipAddress,
  });

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="estado-cuenta-${memberId}.pdf"`,
    },
  });
}
