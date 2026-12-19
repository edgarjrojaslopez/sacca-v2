import { NextResponse } from 'next/server';
import { auth } from '../../../../../../../lib/auth';
import { hasInternalAccess } from '../../../../../../../lib/rbac';
import { getHaberes } from '../../../../../../../lib/socios-service';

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

  // Fase 1: saldo derivado del ledger inmutable, no del resumen guardado.
  const { account, haberes } = await getHaberes(memberId);
  if (!account) {
    return NextResponse.json({ memberId, ...haberes }, { status: 404 });
  }
  return NextResponse.json({ memberId, ...haberes });
}
