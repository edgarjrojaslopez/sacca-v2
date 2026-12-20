'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { moneyUi } from './prestamos-list';

interface SocioOption {
  id: string;
  fullName: string;
  nationalId: string | null;
}
interface BucketAllocation {
  bucket: string;
  amountVes: string;
}
interface Simulation {
  buckets: {
    memberVes: string;
    employerVes: string;
    voluntaryVes: string;
    dividendsVes: string;
    blockedVes: string;
    haberesTotalVes: string;
  };
  partial: {
    eligible: boolean;
    errors: string[];
    availableVes: string;
    maxPartialVes: string;
    seniorityMonths: number | null;
    nextAllowedAt: string | null;
    bucketAllocations: BucketAllocation[];
  } | null;
  liquidation: {
    eligible: boolean;
    errors: string[];
    haberesTotalVes: string;
    debtVes: string;
    netVes: string;
    amountOwedByMemberVes: string;
    bucketAllocations: BucketAllocation[];
    loans: Array<{
      loanId: string;
      principalVes: string;
      overdueInterestVes: string;
      totalVes: string;
      futureInterestWaivedVes: string;
    }>;
  } | null;
}

const BUCKET_LABELS_UI: Record<string, string> = {
  VOLUNTARY: 'Voluntario',
  MEMBER: 'Socio',
  EMPLOYER: 'Patronal',
  DIVIDENDS: 'Dividendos',
};
const inputClass = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function RetiroNuevo() {
  const router = useRouter();
  const [socios, setSocios] = useState<SocioOption[]>([]);
  const [form, setForm] = useState({
    memberId: '',
    type: 'PARTIAL',
    amountVes: '',
    reason: '',
  });
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/v1/internal/socios?status=ACTIVE', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => setSocios(data.socios ?? []))
      .catch(() => setError('No se pudieron cargar los socios'));
  }, []);

  function payload() {
    return {
      memberId: form.memberId,
      type: form.type,
      amountVes: form.type === 'PARTIAL' ? form.amountVes.trim() || '0' : null,
      reason: form.reason.trim() || null,
    };
  }

  async function simulate() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/v1/internal/retiros/simular', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'No se pudo simular');
      setSimulation(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/v1/internal/retiros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok) {
        const details = data.details?.errors ?? data.details;
        throw new Error(
          Array.isArray(details) ? `${data.error}: ${details.join('; ')}` : data.error,
        );
      }
      router.push(`/internal/retiros/${data.withdrawal.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const result = simulation?.partial ?? simulation?.liquidation;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form
        onSubmit={submit}
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div>
          <label className={labelClass} htmlFor="socio">Socio activo</label>
          <select
            id="socio"
            required
            className={inputClass}
            value={form.memberId}
            onChange={(e) => setForm({ ...form, memberId: e.target.value })}
          >
            <option value="">Selecciona el socio</option>
            {socios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.nationalId ?? 'sin cédula'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="tipo">Tipo de retiro</label>
          <select
            id="tipo"
            className={inputClass}
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="PARTIAL">Parcial (sobre el disponible)</option>
            <option value="TOTAL">Total / liquidación (cruza deuda, socio retirado)</option>
          </select>
        </div>
        {form.type === 'PARTIAL' && (
          <div>
            <label className={labelClass} htmlFor="monto">Monto (Bs.)</label>
            <input
              id="monto"
              required
              inputMode="decimal"
              placeholder="5000.00"
              className={inputClass}
              value={form.amountVes}
              onChange={(e) => setForm({ ...form, amountVes: e.target.value })}
            />
          </div>
        )}
        <div>
          <label className={labelClass} htmlFor="motivo">Motivo / observación</label>
          <input
            id="motivo"
            className={inputClass}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
        </div>
        {error && (
          <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            disabled={busy || !form.memberId}
            onClick={simulate}
            className="rounded-md border border-blue-900 px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-50 disabled:opacity-50"
          >
            Simular
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            Crear solicitud
          </button>
        </div>
      </form>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Simulación</h2>
        {!simulation ? (
          <p className="text-sm text-slate-500">
            Selecciona el socio y pulsa Simular para ver disponible, cubetas y reglas en vivo.
          </p>
        ) : (
          <div className="space-y-3 text-sm">
            <dl className="grid grid-cols-2 gap-2">
              <div><dt className="text-slate-500">Voluntario</dt><dd className="font-medium">Bs. {moneyUi(simulation.buckets.voluntaryVes)}</dd></div>
              <div><dt className="text-slate-500">Socio</dt><dd className="font-medium">Bs. {moneyUi(simulation.buckets.memberVes)}</dd></div>
              <div><dt className="text-slate-500">Patronal</dt><dd className="font-medium">Bs. {moneyUi(simulation.buckets.employerVes)}</dd></div>
              <div><dt className="text-slate-500">Bloqueado</dt><dd className="font-medium">Bs. {moneyUi(simulation.buckets.blockedVes)}</dd></div>
              <div><dt className="text-slate-500">Haberes totales</dt><dd className="font-medium">Bs. {moneyUi(simulation.buckets.haberesTotalVes)}</dd></div>
              {simulation.partial && (
                <>
                  <div><dt className="text-slate-500">Disponible</dt><dd className="font-medium">Bs. {moneyUi(simulation.partial.availableVes)}</dd></div>
                  <div><dt className="text-slate-500">Máximo retirable</dt><dd className="font-bold text-blue-950">Bs. {moneyUi(simulation.partial.maxPartialVes)}</dd></div>
                  <div><dt className="text-slate-500">Antigüedad</dt><dd className="font-medium">{simulation.partial.seniorityMonths ?? '—'} meses</dd></div>
                </>
              )}
              {simulation.liquidation && (
                <>
                  <div><dt className="text-slate-500">Deuda a cruzar</dt><dd className="font-medium">Bs. {moneyUi(simulation.liquidation.debtVes)}</dd></div>
                  <div><dt className="text-slate-500">Neto a pagar</dt><dd className="font-bold text-blue-950">Bs. {moneyUi(simulation.liquidation.netVes)}</dd></div>
                </>
              )}
            </dl>
            {result && result.bucketAllocations.length > 0 && (
              <div>
                <p className="font-semibold text-slate-700">Descuento por cubeta</p>
                <ul className="mt-1 space-y-1">
                  {result.bucketAllocations.map((a) => (
                    <li key={a.bucket} className="flex justify-between">
                      <span>{BUCKET_LABELS_UI[a.bucket] ?? a.bucket}</span>
                      <span>Bs. {moneyUi(a.amountVes)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result && result.errors.length > 0 ? (
              <ul className="space-y-1 rounded-md border border-rose-200 bg-rose-50 p-3 text-rose-800">
                {result.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
                Cumple las reglas; puedes crear la solicitud.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
