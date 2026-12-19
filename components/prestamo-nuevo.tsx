'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { moneyUi } from './prestamos-list';

interface SocioOption {
  id: string;
  fullName: string;
  nationalId: string | null;
  status: string;
}
interface TipoOption {
  id: string;
  name: string;
  maxInstallments: number;
  annualInterestRate: string;
  maxHaberesPercentage: string;
}
interface Simulation {
  eligible: boolean;
  errors: string[];
  warnings: string[];
  paymentVes: string;
  monthlyPaymentVes: string;
  availableVes: string;
  percentage: string;
  capacityLimitVes: string;
  mandatoryContributionVes: string;
  totalDiscountVes: string;
  haberesBaseVes: string;
  blockedVes: string;
  currentMonthlyPaymentsVes: string;
  seniorityMonths: number | null;
}

const inputClass = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function PrestamoNuevo() {
  const router = useRouter();
  const [socios, setSocios] = useState<SocioOption[]>([]);
  const [tipos, setTipos] = useState<TipoOption[]>([]);
  const [form, setForm] = useState({
    memberId: '',
    loanTypeId: '',
    amountVes: '',
    termCount: '12',
    frequency: 'MONTHLY',
    purpose: '',
    seniorityExceptionReason: '',
  });
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/internal/socios?status=ACTIVE', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/v1/internal/loans/tipos', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([sociosData, tiposData]) => {
        setSocios(sociosData.socios ?? []);
        setTipos(tiposData.tipos ?? []);
      })
      .catch(() => setError('No se pudieron cargar socios y tipos de préstamo'));
  }, []);

  function payload() {
    return {
      memberId: form.memberId,
      loanTypeId: form.loanTypeId,
      amountVes: form.amountVes.trim(),
      termCount: Number(form.termCount),
      frequency: form.frequency,
      purpose: form.purpose.trim() || null,
      seniorityExceptionReason: form.seniorityExceptionReason.trim() || null,
    };
  }

  async function simulate() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/v1/internal/loans/simular', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.details ? `${data.error}: ${data.details.join(', ')}` : data.error,
        );
      }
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
      const res = await fetch('/api/v1/internal/loans', {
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
      router.push(`/internal/loans/${data.loan.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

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
          <label className={labelClass} htmlFor="tipo">Tipo de préstamo</label>
          <select
            id="tipo"
            required
            className={inputClass}
            value={form.loanTypeId}
            onChange={(e) => setForm({ ...form, loanTypeId: e.target.value })}
          >
            <option value="">Selecciona el tipo</option>
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} — {Number(t.annualInterestRate).toFixed(2)}% anual, hasta{' '}
                {t.maxInstallments} cuotas, {Number(t.maxHaberesPercentage).toFixed(0)}% haberes
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelClass} htmlFor="monto">Monto (Bs.)</label>
            <input
              id="monto"
              required
              inputMode="decimal"
              className={inputClass}
              placeholder="7000.00"
              value={form.amountVes}
              onChange={(e) => setForm({ ...form, amountVes: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="plazo">Cuotas</label>
            <input
              id="plazo"
              required
              type="number"
              min={1}
              className={inputClass}
              value={form.termCount}
              onChange={(e) => setForm({ ...form, termCount: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="frecuencia">Frecuencia</label>
            <select
              id="frecuencia"
              className={inputClass}
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="MONTHLY">Mensual</option>
              <option value="BIWEEKLY">Quincenal</option>
            </select>
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="destino">Destino (opcional)</label>
          <input
            id="destino"
            className={inputClass}
            value={form.purpose}
            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="excepcion">
            Excepción de antigüedad (solo super_admin, con motivo)
          </label>
          <input
            id="excepcion"
            className={inputClass}
            placeholder="Déjalo vacío si cumple la antigüedad mínima"
            value={form.seniorityExceptionReason}
            onChange={(e) => setForm({ ...form, seniorityExceptionReason: e.target.value })}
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
            disabled={busy}
            onClick={simulate}
            className="rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-600 disabled:opacity-50"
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
        <p className="text-xs text-slate-500">
          La solicitud nace pendiente. Quien la crea no la aprueba (salvo super_admin con
          motivo, queda en auditoría). El auditor es solo lectura.
        </p>
      </form>

      <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Simulación</h2>
        {!simulation ? (
          <p className="text-sm text-slate-500">
            Completa el formulario y pulsa Simular para ver cuota, disponible y capacidad de
            descuento sin crear nada.
          </p>
        ) : (
          <>
            <div
              className={`rounded-md border p-3 text-sm ${
                simulation.eligible
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {simulation.eligible
                ? 'Cumple las reglas: puede crearse la solicitud.'
                : 'No cumple las reglas todavía.'}
              {simulation.errors.map((e) => (
                <div key={e}>• {e}</div>
              ))}
              {simulation.warnings.map((w) => (
                <div key={w}>• {w}</div>
              ))}
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Cuota estimada', `Bs. ${moneyUi(simulation.paymentVes)}`],
                ['Cuota mensual equivalente', `Bs. ${moneyUi(simulation.monthlyPaymentVes)}`],
                ['Haberes base', `Bs. ${moneyUi(simulation.haberesBaseVes)}`],
                ['Bloqueado por préstamos', `Bs. ${moneyUi(simulation.blockedVes)}`],
                [
                  `Disponible (${Number(simulation.percentage).toFixed(0)}%)`,
                  `Bs. ${moneyUi(simulation.availableVes)}`,
                ],
                ['Antigüedad', `${simulation.seniorityMonths ?? '—'} meses`],
                ['Cuotas vigentes / mes', `Bs. ${moneyUi(simulation.currentMonthlyPaymentsVes)}`],
                ['Aporte obligatorio / mes', `Bs. ${moneyUi(simulation.mandatoryContributionVes)}`],
                ['Descuento total / mes', `Bs. ${moneyUi(simulation.totalDiscountVes)}`],
                ['Límite capacidad', `Bs. ${moneyUi(simulation.capacityLimitVes)}`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md bg-slate-50 p-3">
                  <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
                  <dd className="font-bold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </section>
    </div>
  );
}
