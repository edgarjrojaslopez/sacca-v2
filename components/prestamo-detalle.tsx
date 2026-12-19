'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { LOAN_STATUS_LABELS_UI, moneyUi } from './prestamos-list';

interface Installment {
  id: string;
  installmentNumber: number;
  dueDate: string;
  principalDueVes: string | null;
  interestDueVes: string | null;
  totalDueVes: string | null;
  paidPrincipalVes: string;
  paidInterestVes: string;
  status: string;
  daysOverdue: number;
}
interface Payment {
  id: string;
  amountVes: string;
  principalVes: string;
  interestVes: string;
  referenceCode: string;
  paymentDate: string;
  source: string;
  isReversal: boolean;
  reversalReason: string | null;
  status: string;
  createdBy: { fullName: string } | null;
}
interface Detail {
  loan: {
    id: string;
    memberId: string;
    memberName: string | null;
    memberCedula: string | null;
    loanTypeName: string | null;
    principalVes: string;
    interestRate: string;
    termCount: number;
    frequency: string;
    status: string;
    purpose: string | null;
    paymentVes: string | null;
    outstandingPrincipalVes: string;
    outstandingTotalVes: string;
    outstandingInterestCalcVes: string;
    installmentsPaid: number;
    installmentsTotal: number;
    installmentsOverdue: number;
    maxDaysOverdue: number;
    disbursedAt: string | null;
    disbursementReference: string | null;
    rejectionReason: string | null;
    seniorityExceptionReason: string | null;
    requestedBy: { fullName: string } | null;
    approvedBy: { fullName: string } | null;
  };
  installments: Installment[];
  payments: Payment[];
  idempotent?: boolean;
}

const inputClass = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function PrestamoDetalle({ loanId }: { loanId: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [pago, setPago] = useState({
    amountVes: '',
    referenceCode: '',
    paymentDate: new Date().toISOString().slice(0, 10),
  });
  const [desembolso, setDesembolso] = useState({
    disbursementDate: new Date().toISOString().slice(0, 10),
    referenceCode: '',
  });

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/internal/loans/${loanId}`, { cache: 'no-store' });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? 'Error al cargar el préstamo');
    setData(json);
  }, [loanId]);

  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
  }, [load]);

  async function act(path: string, body: unknown, okMessage: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/v1/internal/loans/${loanId}/${path}`, {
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
      setMessage(json.idempotent ? `${okMessage} (ya estaba registrado; no se duplicó)` : okMessage);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return <p className="text-sm text-slate-500">{error || 'Cargando préstamo...'}</p>;
  }
  const { loan, installments, payments } = data;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Préstamo de {loan.memberName ?? 'socio'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {loan.memberCedula ?? ''} · {loan.loanTypeName ?? ''} · Bs. {moneyUi(loan.principalVes)}{' '}
            al {Number(loan.interestRate).toFixed(2)}% anual · {loan.termCount} cuotas{' '}
            {loan.frequency === 'MONTHLY' ? 'mensuales' : 'quincenales'}
            {loan.purpose ? ` · ${loan.purpose}` : ''}
          </p>
          <p className="mt-1 text-sm">
            Estado:{' '}
            <strong>{LOAN_STATUS_LABELS_UI[loan.status] ?? loan.status}</strong>
            {loan.requestedBy ? ` · Solicitado por ${loan.requestedBy.fullName}` : ''}
            {loan.approvedBy ? ` · Aprobado por ${loan.approvedBy.fullName}` : ''}
            {loan.disbursedAt ? ` · Desembolsado ${loan.disbursedAt.slice(0, 10)}` : ''}
          </p>
          {loan.rejectionReason && (
            <p className="mt-1 text-sm text-rose-700">Motivo: {loan.rejectionReason}</p>
          )}
          {loan.seniorityExceptionReason && (
            <p className="mt-1 text-sm text-amber-700">
              Excepción de antigüedad: {loan.seniorityExceptionReason}
            </p>
          )}
        </div>
        <Link
          href={`/internal/socios/${loan.memberId}`}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Ficha del socio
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

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          ['Cuota', loan.paymentVes ? `Bs. ${moneyUi(loan.paymentVes)}` : '—'],
          ['Saldo capital', `Bs. ${moneyUi(loan.outstandingPrincipalVes)}`],
          ['Interés pendiente', `Bs. ${moneyUi(loan.outstandingInterestCalcVes)}`],
          ['Saldo deudor total', `Bs. ${moneyUi(loan.outstandingTotalVes)}`],
          [
            'Cuotas',
            `${loan.installmentsPaid}/${loan.installmentsTotal}${
              loan.installmentsOverdue > 0
                ? ` · ${loan.installmentsOverdue} vencida(s), ${loan.maxDaysOverdue} días mora`
                : ''
            }`,
          ],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      {loan.status === 'PENDING' && (
        <section className="flex flex-wrap gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <button
            type="button"
            disabled={busy}
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
            onClick={() => {
              const reason = window.prompt(
                'Motivo (obligatorio solo si creaste tú la solicitud y eres super_admin):',
                '',
              );
              if (reason === null) return;
              act('aprobar', { reason: reason || null }, 'Solicitud aprobada.');
            }}
          >
            Aprobar
          </button>
          <button
            type="button"
            disabled={busy}
            className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
            onClick={() => {
              const reason = window.prompt('Motivo del rechazo (obligatorio):');
              if (!reason) return;
              act('rechazar', { reason }, 'Solicitud rechazada.');
            }}
          >
            Rechazar
          </button>
          <button
            type="button"
            disabled={busy}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            onClick={() => act('cancelar', {}, 'Solicitud cancelada.')}
          >
            Cancelar
          </button>
          <p className="w-full text-xs text-slate-500">
            Segregación: quien creó la solicitud no la aprueba ni la rechaza, salvo super_admin
            con motivo. Al aprobar se revalidan disponible y capacidad.
          </p>
        </section>
      )}

      {loan.status === 'APPROVED' && (
        <section className="grid gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="fecha-desembolso">Fecha de desembolso</label>
            <input
              id="fecha-desembolso"
              type="date"
              className={inputClass}
              value={desembolso.disbursementDate}
              onChange={(e) => setDesembolso({ ...desembolso, disbursementDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="ref-desembolso">Referencia (opcional)</label>
            <input
              id="ref-desembolso"
              className={inputClass}
              placeholder="DES-001"
              value={desembolso.referenceCode}
              onChange={(e) => setDesembolso({ ...desembolso, referenceCode: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              disabled={busy}
              className="w-full rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              onClick={() =>
                act(
                  'desembolsar',
                  {
                    disbursementDate: desembolso.disbursementDate,
                    referenceCode: desembolso.referenceCode.trim() || null,
                  },
                  'Préstamo desembolsado: tabla de cuotas generada y garantía bloqueada.',
                )
              }
            >
              Desembolsar
            </button>
          </div>
          <p className="text-xs text-slate-500 sm:col-span-3">
            Al desembolsar se genera la tabla de amortización francesa y se bloquea la garantía
            sobre los haberes del socio. Repetir el desembolso no duplica nada.
          </p>
        </section>
      )}

      {loan.status === 'ACTIVE' && (
        <form
          className="grid gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            act('pagos', pago, 'Pago registrado y aplicado a las cuotas en orden.');
            setPago({ ...pago, amountVes: '', referenceCode: '' });
          }}
        >
          <div>
            <label className={labelClass} htmlFor="pago-monto">Monto del pago (Bs.)</label>
            <input
              id="pago-monto"
              required
              inputMode="decimal"
              className={inputClass}
              placeholder={loan.paymentVes ?? '621.94'}
              value={pago.amountVes}
              onChange={(e) => setPago({ ...pago, amountVes: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="pago-ref">Referencia única</label>
            <input
              id="pago-ref"
              required
              className={inputClass}
              placeholder="PAGO-001"
              value={pago.referenceCode}
              onChange={(e) => setPago({ ...pago, referenceCode: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="pago-fecha">Fecha</label>
            <input
              id="pago-fecha"
              type="date"
              className={inputClass}
              value={pago.paymentDate}
              onChange={(e) => setPago({ ...pago, paymentDate: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Registrar pago
            </button>
          </div>
          <p className="text-xs text-slate-500 sm:col-span-4">
            Se aplica a la cuota más antigua primero (interés y luego capital). Repetir la misma
            referencia no duplica. También puedes abonar por nómina con la columna
            abono_prestamo del CSV.
          </p>
        </form>
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-slate-900">Tabla de cuotas</h2>
        {installments.length === 0 ? (
          <p className="text-sm text-slate-500">
            La tabla se genera al desembolsar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Vence</th>
                  <th className="px-3 py-2 text-right">Capital</th>
                  <th className="px-3 py-2 text-right">Interés</th>
                  <th className="px-3 py-2 text-right">Cuota</th>
                  <th className="px-3 py-2 text-right">Pagado</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {installments.map((inst) => (
                  <tr key={inst.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{inst.installmentNumber}</td>
                    <td className="px-3 py-2">{inst.dueDate.slice(0, 10)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(inst.principalDueVes)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(inst.interestDueVes)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(inst.totalDueVes)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(
                        (Number(inst.paidPrincipalVes) + Number(inst.paidInterestVes)).toFixed(2),
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {inst.status}
                      {inst.daysOverdue > 0 ? ` (${inst.daysOverdue} días mora)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-slate-900">Pagos y abonos</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-500">Sin pagos todavía.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Referencia</th>
                  <th className="px-3 py-2">Origen</th>
                  <th className="px-3 py-2 text-right">Monto</th>
                  <th className="px-3 py-2 text-right">Capital</th>
                  <th className="px-3 py-2 text-right">Interés</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{payment.paymentDate.slice(0, 10)}</td>
                    <td className="px-3 py-2">{payment.referenceCode}</td>
                    <td className="px-3 py-2">
                      {payment.source === 'PAYROLL' ? 'Nómina' : 'Manual'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(payment.amountVes)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(payment.principalVes)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {moneyUi(payment.interestVes)}
                    </td>
                    <td className="px-3 py-2">
                      {payment.status}
                      {payment.reversalReason ? (
                        <div className="text-xs text-slate-500">{payment.reversalReason}</div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {payment.status === 'REGISTRADO' && (
                        <button
                          type="button"
                          disabled={busy}
                          className="rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          onClick={() => {
                            const reason = window.prompt(
                              'Motivo del reverso del pago (obligatorio):',
                            );
                            if (!reason) return;
                            act(
                              `pagos/${payment.id}/reverso`,
                              { reason },
                              'Pago reversado; saldos restaurados.',
                            );
                          }}
                        >
                          Reversar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Los pagos no se editan ni se borran: un error se corrige con reverso enlazado y motivo.
          Quien registró el pago no lo reversa, salvo super_admin con motivo.
        </p>
      </section>
    </div>
  );
}
