'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

interface LoanSummary {
  id: string;
  memberName: string | null;
  memberCedula: string | null;
  loanTypeName: string | null;
  principalVes: string;
  termCount: number;
  frequency: string;
  status: string;
  paymentVes: string | null;
  outstandingTotalVes: string;
  installmentsTotal: number;
  installmentsPaid: number;
  installmentsOverdue: number;
  maxDaysOverdue: number;
}

export const LOAN_STATUS_LABELS_UI: Record<string, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  ACTIVE: 'Activo',
  PAID: 'Pagado',
  DEFAULTED: 'En mora',
  CANCELLED: 'Cancelado',
};
const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-sky-100 text-sky-800',
  ACTIVE: 'bg-blue-100 text-blue-800',
  PAID: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  DEFAULTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-slate-100 text-slate-600',
};

export function moneyUi(value: string | null): string {
  if (value === null) return '—';
  return Number(value).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function PrestamosList() {
  const [loans, setLoans] = useState<LoanSummary[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await fetch(`/api/v1/internal/loans${query}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'No se pudo cargar la cartera');
    setLoans(data.loans);
    setLoading(false);
  }, [status]);

  useEffect(() => {
    load().catch((e) => {
      setError((e as Error).message);
      setLoading(false);
    });
  }, [load]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="text-sm">
          Estado
          <select
            className="ml-2 rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Todos</option>
            {Object.entries(LOAN_STATUS_LABELS_UI).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Link
          href="/internal/loans/nuevo"
          className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Nueva solicitud
        </Link>
      </div>
      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-slate-600">Cargando préstamos...</p>
      ) : loans.length === 0 ? (
        <p className="text-slate-600">No hay préstamos con ese filtro.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Socio</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3 text-right">Monto (Bs.)</th>
                <th className="px-4 py-3 text-right">Cuota</th>
                <th className="px-4 py-3 text-right">Saldo deudor</th>
                <th className="px-4 py-3">Cuotas</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loans.map((loan) => (
                <tr key={loan.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {loan.memberName ?? '—'}
                    <div className="text-xs text-slate-500">{loan.memberCedula ?? ''}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{loan.loanTypeName ?? '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{moneyUi(loan.principalVes)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {moneyUi(loan.paymentVes)}
                    <div className="text-xs text-slate-500">
                      {loan.frequency === 'MONTHLY' ? 'mensual' : 'quincenal'} · {loan.termCount}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {moneyUi(loan.outstandingTotalVes)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {loan.installmentsPaid}/{loan.installmentsTotal}
                    {loan.installmentsOverdue > 0 && (
                      <span className="text-rose-700">
                        {' '}
                        · {loan.installmentsOverdue} vencida(s), {loan.maxDaysOverdue} días mora
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        STATUS_STYLES[loan.status] ?? 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {LOAN_STATUS_LABELS_UI[loan.status] ?? loan.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/internal/loans/${loan.id}`}
                      className="text-sm font-semibold text-blue-900 hover:underline"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
