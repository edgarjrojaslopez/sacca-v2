'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { moneyUi } from './prestamos-list';
import {
  WITHDRAWAL_TYPE_LABELS_UI,
  WithdrawalStatusBadge,
} from './retiros-list';

interface Detail {
  withdrawal: {
    id: string;
    memberId: string;
    memberName: string | null;
    memberCedula: string | null;
    memberStatus: string | null;
    type: string;
    status: string;
    amountVes: string;
    haberesTotalVes: string | null;
    debtVes: string | null;
    reason: string | null;
    requestedAt: string;
    rejectionReason: string | null;
    paymentReference: string | null;
    paymentMethod: string | null;
    bankReference: string | null;
    paidAt: string | null;
    bucketAllocations: Array<{ bucket: string; amountVes: string }>;
    loanCrossings: Array<{
      loanId: string;
      amountVes: string;
      principalVes: string;
      interestVes: string;
      futureInterestWaivedVes?: string;
    }>;
    reversalReason: string | null;
  };
  ledgerEntries: Array<{
    id: string;
    transactionType: string;
    amountVes: string;
    referenceCode: string | null;
    haberesBucket: string | null;
    isReversal: boolean;
    transactionDate: string;
  }>;
  idempotent?: boolean;
}

const BUCKET_LABELS_UI: Record<string, string> = {
  VOLUNTARY: 'Voluntario',
  MEMBER: 'Socio',
  EMPLOYER: 'Patronal',
  DIVIDENDS: 'Dividendos',
};
const inputClass = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function RetiroDetalle({ withdrawalId }: { withdrawalId: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [pago, setPago] = useState({
    referenceCode: '',
    paymentMethod: 'Transferencia',
    bankReference: '',
    paymentDate: new Date().toISOString().slice(0, 10),
  });

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/internal/retiros/${withdrawalId}`, { cache: 'no-store' });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? 'Error al cargar el retiro');
    setData(json);
  }, [withdrawalId]);

  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
  }, [load]);

  async function act(path: string, body: unknown, okMessage: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/v1/internal/retiros/${withdrawalId}/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        const details = json.details?.errors ?? json.details;
        throw new Error(
          Array.isArray(details) ? `${json.error}: ${details.join('; ')}` : json.error,
        );
      }
      setData(json);
      setMessage(
        json.idempotent ? `${okMessage} (ya estaba registrado; no se duplicó)` : okMessage,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return <p className="text-sm text-slate-500">{error || 'Cargando retiro...'}</p>;
  }
  const { withdrawal: w, ledgerEntries } = data;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Retiro {WITHDRAWAL_TYPE_LABELS_UI[w.type] ?? w.type} de {w.memberName ?? 'socio'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {w.memberCedula ?? ''} · Socio {w.memberStatus ?? ''} · Solicitado{' '}
            {w.requestedAt.slice(0, 10)}
            {w.reason ? ` · ${w.reason}` : ''}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm">
            Estado: <WithdrawalStatusBadge status={w.status} />
          </p>
        </div>
        <Link
          href={`/internal/socios/${w.memberId}`}
          className="text-sm font-semibold text-blue-900 hover:underline"
        >
          Ver ficha del socio
        </Link>
      </header>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {w.rejectionReason && (
        <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          Motivo de rechazo: {w.rejectionReason}
        </p>
      )}
      {w.reversalReason && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Motivo de reverso: {w.reversalReason}
        </p>
      )}

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            {w.type === 'TOTAL' ? 'Neto a pagar' : 'Monto'}
          </p>
          <p className="mt-1 text-xl font-bold text-blue-950">Bs. {moneyUi(w.amountVes)}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Haberes totales</p>
          <p className="mt-1 text-xl font-bold">Bs. {moneyUi(w.haberesTotalVes)}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Deuda cruzada</p>
          <p className="mt-1 text-xl font-bold">Bs. {moneyUi(w.debtVes)}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Pago</p>
          <p className="mt-1 text-sm">
            {w.paidAt
              ? `${w.paidAt.slice(0, 10)} · ${w.paymentMethod ?? ''} · Ref. ${w.paymentReference ?? ''}${w.bankReference ? ` · Banco ${w.bankReference}` : ''}`
              : 'Sin pagar'}
          </p>
        </div>
      </section>

      {w.bucketAllocations.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Descuento por cubeta
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {w.bucketAllocations.map((a) => (
              <li key={a.bucket} className="flex justify-between">
                <span>{BUCKET_LABELS_UI[a.bucket] ?? a.bucket}</span>
                <span>Bs. {moneyUi(a.amountVes)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {w.loanCrossings.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Préstamos cruzados
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {w.loanCrossings.map((c) => (
              <li key={c.loanId} className="flex flex-wrap justify-between gap-2">
                <Link href={`/internal/loans/${c.loanId}`} className="font-semibold text-blue-900 hover:underline">
                  Préstamo {c.loanId.slice(0, 8)}…
                </Link>
                <span>
                  Capital Bs. {moneyUi(c.principalVes)} + interés vencido Bs.{' '}
                  {moneyUi(c.interestVes)} = Bs. {moneyUi(c.amountVes)}
                  {c.futureInterestWaivedVes
                    ? ` (interés futuro condonado Bs. ${moneyUi(c.futureInterestWaivedVes)})`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(w.status === 'PENDING' || w.status === 'APPROVED' || w.status === 'PAID') && (
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Acciones</h2>
          <div>
            <label className={labelClass} htmlFor="motivo">
              Motivo (obligatorio para rechazar/reversar; super_admin lo usa para exceptuar segregación)
            </label>
            <input
              id="motivo"
              className={inputClass}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          {w.status === 'PENDING' && (
            <div className="flex flex-wrap gap-3">
              <button
                disabled={busy}
                onClick={() => act('aprobar', { reason: reason || null }, 'Retiro aprobado')}
                className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                Aprobar
              </button>
              <button
                disabled={busy}
                onClick={() => act('rechazar', { reason }, 'Retiro rechazado')}
                className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
              >
                Rechazar
              </button>
              <button
                disabled={busy}
                onClick={() => act('cancelar', { reason: reason || null }, 'Retiro cancelado')}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          )}
          {w.status === 'APPROVED' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <div>
                  <label className={labelClass} htmlFor="ref">Referencia única</label>
                  <input
                    id="ref"
                    className={inputClass}
                    placeholder="RET-2026-001"
                    value={pago.referenceCode}
                    onChange={(e) => setPago({ ...pago, referenceCode: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="metodo">Método</label>
                  <select
                    id="metodo"
                    className={inputClass}
                    value={pago.paymentMethod}
                    onChange={(e) => setPago({ ...pago, paymentMethod: e.target.value })}
                  >
                    <option>Transferencia</option>
                    <option>Pago móvil</option>
                    <option>Efectivo</option>
                    <option>Cheque</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="banco">Ref. bancaria</label>
                  <input
                    id="banco"
                    className={inputClass}
                    value={pago.bankReference}
                    onChange={(e) => setPago({ ...pago, bankReference: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="fecha">Fecha</label>
                  <input
                    id="fecha"
                    type="date"
                    className={inputClass}
                    value={pago.paymentDate}
                    onChange={(e) => setPago({ ...pago, paymentDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  disabled={busy}
                  onClick={() =>
                    act(
                      'pagar',
                      {
                        referenceCode: pago.referenceCode,
                        paymentMethod: pago.paymentMethod,
                        bankReference: pago.bankReference || null,
                        paymentDate: pago.paymentDate,
                      },
                      'Retiro pagado',
                    )
                  }
                  className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  Registrar pago
                </button>
                <button
                  disabled={busy}
                  onClick={() => act('cancelar', { reason: reason || null }, 'Retiro cancelado')}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
          {w.status === 'PAID' && (
            <button
              disabled={busy}
              onClick={() => act('reverso', { reason }, 'Retiro reversado')}
              className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
            >
              Reversar retiro
            </button>
          )}
        </section>
      )}

      {ledgerEntries.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Asientos en el ledger
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {ledgerEntries.map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {e.transactionDate.slice(0, 10)} · {e.transactionType}
                  {e.haberesBucket ? ` (${BUCKET_LABELS_UI[e.haberesBucket] ?? e.haberesBucket})` : ''}
                  {e.isReversal ? ' · REVERSO' : ''} · {e.referenceCode ?? ''}
                </span>
                <span>Bs. {moneyUi(e.amountVes)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
