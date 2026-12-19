'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchLoans } from '../lib/api-client';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-blue-100 text-blue-800',
  ACTIVE: 'bg-blue-100 text-blue-800',
  PAID: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  DEFAULTED: 'bg-red-100 text-red-800',
};

export function LoansDisplay() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['loans'],
    queryFn: fetchLoans,
  });

  if (isLoading) {
    return <p className="text-slate-600">Cargando préstamos...</p>;
  }

  if (isError || !data) {
    return <p className="text-slate-600">No se pudo cargar la cartera de préstamos.</p>;
  }

  if (data.loans.length === 0) {
    return <p className="text-slate-600">No hay préstamos registrados.</p>;
  }

  return (
    <section>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Socio</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Monto (VES)</th>
              <th className="px-4 py-3">Cuotas</th>
              <th className="px-4 py-3">Pagado (VES)</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Desembolso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.loans.map((loan) => (
              <tr key={loan.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{loan.memberName}</td>
                <td className="px-4 py-3 text-slate-600">{loan.loanTypeName}</td>
                <td className="px-4 py-3 text-slate-600">
                  {loan.principalVes.toLocaleString('es-VE')}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {loan.installmentsPaid}/{loan.installmentsTotal}
                  {loan.installmentsOverdue > 0 ? ` · ${loan.installmentsOverdue} vencida(s)` : ''}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {loan.paidAmountVes.toLocaleString('es-VE')}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      STATUS_STYLES[loan.status] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {loan.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {loan.disbursedAt ? loan.disbursedAt.slice(0, 10) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
