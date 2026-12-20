import { NextResponse } from 'next/server';
import { requireWriter } from '@/lib/nomina-http';
import { reviewWithdrawal } from '@/lib/retiros-service';
import { withdrawalErrorResponse, reasonSchema } from '@/lib/retiros-http';
import { readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const { id } = await params;
  const parse = reasonSchema.safeParse(await readJson(request));
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  try {
    const detail = await reviewWithdrawal(id, 'REJECT', parse.data.reason ?? null, { id: session!.user!.id!, role: session!.user!.role });
    return NextResponse.json(detail);
  } catch (e) {
    return withdrawalErrorResponse(e, 'No se pudo rechazar el retiro');
  }
}
