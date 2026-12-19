'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  createProveedor,
  fetchCuentasContables,
  updateProveedor,
  type CreateProveedorInput,
  type UpdateProveedorInput,
} from '../lib/api-client';
import { BANCOS } from '../lib/bancos';

const RIF_REGEX = /^[JVEGCP]-?(?:\d{8}-\d|\d{9})$/i;

/** Valores iniciales del formulario. En edición provienen del proveedor cargado. */
export interface ProveedorFormValues {
  rif: string;
  nombre: string;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  contacto?: string | null;
  tipoPersona?: string;
  condicionIva?: string;
  retencionIva?: number | null;
  agenteRetencion?: boolean;
  sujetoRetencionIsler?: boolean;
  codigoActividad?: string | null;
  codigoMunicipal?: string | null;
  monedaOperacion?: string;
  banco?: string | null;
  numeroCuenta?: string | null;
  tipoCuenta?: string;
  titularCuenta?: string | null;
  documentoTitular?: string | null;
  pagoMovilBanco?: string | null;
  pagoMovilTelefono?: string | null;
  pagoMovilDocumento?: string | null;
  cuentaCustodia?: string | null;
  zelle?: string | null;
  wireInternacional?: string | null;
  billeteraDigital?: string | null;
  cuentaContableId?: string | null;
  diasCredito?: number;
  fechaVencimientoRif?: string | null;
  status?: string;
}

const DEFAULT_VALUES: ProveedorFormValues = {
  rif: '',
  nombre: '',
  direccion: '',
  telefono: '',
  email: '',
  tipoPersona: 'JURIDICA_DOMICILIADA',
  condicionIva: 'ORDINARIO',
  retencionIva: 75,
  agenteRetencion: false,
  sujetoRetencionIsler: false,
  monedaOperacion: 'VES',
  diasCredito: 0,
  status: 'ACTIVO',
};

function SectionCard({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-900 text-sm font-bold text-white">
          {step}
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  children,
  span,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
  span?: boolean;
}) {
  return (
    <div className={span ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
        {label}
        {required && <span className="ml-1 text-rose-600" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700';

/** Selector de banco basado en el catálogo de la BCV (docs/catalogo_bancos.json). */
function BancoSelect({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (codigo: string) => void;
  invalid?: boolean;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
      aria-invalid={invalid}
    >
      <option value="">— Seleccione un banco —</option>
      {BANCOS.map((b) => (
        <option key={b.codigo} value={b.codigo}>
          {b.codigo} · {b.nombre}
        </option>
      ))}
    </select>
  );
}

export function ProveedorForm({
  values = DEFAULT_VALUES,
  providerId,
}: {
  values?: ProveedorFormValues;
  providerId?: string;
}) {
  const router = useRouter();
  const isEdit = Boolean(providerId);
  const [cuentasContables, setCuentasContables] = useState<
    { id: string; codigo: string; nombre: string }[]
  >([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<{ rif: string; nombre: string } | null>(null);

  const [form, setForm] = useState<ProveedorFormValues>({ ...values });

  useEffect(() => {
    fetchCuentasContables()
      .then((data) =>
        setCuentasContables(
          data.cuentas
            .filter((c) => c.clase === 'PASIVOS')
            .map((c) => ({ id: c.id, codigo: c.codigo, nombre: c.nombre })),
        ),
      )
      .catch(() => setCuentasContables([]));
  }, []);

  const cuentasSorteadas = useMemo(
    () => [...cuentasContables].sort((a, b) => a.codigo.localeCompare(b.codigo)),
    [cuentasContables],
  );

  function set<K extends keyof ProveedorFormValues>(key: K, value: ProveedorFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!RIF_REGEX.test(form.rif.trim())) {
      next.rif = 'RIF inválido. Formato: J-, V-, E-, G-, C- o P- + 8 dígitos y dígito de verificación (ej. J-12345678-9).';
    }
    if (!form.nombre.trim()) {
      next.nombre = 'La razón social es obligatoria.';
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Correo electrónico inválido.';
    }
    if (form.numeroCuenta && form.numeroCuenta.length !== 20) {
      next.numeroCuenta = 'El número de cuenta debe tener exactamente 20 dígitos.';
    }
    if (form.numeroCuenta && !form.banco) {
      next.banco = 'Indique el banco cuando proporcione un número de cuenta.';
    }
    if (form.pagoMovilTelefono && form.pagoMovilTelefono.replace(/\D/g, '').length !== 11) {
      next.pagoMovilTelefono = 'El teléfono de pago móvil debe tener 11 dígitos (ej. 0412-7254310).';
    }
    if (form.pagoMovilTelefono && !form.pagoMovilBanco) {
      next.pagoMovilBanco = 'Indique el banco para el pago móvil.';
    }
    if (
      form.retencionIva !== undefined &&
      form.retencionIva !== null &&
      (form.retencionIva < 0 || form.retencionIva > 100)
    ) {
      next.retencionIva = 'El porcentaje debe estar entre 0 y 100.';
    }
    if (form.diasCredito !== undefined && form.diasCredito < 0) {
      next.diasCredito = 'No puede ser negativa.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) {
      setFormError('Revise los campos marcados en rojo.');
      return;
    }

    setSubmitting(true);
    try {
      const { rif, ...rest } = form;
      if (isEdit && providerId) {
        const payload = rest as UpdateProveedorInput;
        if (rif) {
          payload.rif = rif;
        }
        // Limpia cadenas vacías para no sobrescribir campos con ''
        (Object.keys(payload) as Array<keyof UpdateProveedorInput>).forEach((key) => {
          const value = payload[key];
          if (typeof value === 'string' && value.trim() === '') {
            delete payload[key];
          }
        });
        const { proveedor } = await updateProveedor(providerId, payload);
        setSaved({ rif: proveedor.rif, nombre: proveedor.nombre });
        router.refresh();
      } else {
        const createPayload: CreateProveedorInput = {
          rif,
          nombre: form.nombre,
          direccion: form.direccion || undefined,
          telefono: form.telefono || undefined,
          email: form.email || undefined,
          tipoPersona: form.tipoPersona,
          condicionIva: form.condicionIva,
          retencionIva: form.retencionIva ?? undefined,
          agenteRetencion: form.agenteRetencion,
          sujetoRetencionIsler: form.sujetoRetencionIsler,
          codigoActividad: form.codigoActividad || undefined,
          codigoMunicipal: form.codigoMunicipal || undefined,
          monedaOperacion: form.monedaOperacion,
          banco: form.banco || undefined,
          numeroCuenta: form.numeroCuenta || undefined,
          tipoCuenta: form.tipoCuenta,
          titularCuenta: form.titularCuenta || undefined,
          documentoTitular: form.documentoTitular || undefined,
          pagoMovilBanco: form.pagoMovilBanco || undefined,
          pagoMovilTelefono: form.pagoMovilTelefono || undefined,
          pagoMovilDocumento: form.pagoMovilDocumento || undefined,
          cuentaCustodia: form.cuentaCustodia || undefined,
          zelle: form.zelle || undefined,
          wireInternacional: form.wireInternacional || undefined,
          billeteraDigital: form.billeteraDigital || undefined,
          cuentaContableId: form.cuentaContableId || undefined,
          diasCredito: form.diasCredito,
          fechaVencimientoRif: form.fechaVencimientoRif || undefined,
          status: form.status,
        };
        const { proveedor } = await createProveedor(createPayload);
        setSaved({ rif: proveedor.rif, nombre: proveedor.nombre });
      }
    } catch (error) {
      if (error instanceof Error && error.message) {
        setFormError(error.message);
      } else {
        setFormError(
          isEdit
            ? 'No se pudo actualizar el proveedor. Intente nuevamente.'
            : 'No se pudo crear el proveedor. Intente nuevamente.',
        );
      }
      setSubmitting(false);
    }
  }

  if (saved) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-800">
        <p className="font-semibold">
          {isEdit ? 'Proveedor actualizado correctamente' : 'Proveedor creado correctamente'}
        </p>
        <p className="mt-1">
          {saved.nombre} — RIF {saved.rif}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => router.push(isEdit ? `/internal/proveedores/${providerId}` : '/internal/proveedores')}
            className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {isEdit ? 'Ver proveedor' : 'Ir a la lista de proveedores'}
          </button>
          {!isEdit && (
            <button
              type="button"
              onClick={() => {
                setSaved(null);
                setForm(DEFAULT_VALUES);
              }}
              className="rounded-md border border-emerald-700 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Crear otro proveedor
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          {formError}
        </div>
      )}

      <SectionCard
        step="1"
        title="Identificación legal y fiscal"
        description="Datos para libros de compras y comprobantes de retención (SENIAT). Los campos marcados con * son obligatorios."
      >
        <Field id="rif" label="RIF" required hint="Formato: J-, V-, E-, G-, C- o P- + 9 dígitos">
          <input
            id="rif"
            type="text"
            value={form.rif}
            onChange={(e) => set('rif', e.target.value)}
            placeholder="J-12345678-9"
            className={inputClass}
            aria-invalid={Boolean(errors.rif)}
          />
          {errors.rif && <p className="mt-1 text-xs text-rose-600">{errors.rif}</p>}
        </Field>
        <Field id="nombre" label="Razón social o nombre completo" required>
          <input
            id="nombre"
            type="text"
            value={form.nombre}
            onChange={(e) => set('nombre', e.target.value)}
            placeholder="C.A. Comercial Ejemplo"
            className={inputClass}
            aria-invalid={Boolean(errors.nombre)}
          />
          {errors.nombre && <p className="mt-1 text-xs text-rose-600">{errors.nombre}</p>}
        </Field>
        <Field id="direccion" label="Dirección fiscal" hint="Debe coincidir con la impresa en los comprobantes de retención">
          <textarea
            id="direccion"
            rows={2}
            value={form.direccion ?? ''}
            onChange={(e) => set('direccion', e.target.value)}
            placeholder="Ciudad, estado, municipio y dirección exacta"
            className={inputClass}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="telefono" label="Teléfono">
            <input
              id="telefono"
              type="tel"
              value={form.telefono ?? ''}
              onChange={(e) => set('telefono', e.target.value)}
              placeholder="0212-1234567"
              className={inputClass}
            />
          </Field>
          <Field id="email" label="Correo electrónico" hint="Para el envío automático de comprobantes PDF">
            <input
              id="email"
              type="email"
              value={form.email ?? ''}
              onChange={(e) => set('email', e.target.value)}
              placeholder="proveedor@ejemplo.com"
              className={inputClass}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        step="2"
        title="Perfil tributario"
        description="Determina los porcentajes y sustraendos de ISLR según el Decreto 1.808 y la condición ante el IVA."
      >
        <Field id="tipoPersona" label="Tipo de persona">
          <select
            id="tipoPersona"
            value={form.tipoPersona}
            onChange={(e) => set('tipoPersona', e.target.value as ProveedorFormValues['tipoPersona'])}
            className={inputClass}
          >
            <option value="NATURAL_RESIDENTE">Natural — Residente</option>
            <option value="NATURAL_NO_RESIDENTE">Natural — No residente</option>
            <option value="JURIDICA_DOMICILIADA">Jurídica — Domiciliada</option>
            <option value="JURIDICA_NO_DOMICILIADA">Jurídica — No domiciliada</option>
          </select>
        </Field>
        <Field id="condicionIva" label="Condición ante el IVA">
          <select
            id="condicionIva"
            value={form.condicionIva}
            onChange={(e) => set('condicionIva', e.target.value as CreateProveedorInput['condicionIva'])}
            className={inputClass}
          >
            <option value="ORDINARIO">Contribuyente Ordinario (cobra IVA)</option>
            <option value="FORMAL">Contribuyente Formal (exento / no cobra IVA)</option>
            <option value="NO_SUJETO">No Sujeto</option>
          </select>
        </Field>
        <Field
          id="retencionIva"
          label="% Retención de IVA"
          hint="Generalmente 75% o 100% (proveedor no inscrito en SENIAT o factura sin requisitos formales)"
        >
          <input
            id="retencionIva"
            type="number"
            min={0}
            max={100}
            step={1}
            value={form.retencionIva ?? ''}
            onChange={(e) => set('retencionIva', e.target.value === '' ? null : Number(e.target.value))}
            className={inputClass}
            aria-invalid={Boolean(errors.retencionIva)}
          />
          {errors.retencionIva && (
            <p className="mt-1 text-xs text-rose-600">{errors.retencionIva}</p>
          )}
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="agenteRetencion" label="¿Es agente de retención?">
            <div className="flex h-9 items-center">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  id="agenteRetencion"
                  type="checkbox"
                  checked={form.agenteRetencion ?? false}
                  onChange={(e) => set('agenteRetencion', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                />
                Sí (Contribuyente Especial)
              </label>
            </div>
          </Field>
          <Field id="sujetoRetencionIsler" label="¿Sujeto a retención de ISLR?">
            <div className="flex h-9 items-center">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  id="sujetoRetencionIsler"
                  type="checkbox"
                  checked={form.sujetoRetencionIsler ?? false}
                  onChange={(e) => set('sujetoRetencionIsler', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                />
                Sí
              </label>
            </div>
          </Field>
        </div>
        <Field id="codigoActividad" label="Código de actividad económica (ISLR)" span>
          <input
            id="codigoActividad"
            type="text"
            value={form.codigoActividad ?? ''}
            onChange={(e) => set('codigoActividad', e.target.value)}
            placeholder="Código por defecto según tabla de retenciones de ISLR"
            className={inputClass}
          />
        </Field>
        <Field id="codigoMunicipal" label="Código municipal de patente (IAE)" span>
          <input
            id="codigoMunicipal"
            type="text"
            value={form.codigoMunicipal ?? ''}
            onChange={(e) => set('codigoMunicipal', e.target.value)}
            placeholder="Requerido en municipios con retención de IAE (Libertador, Chacao, Valencia, Maracaibo...)"
            className={inputClass}
          />
        </Field>
      </SectionCard>

      <SectionCard
        step="3"
        title="Datos bancarios y financieros"
        description="Para ejecutar pagos, control de IGTF y archivos TXT de pago masivo bancario."
      >
        <Field id="monedaOperacion" label="Moneda de operación">
          <select
            id="monedaOperacion"
            value={form.monedaOperacion}
            onChange={(e) => set('monedaOperacion', e.target.value as CreateProveedorInput['monedaOperacion'])}
            className={inputClass}
          >
            <option value="VES">Bolívares (VES)</option>
            <option value="USD">Dólares (USD)</option>
            <option value="MULTIMONEDA">Multimoneda</option>
          </select>
        </Field>
        <Field id="diasCredito" label="Condición de pago (días de crédito)" hint="Contado = 0. Para calcular vencimientos y antigüedad de saldos">
          <input
            id="diasCredito"
            type="number"
            min={0}
            step={1}
            value={form.diasCredito}
            onChange={(e) => set('diasCredito', Number(e.target.value))}
            className={inputClass}
            aria-invalid={Boolean(errors.diasCredito)}
          />
          {errors.diasCredito && (
            <p className="mt-1 text-xs text-rose-600">{errors.diasCredito}</p>
          )}
        </Field>
        <Field id="banco" label="Banco (cuenta principal)" required>
          <BancoSelect
            id="banco"
            value={form.banco ?? ''}
            onChange={(codigo) => set('banco', codigo || null)}
            invalid={Boolean(errors.banco)}
          />
          {errors.banco && <p className="mt-1 text-xs text-rose-600">{errors.banco}</p>}
        </Field>
        <Field id="numeroCuenta" label="N° de cuenta (20 dígitos)" hint="Formato 01020000001234567890 del archivo masivo">
          <input
            id="numeroCuenta"
            type="text"
            inputMode="numeric"
            maxLength={20}
            value={form.numeroCuenta ?? ''}
            onChange={(e) => set('numeroCuenta', e.target.value.replace(/\D/g, ''))}
            placeholder="01020000001234567890"
            className={inputClass}
            aria-invalid={Boolean(errors.numeroCuenta)}
          />
          {errors.numeroCuenta && (
            <p className="mt-1 text-xs text-rose-600">{errors.numeroCuenta}</p>
          )}
        </Field>
        <Field id="tipoCuenta" label="Tipo de cuenta">
          <select
            id="tipoCuenta"
            value={form.tipoCuenta ?? 'CORRIENTE'}
            onChange={(e) => set('tipoCuenta', e.target.value as CreateProveedorInput['tipoCuenta'])}
            className={inputClass}
          >
            <option value="CORRIENTE">Corriente</option>
            <option value="AHORRO">Ahorro</option>
          </select>
        </Field>
        <Field id="titularCuenta" label="Titular de la cuenta" hint="Nombre del titular para el archivo de pago masivo">
          <input
            id="titularCuenta"
            type="text"
            value={form.titularCuenta ?? ''}
            onChange={(e) => set('titularCuenta', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="documentoTitular" label="RIF / C.I. del titular">
          <input
            id="documentoTitular"
            type="text"
            value={form.documentoTitular ?? ''}
            onChange={(e) => set('documentoTitular', e.target.value)}
            placeholder="J-12345678-9 o V-12.345.678"
            className={inputClass}
          />
        </Field>
        <Field id="pagoMovilBanco" label="Pago móvil — Banco">
          <BancoSelect
            id="pagoMovilBanco"
            value={form.pagoMovilBanco ?? ''}
            onChange={(codigo) => set('pagoMovilBanco', codigo || null)}
            invalid={Boolean(errors.pagoMovilBanco)}
          />
          {errors.pagoMovilBanco && (
            <p className="mt-1 text-xs text-rose-600">{errors.pagoMovilBanco}</p>
          )}
        </Field>
        <Field
          id="pagoMovilTelefono"
          label="Pago móvil — Teléfono"
          hint="11 dígitos (ej. 04127254310)"
        >
          <input
            id="pagoMovilTelefono"
            type="tel"
            inputMode="numeric"
            maxLength={11}
            value={form.pagoMovilTelefono ?? ''}
            onChange={(e) => set('pagoMovilTelefono', e.target.value.replace(/\D/g, ''))}
            placeholder="04127254310"
            className={inputClass}
            aria-invalid={Boolean(errors.pagoMovilTelefono)}
          />
          {errors.pagoMovilTelefono && (
            <p className="mt-1 text-xs text-rose-600">{errors.pagoMovilTelefono}</p>
          )}
        </Field>
        <Field id="pagoMovilDocumento" label="Pago móvil — C.I. / RIF asociado">
          <input
            id="pagoMovilDocumento"
            type="text"
            value={form.pagoMovilDocumento ?? ''}
            onChange={(e) => set('pagoMovilDocumento', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="cuentaCustodia" label="Cuenta en divisas (custodia nacional)" hint="El pago en divisas activa el cálculo del 3% de IGTF si la caja es sujeto pasivo">
          <input
            id="cuentaCustodia"
            type="text"
            value={form.cuentaCustodia ?? ''}
            onChange={(e) => set('cuentaCustodia', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="zelle" label="Zelle / transferencia internacional">
          <input
            id="zelle"
            type="text"
            value={form.zelle ?? ''}
            onChange={(e) => set('zelle', e.target.value)}
            placeholder="zelle@ejemplo.com"
            className={inputClass}
          />
        </Field>
        <Field id="wireInternacional" label="ACH / Wire internacional">
          <input
            id="wireInternacional"
            type="text"
            value={form.wireInternacional ?? ''}
            onChange={(e) => set('wireInternacional', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="billeteraDigital" label="Billetera digital">
          <input
            id="billeteraDigital"
            type="text"
            value={form.billeteraDigital ?? ''}
            onChange={(e) => set('billeteraDigital', e.target.value)}
            className={inputClass}
          />
        </Field>
      </SectionCard>

      <SectionCard
        step="4"
        title="Parámetros contables y comerciales"
        description="Cuenta de imputación de facturas, estado del proveedor y vigencia del RIF."
      >
        <Field
          id="cuentaContableId"
          label="Cuenta contable asociada (pasivo)"
          hint={
            cuentasSorteadas.length > 0
              ? 'Las facturas de este proveedor se imputarán a esta cuenta por defecto'
              : 'Añada cuentas del PUC en el Módulo Contable para poder asociarlas'
          }
        >
          <select
            id="cuentaContableId"
            value={form.cuentaContableId ?? ''}
            onChange={(e) => set('cuentaContableId', e.target.value || undefined)}
            className={inputClass}
            disabled={cuentasSorteadas.length === 0}
          >
            <option value="">Sin cuenta asociada</option>
            {cuentasSorteadas.map((cuenta) => (
              <option key={cuenta.id} value={cuenta.id}>
                {cuenta.codigo} — {cuenta.nombre}
              </option>
            ))}
          </select>
        </Field>
        <Field id="status" label="Estado del proveedor">
          <select
            id="status"
            value={form.status}
            onChange={(e) => set('status', e.target.value as CreateProveedorInput['status'])}
            className={inputClass}
          >
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
            <option value="SUSPENDIDO">Bloqueado (RIF vencido u otro)</option>
          </select>
        </Field>
        <Field id="fechaVencimientoRif" label="Fecha de vencimiento del RIF" hint="Genera alertas antes de emitir pagos o retenciones">
          <input
            id="fechaVencimientoRif"
            type="date"
            value={form.fechaVencimientoRif ?? ''}
            onChange={(e) => set('fechaVencimientoRif', e.target.value || undefined)}
            className={inputClass}
          />
        </Field>
      </SectionCard>

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-md bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Guardando...' : 'Crear proveedor'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          disabled={submitting}
          className="rounded-md px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:opacity-60"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
