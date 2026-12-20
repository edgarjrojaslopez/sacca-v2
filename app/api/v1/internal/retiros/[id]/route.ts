import { NextResponse } from 'next/server';
import { requireReader } from '@/lib/nomina-http';
import { getWithdrawalDetail } from '@/lib/retiros-service';
import { withdrawalErrorResponse } from '@/lib/retiros-http';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireReader();
  if (error) return error;
  const { id } = await params;
  try {
    return NextResponse.json(await getWithdrawalDetail(id));
  } catch (e) {
    return withdrawalErrorResponse(e, 'No se pudo cargar el retiro');
  }
}
