import { NextResponse } from 'next/server';
import { auth } from './auth';
import { canWriteInternal, hasInternalAccess } from './rbac';
import { PayrollError, PayrollInput } from './nomina-service';

export async function requireWriter() {
  const session = await auth();
  if (!session?.user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!canWriteInternal(session.user.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

export async function requireReader() {
  const session = await auth();
  if (!session?.user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!hasInternalAccess(session.user.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

export async function readPayrollForm(request: Request): Promise<PayrollInput> {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw new PayrollError('Falta el archivo CSV', 422);
  if (file.size > 2_000_000) throw new PayrollError('El archivo supera 2 MB', 422);
  const content = await file.text();
  return {
    content,
    fileName: file.name,
    period: String(form.get('period') ?? ''),
    accreditationDate: String(form.get('accreditationDate') ?? ''),
    employerReference: String(form.get('employerReference') ?? '') || null,
    declaredTotal: String(form.get('declaredTotal') ?? '') || null,
  };
}

export function payrollErrorResponse(error: unknown, fallback: string) {
  if (error instanceof PayrollError) {
    return NextResponse.json(
      { error: error.message, details: error.details ?? undefined },
      { status: error.status },
    );
  }
  return NextResponse.json({ error: fallback }, { status: 500 });
}
