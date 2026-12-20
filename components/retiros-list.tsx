'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { moneyUi } from './prestamos-list';

export interface WithdrawalSummary {
  id: string;
  memberId: string;
  memberName: string | null;
  memberCedula: string | null;
  type: string;
  status: string;
  amountVes: string;
  haberesTotalVes: string | null;
  debtVes: string | null;
  paymentReference: string | null;
  requestedAt: string;
  paidAt: string | null;
}

export const WITHDRAWAL_STATUS_LABELS_UI: Record<string, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  CANCELLED: 'Cancelado',
  PAID: 'Pagado',
  REVERSED: 'Reversado',
};
export const WITHDRAWAL_TYPE_LABELS_UI: Record<string, string> = {
  PARTIAL: 'Parcial',
  TOTAL: 'Total (liquidación)',
};
const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-sky-100 text-sky-800',
  PAID: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  REVERSED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-slate-100 text-slate-600',
};

export function WithdrawalStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600'}`}
    >
      {WITHDRAWAL_STATUS_LABELS_UI[status] ?? status}
    </span>
  );
}

export function RetirosList() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalSummary[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await fetch(`/api/v1/internal/retiros${query}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'No se pudieron cargar los retiros');
    setWithdrawals(data.withdrawals);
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
            {Object.entries(WITHDRAWAL_STATUS_LABELS_UI).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Link
          href="/internal/retiros/nuevo"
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
        <p className="text-slate-600">Cargando retiros...</p>
      ) : withdrawals.length === 0 ? (
        <p className="text-slate-600">No hay retiros con ese filtro.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Socio</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3 text-right">Monto / neto (Bs.)</th>
                <th className="px-4 py-3 text-right">Haberes</th>
                <th className="px-4 py-3 text-right">Deuda cruzada</th>
                <th className="px-4 py-3">Solicitado</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {withdrawals.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{w.memberName ?? '—'}</div>
                    <div className="text-xs text-slate-500">{w.memberCedula ?? ''}</div>
                  </td>
                  <td className="px-4 py-3">{WITHDRAWAL_TYPE_LABELS_UI[w.type] ?? w.type}</td>
                  <td className="px-4 py-3 text-right font-medium">{moneyUi(w.amountVes)}</td>
                  <td className="px-4 py-3 text-right">{moneyUi(w.haberesTotalVes)}</td>
                  <td className="px-4 py-3 text-right">{moneyUi(w.debtVes)}</td>
                  <td className="px-4 py-3">{w.requestedAt.slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    <WithdrawalStatusBadge status={w.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/internal/retiros/${w.id}`}
                      className="font-semibold text-blue-900 hover:underline"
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
