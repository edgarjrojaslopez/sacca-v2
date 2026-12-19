import { NextResponse } from 'next/server';
import { requireReader, requireWriter } from '@/lib/nomina-http';
import { createLoanApplication, listLoans } from '@/lib/prestamos-service';
import { loanApplicationSchema, loanErrorResponse, readJson } from '@/lib/prestamos-http';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { error } = await requireReader();
  if (error) return error;
  const url = new URL(request.url);
  const loans = await listLoans({
    status: url.searchParams.get('status'),
    memberId: url.searchParams.get('memberId'),
  });
  return NextResponse.json({ loans });
}

export async function POST(request: Request) {
  const { error, session } = await requireWriter();
  if (error) return error;
  const parse = loanApplicationSchema.safeParse(await readJson(request));
  if (!parse.success) {
    return NextResponse.json(
      { error: 'Datos de entrada inválidos', details: parse.error.issues.map((i) => i.message) },
      { status: 422 },
    );
  }
  try {
    const detail = await createLoanApplication(parse.data, {
      id: session!.user!.id!,
      role: session!.user!.role,
    });
    return NextResponse.json(detail, { status: 201 });
  } catch (e) {
    return loanErrorResponse(e, 'No se pudo crear la solicitud');
  }
}
