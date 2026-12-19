import { NextResponse } from 'next/server';
import { auth } from '../../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../../lib/rbac';
import { getHaberes, serializeEntry } from '../../../../../../../lib/socios-service';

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

  const { entries } = await getHaberes(memberId);
  return NextResponse.json({ memberId, transactions: entries.map(serializeEntry) });
}
