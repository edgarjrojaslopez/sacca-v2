'use client';

import { useCallback, useEffect, useState } from 'react';

interface PreviewRow {
  line: number;
  cedula: string;
  socioName: string | null;
  employeeCode: string | null;
  member: string | null;
  employer: string | null;
  voluntary: string | null;
  loanPayment: string | null;
  errors: string[];
}
interface Preview {
  period: string;
  canConfirm: boolean;
  duplicateBatch: { id: string; status: string } | null;
  errors: string[];
  totals: { member: string; employer: string; voluntary: string; loanPayment?: string; grand: string };
  declaredTotal: string | null;
  declaredDifference: string | null;
  rows: PreviewRow[];
}
interface Batch {
  id: string;
  period: string;
  accreditationDate: string;
  employerReference: string | null;
  totals: { member: string; employer: string; voluntary: string; loanPayment?: string; grand: string };
  rowCount: number;
  movementCount: number;
  status: string;
  confirmedBy: { fullName: string } | null;
  reversalReason: string | null;
}
interface Entry {
  id: string;
  socioName: string;
  cedula: string | null;
  transactionType: string;
  amountVes: string;
  referenceCode: string | null;
  status: string;
  isReversal: boolean;
}

function money(value: string | null): string {
  if (value === null) return '—';
  return Number(value).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function NominaView() {
  const [file, setFile] = useState<File | null>(null);
  const [period, setPeriod] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [employerReference, setEmployerReference] = useState('');
  const [declaredTotal, setDeclaredTotal] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [detail, setDetail] = useState<{ batch: Batch; entries: Entry[] } | null>(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadBatches = useCallback(async () => {
    const res = await fetch('/api/v1/internal/nomina', { cache: 'no-store' });
    const data = await res.json();
    if (res.ok) setBatches(data.batches);
  }, []);

  useEffect(() => { loadBatches().catch(() => undefined); }, [loadBatches]);

  function formData(): FormData | null {
    if (!file) { setError('Selecciona el archivo CSV'); return null; }
    if (!period.trim()) { setError('Indica el período (ej. 2026-12-Q1)'); return null; }
    const form = new FormData();
    form.set('file', file);
    form.set('period', period.trim());
    form.set('accreditationDate', date);
    form.set('employerReference', employerReference.trim());
    form.set('declaredTotal', declaredTotal.trim());
    return form;
  }

  async function runPreview() {
    const form = formData();
    if (!form) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await fetch('/api/v1/internal/nomina/preview', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error en la vista previa');
      setPreview(data);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function confirm() {
    const form = formData();
    if (!form) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await fetch('/api/v1/internal/nomina/confirmar', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al confirmar');
      setMessage(`Lote ${data.batch.period} confirmado: ${data.batch.movementCount} movimientos, total Bs. ${money(data.batch.totals.grand)}`);
      setPreview(null);
      await loadBatches();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function openDetail(id: string) {
    setError('');
    const res = await fetch(`/api/v1/internal/nomina/${id}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? 'Error al cargar el lote'); return; }
    setDetail(data);
    setReason('');
  }

  async function reverse() {
    if (!detail) return;
    if (reason.trim().length < 5) { setError('El motivo del reverso es obligatorio'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await fetch(`/api/v1/internal/nomina/${detail.batch.id}/reverso`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error al reversar');
      setMessage(`Lote ${data.batch.period} reversado. Los saldos volvieron a como estaban.`);
      await loadBatches();
      await openDetail(detail.batch.id);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const inputClass = 'rounded-md border border-slate-300 px-3 py-2 text-sm w-full';

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <h2 className="font-semibold text-slate-800">Cargar nómina de aportes (CSV)</h2>
        <p className="text-sm text-slate-500">
          Columnas: cedula, aporte_socio, aporte_patronal, aporte_voluntario (opcional), abono_prestamo (opcional, abona al préstamo activo más antiguo).
          Acepta separador coma o punto y coma, y decimales con punto o coma.
          Primero se valida sin escribir; la confirmación acredita el lote completo.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm">Archivo CSV
            <input type="file" accept=".csv,text/csv" className={inputClass}
              onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPreview(null); }} />
          </label>
          <label className="text-sm">Período
            <input className={inputClass} placeholder="2026-12-Q1" value={period}
              onChange={(e) => setPeriod(e.target.value)} />
          </label>
          <label className="text-sm">Fecha de acreditación
            <input type="date" className={inputClass} value={date}
              onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="text-sm">Referencia del patrono
            <input className={inputClass} placeholder="Ej. NOMINA-DIC-Q1" value={employerReference}
              onChange={(e) => setEmployerReference(e.target.value)} />
          </label>
          <label className="text-sm">Total declarado por el patrono (opcional)
            <input className={inputClass} placeholder="Ej. 6500.00" value={declaredTotal}
              onChange={(e) => setDeclaredTotal(e.target.value)} />
          </label>
        </div>
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={runPreview}
            className="rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-600 disabled:opacity-50">
            Vista previa
          </button>
          <button type="button" disabled={busy || !preview?.canConfirm} onClick={confirm}
            className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
            Confirmar lote
          </button>
        </div>
        {message && <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        {error && <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

        {preview && (
          <div className="space-y-3">
            {preview.duplicateBatch && (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Este archivo ya fue {preview.duplicateBatch.status === 'REVERSED' ? 'cargado y reversado' : 'confirmado'} para el período. No se duplicará ningún aporte.
              </p>
            )}
            {preview.errors.map((e) => (
              <p key={e} className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{e}</p>
            ))}
            <div className="grid gap-3 sm:grid-cols-5 text-sm">
              <div className="rounded-md bg-slate-50 p-3">Aporte socio<br /><strong>Bs. {money(preview.totals.member)}</strong></div>
              <div className="rounded-md bg-slate-50 p-3">Aporte patronal<br /><strong>Bs. {money(preview.totals.employer)}</strong></div>
              <div className="rounded-md bg-slate-50 p-3">Voluntario<br /><strong>Bs. {money(preview.totals.voluntary)}</strong></div>
              <div className="rounded-md bg-slate-50 p-3">Abono préstamo<br /><strong>Bs. {money(preview.totals.loanPayment ?? '0')}</strong></div>
              <div className="rounded-md bg-slate-50 p-3">Total del lote<br /><strong>Bs. {money(preview.totals.grand)}</strong></div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Línea</th><th className="px-3 py-2">Cédula</th>
                    <th className="px-3 py-2">Socio</th>
                    <th className="px-3 py-2 text-right">Socio</th>
                    <th className="px-3 py-2 text-right">Patronal</th>
                    <th className="px-3 py-2 text-right">Voluntario</th>
                    <th className="px-3 py-2 text-right">Abono préstamo</th>
                    <th className="px-3 py-2">Errores</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((r) => (
                    <tr key={r.line} className={r.errors.length ? 'bg-rose-50' : ''}>
                      <td className="px-3 py-2">{r.line}</td>
                      <td className="px-3 py-2">{r.cedula}</td>
                      <td className="px-3 py-2">{r.socioName ?? '—'}{r.employeeCode ? ` (${r.employeeCode})` : ''}</td>
                      <td className="px-3 py-2 text-right">{money(r.member)}</td>
                      <td className="px-3 py-2 text-right">{money(r.employer)}</td>
                      <td className="px-3 py-2 text-right">{money(r.voluntary)}</td>
                      <td className="px-3 py-2 text-right">{money(r.loanPayment)}</td>
                      <td className="px-3 py-2 text-rose-700">{r.errors.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-slate-600">
              {preview.canConfirm
                ? 'La vista previa no escribió nada. Si los totales cuadran, confirma el lote.'
                : 'Corrige los errores para poder confirmar. Nada fue acreditado.'}
            </p>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-semibold text-slate-800">Lotes de nómina</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">Período</th><th className="px-3 py-2">Fecha</th>
                <th className="px-3 py-2">Referencia</th>
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-3 py-2">Movimientos</th><th className="px-3 py-2">Estado</th>
                <th className="px-3 py-2">Confirmó</th><th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2">{b.period}</td>
                  <td className="px-3 py-2">{b.accreditationDate.slice(0, 10)}</td>
                  <td className="px-3 py-2">{b.employerReference ?? '—'}</td>
                  <td className="px-3 py-2 text-right">Bs. {money(b.totals.grand)}</td>
                  <td className="px-3 py-2">{b.movementCount}</td>
                  <td className="px-3 py-2">{b.status === 'REVERSED' ? 'Reversado' : 'Confirmado'}</td>
                  <td className="px-3 py-2">{b.confirmedBy?.fullName ?? '—'}</td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => openDetail(b.id)}
                      className="text-blue-900 underline">Ver detalle</button>
                  </td>
                </tr>
              ))}
              {batches.length === 0 && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-500">Todavía no hay lotes confirmados.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {detail && (
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="font-semibold text-slate-800">
              Lote {detail.batch.period} — {detail.batch.status === 'REVERSED' ? 'Reversado' : 'Confirmado'}
              {' '}· Total Bs. {money(detail.batch.totals.grand)}
            </h3>
            {detail.batch.reversalReason && (
              <p className="text-sm text-slate-600">Motivo del reverso: {detail.batch.reversalReason}</p>
            )}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Socio</th><th className="px-3 py-2">Tipo</th>
                    <th className="px-3 py-2 text-right">Monto</th>
                    <th className="px-3 py-2">Referencia</th><th className="px-3 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.entries.map((e) => (
                    <tr key={e.id} className={e.isReversal ? 'text-slate-500' : ''}>
                      <td className="px-3 py-2">{e.socioName} ({e.cedula ?? '—'})</td>
                      <td className="px-3 py-2">{e.transactionType}</td>
                      <td className="px-3 py-2 text-right">Bs. {money(e.amountVes)}</td>
                      <td className="px-3 py-2">{e.referenceCode}</td>
                      <td className="px-3 py-2">{e.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {detail.batch.status !== 'REVERSED' && (
              <div className="flex flex-wrap gap-3">
                <input className="min-w-64 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Motivo del reverso del lote (obligatorio)"
                  value={reason} onChange={(e) => setReason(e.target.value)} />
                <button type="button" disabled={busy} onClick={reverse}
                  className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50">
                  Reversar lote completo
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
