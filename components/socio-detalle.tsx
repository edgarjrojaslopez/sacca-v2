'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

interface Movimiento {
  id: string;
  transactionType: string;
  amountVes: string;
  referenceCode: string | null;
  description: string | null;
  transactionDate: string;
  isReversal: boolean;
  reversalReason: string | null;
  status: string;
  createdBy: { fullName: string } | null;
}

interface Detalle {
  socio: {
    id: string;
    nationalId: string | null;
    fullName: string;
    email: string;
    phone: string | null;
    employer: string | null;
    jobTitle: string | null;
    status: string;
    membershipDate: string | null;
    beneficiaries: Array<{ name: string; nationalId?: string; relationship?: string; percentage?: number }>;
  };
  haberes: Record<string, string>;
  movimientos: Movimiento[];
  prestamos?: {
    activeCount: number;
    outstandingPrincipalVes: string;
    outstandingTotalVes: string;
    loans: Array<{
      id: string;
      loanTypeName: string | null;
      principalVes: string;
      paymentVes: string | null;
      outstandingTotalVes: string;
      status: string;
      installmentsPaid: number;
      installmentsTotal: number;
      installmentsOverdue: number;
      maxDaysOverdue: number;
    }>;
  };
  retiros?: {
    availableVes: string;
    maxPartialVes: string;
    blockedVes: string;
    haberesTotalVes: string;
    withdrawals: Array<{
      id: string;
      type: string;
      status: string;
      amountVes: string;
      debtVes: string | null;
      paymentReference: string | null;
      requestedAt: string;
      paidAt: string | null;
    }>;
  };
}

const TYPE_LABEL: Record<string, string> = {
  MEMBER_CONTRIBUTION: 'Aporte del socio',
  EMPLOYER_CONTRIBUTION: 'Aporte patronal',
  VOLUNTARY_DEPOSIT: 'Aporte voluntario',
  DIVIDEND_CREDIT: 'Dividendos',
  PARTIAL_WITHDRAWAL: 'Retiro parcial',
  TOTAL_WITHDRAWAL: 'Retiro total',
  LOAN_GUARANTEE_LOCK: 'Garantía préstamo (bloqueo)',
  LOAN_GUARANTEE_RELEASE: 'Garantía préstamo (liberación)',
};

function money(value: string): string {
  return Number(value).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const inputClass = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function SocioDetalle({ socioId }: { socioId: string }) {
  const [data, setData] = useState<Detalle | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [aporte, setAporte] = useState({
    transactionType: 'MEMBER_CONTRIBUTION',
    amountVes: '',
    referenceCode: '',
    transactionDate: new Date().toISOString().slice(0, 10),
    description: '',
  });
  const now = new Date();
  const [from, setFrom] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10),
  );
  const [to, setTo] = useState(now.toISOString().slice(0, 10));

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/internal/socios/${socioId}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? 'Error al cargar el socio');
    setData(json);
  }, [socioId]);

  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
  }, [load]);

  async function registrarAporte(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    const res = await fetch(`/api/v1/internal/socios/${socioId}/aportes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aporte),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.details ? `${json.error}: ${json.details.join(', ')}` : json.error);
      return;
    }
    setMessage(json.message);
    setAporte((a) => ({ ...a, amountVes: '', referenceCode: '', description: '' }));
    await load();
  }

  async function reversar(mov: Movimiento) {
    const reason = window.prompt(
      `Motivo del reverso del aporte ${mov.referenceCode ?? ''} (obligatorio):`,
    );
    if (!reason) return;
    const referenceCode = window.prompt(
      'Referencia del reverso (única, ej. REV-001):',
      `REV-${mov.referenceCode ?? ''}`,
    );
    if (!referenceCode) return;
    setError('');
    setMessage('');
    const res = await fetch(
      `/api/v1/internal/socios/${socioId}/aportes/${mov.id}/reverso`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceCode, reason }),
      },
    );
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? 'No se pudo reversar');
      return;
    }
    setMessage(json.message);
    await load();
  }

  if (!data) {
    return <p className="text-sm text-slate-500">{error || 'Cargando ficha del socio...'}</p>;
  }
  const { socio, haberes, movimientos, prestamos, retiros } = data;

  const cards: Array<[string, string]> = [
    ['Aporte del socio', haberes.memberContributionVes],
    ['Aporte patronal', haberes.employerContributionVes],
    ['Aporte voluntario', haberes.voluntarySavingsVes],
    ['Haberes totales', haberes.totalVes],
    ['Bloqueado por préstamos', haberes.blockedAmountVes ?? '0'],
    ['Disponible (80%)', haberes.availableVes],
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{socio.fullName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {socio.nationalId ?? 'Sin cédula'} · {socio.email}
            {socio.phone ? ` · ${socio.phone}` : ''}
            {socio.employer ? ` · ${socio.employer}` : ''}
            {socio.jobTitle ? ` · ${socio.jobTitle}` : ''} · Estado: {socio.status}
          </p>
          {socio.beneficiaries.length > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              Beneficiarios:{' '}
              {socio.beneficiaries
                .map((b) => `${b.name}${b.relationship ? ` (${b.relationship})` : ''}${b.percentage ? ` ${b.percentage}%` : ''}`)
                .join(', ')}
            </p>
          )}
        </div>
        <Link
          href={`/internal/socios/${socio.id}/editar`}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Editar socio
        </Link>
      </header>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>
      )}
      {message && (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900">
              Bs. {money(value)}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Préstamos ({prestamos?.activeCount ?? 0} activo(s) · saldo deudor Bs.{' '}
            {money(prestamos?.outstandingTotalVes ?? '0')})
          </h2>
          <Link
            href="/internal/loans/nuevo"
            className="rounded-md bg-blue-900 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Nueva solicitud
          </Link>
        </div>
        {!prestamos || prestamos.loans.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Este socio no tiene préstamos.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2 text-right">Monto</th>
                  <th className="px-3 py-2 text-right">Cuota</th>
                  <th className="px-3 py-2 text-right">Saldo deudor</th>
                  <th className="px-3 py-2">Cuotas</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {prestamos.loans.map((loan) => (
                  <tr key={loan.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{loan.loanTypeName ?? '—'}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{money(loan.principalVes)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {loan.paymentVes ? money(loan.paymentVes) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {money(loan.outstandingTotalVes)}
                    </td>
                    <td className="px-3 py-2">
                      {loan.installmentsPaid}/{loan.installmentsTotal}
                      {loan.installmentsOverdue > 0
                        ? ` · ${loan.installmentsOverdue} vencida(s), ${loan.maxDaysOverdue} días mora`
                        : ''}
                    </td>
                    <td className="px-3 py-2">{loan.status}</td>
                    <td className="px-3 py-2 text-right">
                      <Link
                        href={`/internal/loans/${loan.id}`}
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

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Retiros (disponible Bs. {money(retiros?.availableVes ?? '0')} · máximo parcial Bs.{' '}
            {money(retiros?.maxPartialVes ?? '0')})
          </h2>
          <Link
            href="/internal/retiros/nuevo"
            className="rounded-md bg-blue-900 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Nueva solicitud
          </Link>
        </div>
        {!retiros || retiros.withdrawals.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Este socio no tiene retiros.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2 text-right">Monto / neto</th>
                  <th className="px-3 py-2 text-right">Deuda cruzada</th>
                  <th className="px-3 py-2">Solicitado</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {retiros.withdrawals.map((w) => (
                  <tr key={w.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{w.type === 'TOTAL' ? 'Total (liquidación)' : 'Parcial'}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{money(w.amountVes)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {w.debtVes ? money(w.debtVes) : '—'}
                    </td>
                    <td className="px-3 py-2">{w.requestedAt.slice(0, 10)}</td>
                    <td className="px-3 py-2">{w.status}</td>
                    <td className="px-3 py-2 text-right">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={registrarAporte}
          className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-bold text-slate-900">Registrar aporte</h2>
          <div>
            <label className={labelClass} htmlFor="tipo">Tipo</label>
            <select id="tipo" className={inputClass} value={aporte.transactionType}
              onChange={(e) => setAporte({ ...aporte, transactionType: e.target.value })}>
              <option value="MEMBER_CONTRIBUTION">Aporte del socio</option>
              <option value="EMPLOYER_CONTRIBUTION">Aporte patronal</option>
              <option value="VOLUNTARY_DEPOSIT">Aporte voluntario</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="monto">Monto (Bs.)</label>
            <input id="monto" required inputMode="decimal" className={inputClass}
              value={aporte.amountVes} placeholder="1000.00"
              onChange={(e) => setAporte({ ...aporte, amountVes: e.target.value })} />
          </div>
          <div>
            <label className={labelClass} htmlFor="referencia">Referencia única</label>
            <input id="referencia" required className={inputClass} value={aporte.referenceCode}
              placeholder="NOM-2026-12-001"
              onChange={(e) => setAporte({ ...aporte, referenceCode: e.target.value })} />
            <p className="mt-1 text-xs text-slate-500">
              Repetir la misma referencia no duplica el aporte.
            </p>
          </div>
          <div>
            <label className={labelClass} htmlFor="fecha">Fecha</label>
            <input id="fecha" type="date" className={inputClass} value={aporte.transactionDate}
              onChange={(e) => setAporte({ ...aporte, transactionDate: e.target.value })} />
          </div>
          <div>
            <label className={labelClass} htmlFor="descripcion">Descripción</label>
            <input id="descripcion" className={inputClass} value={aporte.description}
              onChange={(e) => setAporte({ ...aporte, description: e.target.value })} />
          </div>
          <button type="submit"
            className="w-full rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
            Registrar en el ledger
          </button>
        </form>

        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Movimientos (ledger inmutable)</h2>
            <div className="flex items-end gap-2">
              <div>
                <label className={labelClass} htmlFor="from">Desde</label>
                <input id="from" type="date" className={inputClass} value={from}
                  onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <label className={labelClass} htmlFor="to">Hasta</label>
                <input id="to" type="date" className={inputClass} value={to}
                  onChange={(e) => setTo(e.target.value)} />
              </div>
              <a
                href={`/api/v1/internal/socios/${socio.id}/estado-cuenta?from=${from}&to=${to}&format=csv`}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Estado de cuenta CSV
              </a>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Referencia</th>
                  <th className="px-3 py-2 text-right">Monto (Bs.)</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Registrado por</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {movimientos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                      Sin movimientos todavía.
                    </td>
                  </tr>
                ) : (
                  movimientos.map((m) => (
                    <tr key={m.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">{m.transactionDate.slice(0, 10)}</td>
                      <td className="px-3 py-2">
                        {TYPE_LABEL[m.transactionType] ?? m.transactionType}
                        {m.isReversal && m.reversalReason ? (
                          <div className="text-xs text-slate-500">{m.reversalReason}</div>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">{m.referenceCode ?? '—'}</td>
                      <td className={`px-3 py-2 text-right tabular-nums ${m.isReversal ? 'text-rose-700' : ''}`}>
                        {m.isReversal ? '−' : ''}{money(m.amountVes)}
                      </td>
                      <td className="px-3 py-2">{m.status}</td>
                      <td className="px-3 py-2">{m.createdBy?.fullName ?? '—'}</td>
                      <td className="px-3 py-2 text-right">
                        {!m.isReversal && m.status === 'REGISTRADO' && (
                          <button type="button" onClick={() => reversar(m)}
                            className="rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                            Reversar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Los movimientos no se editan ni se borran: un error se corrige con un reverso
            enlazado, con motivo. Quien registró el aporte no puede reversarlo, salvo
            super_admin con motivo (queda en auditoría).
          </p>
        </div>
      </div>
    </div>
  );
}
