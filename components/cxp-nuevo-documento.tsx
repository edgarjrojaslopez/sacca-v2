'use client';

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  crearFacturaProveedor,
  fetchProveedores,
} from '../lib/api-client';

const TIPO_DOC = [
  { value: 'FACTURA', label: 'Factura' },
  { value: 'NOTA_CREDITO', label: 'Nota de crédito' },
  { value: 'NOTA_DEBITO', label: 'Nota de débito' },
] as const;

type TipoDocumento = (typeof TIPO_DOC)[number]['value'];

function hoyISO(offsetDias = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDias);
  return d.toISOString().slice(0, 10);
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700';

function Campo({
  id,
  label,
  required,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
        {label}
        {required && (
          <span className="ml-1 text-rose-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function CxpNuevoDocumento() {
  const queryClient = useQueryClient();
  const { data: proveedores } = useQuery({
    queryKey: ['proveedores'],
    queryFn: fetchProveedores,
  });

  const [abierto, setAbierto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [exito, setExito] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    proveedorId: '',
    tipoDocumento: 'FACTURA' as TipoDocumento,
    numeroFactura: '',
    fecha: hoyISO(),
    fechaVencimiento: hoyISO(30),
    montoVes: '',
    montoUsd: '',
    tasaAplicada: '',
    descripcion: '',
    referencia: '',
  });

  const proveedoresOrdenados = useMemo(
    () =>
      proveedores
        ? [...proveedores.proveedores].sort((a, b) => a.nombre.localeCompare(b.nombre))
        : [],
    [proveedores],
  );

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  function validar(): boolean {
    const next: Record<string, string> = {};
    if (!form.proveedorId) next.proveedorId = 'Seleccione el proveedor.';
    if (!form.numeroFactura.trim()) {
      next.numeroFactura = 'El número de documento es obligatorio.';
    }
    const monto = Number(form.montoVes);
    if (!form.montoVes.trim() || Number.isNaN(monto) || monto <= 0) {
      next.montoVes = 'Indique un monto VES positivo.';
    }
    if (form.fechaVencimiento < form.fecha) {
      next.fechaVencimiento = 'El vencimiento no puede ser anterior a la fecha del documento.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function registrar(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setExito(null);
    if (!validar()) return;

    setSubmitting(true);
    try {
      await crearFacturaProveedor({
        proveedorId: form.proveedorId,
        tipoDocumento: form.tipoDocumento,
        numeroFactura: form.numeroFactura.trim(),
        fecha: `${form.fecha}T00:00:00Z`,
        fechaVencimiento: `${form.fechaVencimiento}T00:00:00Z`,
        montoVes: Number(form.montoVes),
        montoUsd: form.montoUsd.trim() ? Number(form.montoUsd) : undefined,
        tasaAplicada: form.tasaAplicada.trim() ? Number(form.tasaAplicada) : undefined,
        descripcion: form.descripcion.trim() || undefined,
        referencia: form.referencia.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['cuentasPorPagar'] });
      await queryClient.invalidateQueries({ queryKey: ['proveedores'] });
      const nombre = proveedoresOrdenados.find((p) => p.id === form.proveedorId)?.nombre ?? '';
      setExito(
        form.tipoDocumento === 'FACTURA'
          ? `Factura ${form.numeroFactura} registrada para ${nombre}.`
          : `${form.tipoDocumento === 'NOTA_CREDITO' ? 'Nota de crédito' : 'Nota de débito'} ${form.numeroFactura} registrada para ${nombre}.`,
      );
      // Reset
      setForm({
        ...form,
        numeroFactura: '',
        montoVes: '',
        montoUsd: '',
        tasaAplicada: '',
        descripcion: '',
        referencia: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el documento.');
    } finally {
      setSubmitting(false);
    }
  }

  if (abierto) {
    return (
      <form onSubmit={registrar} noValidate className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-blue-950">
            Registrar documento de proveedor
          </h2>
          <button
            type="button"
            onClick={() => setAbierto(false)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700"
            aria-label="Cerrar formulario"
          >
            Cerrar
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}
        {exito && (
          <div role="status" className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {exito}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo id="cxp-proveedor" label="Proveedor" required>
            <select
              id="cxp-proveedor"
              value={form.proveedorId}
              onChange={(e) => set('proveedorId', e.target.value)}
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.proveedorId)}
            >
              <option value="">Seleccione un proveedor…</option>
              {proveedoresOrdenados.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.rif})
                </option>
              ))}
            </select>
            {fieldErrors.proveedorId && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.proveedorId}</p>
            )}
          </Campo>

          <Campo id="cxp-tipo" label="Tipo de documento">
            <select
              id="cxp-tipo"
              value={form.tipoDocumento}
              onChange={(e) => set('tipoDocumento', e.target.value as TipoDocumento)}
              className={inputClass}
            >
              {TIPO_DOC.map((tipo) => (
                <option key={tipo.value} value={tipo.value}>
                  {tipo.label}
                </option>
              ))}
            </select>
            {form.tipoDocumento !== 'FACTURA' && (
              <p className="mt-1 text-[11px] text-slate-400">
                La nota se registra como documento independiente con su propia cuenta por
                pagar: la nota de crédito genera un saldo a favor del proveedor y la nota de
                débito un monto adicional a pagar. El saldo de la factura no se modifica.
              </p>
            )}
          </Campo>

          <Campo id="cxp-numero" label="Número de documento" required>
            <input
              id="cxp-numero"
              type="text"
              value={form.numeroFactura}
              onChange={(e) => set('numeroFactura', e.target.value)}
              placeholder="F-001, NC-001 o ND-001"
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.numeroFactura)}
            />
            {fieldErrors.numeroFactura && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.numeroFactura}</p>
            )}
          </Campo>

          <Campo id="cxp-monto" label="Monto (VES)" required>
            <input
              id="cxp-monto"
              type="number"
              min="0"
              step="0.0001"
              value={form.montoVes}
              onChange={(e) => set('montoVes', e.target.value)}
              placeholder="0,0000"
              className={`${inputClass} text-right tabular-nums`}
              aria-invalid={Boolean(fieldErrors.montoVes)}
            />
            {fieldErrors.montoVes && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.montoVes}</p>
            )}
          </Campo>

          <Campo id="cxp-fecha" label="Fecha del documento">
            <input
              id="cxp-fecha"
              type="date"
              value={form.fecha}
              max={hoyISO()}
              onChange={(e) => set('fecha', e.target.value)}
              className={inputClass}
            />
          </Campo>

          <Campo id="cxp-vencimiento" label="Vencimiento">
            <input
              id="cxp-vencimiento"
              type="date"
              value={form.fechaVencimiento}
              onChange={(e) => set('fechaVencimiento', e.target.value)}
              className={inputClass}
              aria-invalid={Boolean(fieldErrors.fechaVencimiento)}
            />
            {fieldErrors.fechaVencimiento && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.fechaVencimiento}</p>
            )}
          </Campo>

          <Campo id="cxp-montousd" label="Monto (USD)" hint="Opcional, para documentos bilingües">
            <input
              id="cxp-montousd"
              type="number"
              min="0"
              step="0.0001"
              value={form.montoUsd}
              onChange={(e) => set('montoUsd', e.target.value)}
              className={`${inputClass} text-right tabular-nums`}
            />
          </Campo>

          <Campo id="cxp-tasa" label="Tasa aplicada" hint="Opcional, tasa BCV al momento de conversión">
            <input
              id="cxp-tasa"
              type="number"
              min="0"
              step="0.000001"
              value={form.tasaAplicada}
              onChange={(e) => set('tasaAplicada', e.target.value)}
              className={`${inputClass} text-right tabular-nums`}
            />
          </Campo>

          <Campo id="cxp-descripcion" label="Descripción">
            <input
              id="cxp-descripcion"
              type="text"
              value={form.descripcion}
              onChange={(e) => set('descripcion', e.target.value)}
              className={inputClass}
            />
          </Campo>

          <Campo id="cxp-referencia" label="Referencia">
            <input
              id="cxp-referencia"
              type="text"
              value={form.referencia}
              onChange={(e) => set('referencia', e.target.value)}
              className={inputClass}
            />
          </Campo>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-md bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Registrando…' : 'Registrar documento'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setAbierto(true);
        setError(null);
        setExito(null);
      }}
      className="inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
    >
      + Registrar factura / NC / ND
    </button>
  );
}
