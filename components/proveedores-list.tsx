'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchProveedores, type Proveedor } from '../lib/api-client';
import { describirBanco } from '../lib/bancos';

const ESTADOS = ['ACTIVO', 'INACTIVO', 'SUSPENDIDO'] as const;

const ESTADO_STYLES: Record<string, string> = {
  ACTIVO: 'bg-emerald-100 text-emerald-800',
  INACTIVO: 'bg-slate-100 text-slate-700',
  SUSPENDIDO: 'bg-rose-100 text-rose-800',
};

const ESTADO_LABELS: Record<string, string> = {
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
  SUSPENDIDO: 'Bloqueado',
};

const MONEDA_LABELS: Record<string, string> = {
  VES: 'VES',
  USD: 'USD',
  MULTIMONEDA: 'Multimoneda',
};

function KpiCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}

export function ProveedoresList() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['proveedores'],
    queryFn: fetchProveedores,
  });

  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<string>('');

  const kpis = useMemo(() => {
    if (!data) return null;
    const activos = data.proveedores.filter((p) => p.status === 'ACTIVO').length;
    const facturas = data.proveedores.reduce((sum, p) => sum + p._count.facturas, 0);
    return { total: data.proveedores.length, activos, facturas };
  }, [data]);

  const filtrados = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    return data.proveedores.filter((proveedor) => {
      if (estadoFilter && proveedor.status !== estadoFilter) return false;
      if (!term) return true;
      return [
        proveedor.nombre,
        proveedor.rif,
        proveedor.email ?? '',
        proveedor.banco ?? '',
        describirBanco(proveedor.banco),
      ]
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
  }, [data, search, estadoFilter]);

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="h-48 animate-pulse rounded-lg bg-slate-100" />
        <p className="text-sm text-slate-500">Cargando proveedores...</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p>No se pudo cargar la lista de proveedores.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 inline-flex items-center rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (data.proveedores.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-700">Aún no hay proveedores registrados.</p>
        <p className="mt-1 text-xs text-slate-500">
          Cree el primero con su identificación fiscal y perfil tributario.
        </p>
        <Link
          href="/internal/proveedores/nuevo"
          className="mt-4 inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Nuevo proveedor
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Proveedores" value={String(kpis?.total ?? 0)} accent="text-blue-900" />
        <KpiCard label="Activos" value={String(kpis?.activos ?? 0)} accent="text-emerald-700" />
        <KpiCard label="Facturas registradas" value={String(kpis?.facturas ?? 0)} accent="text-amber-700" />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="proveedores-search" className="sr-only">
              Buscar por nombre, RIF, correo o banco
            </label>
            <input
              id="proveedores-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nombre, RIF, correo o banco"
              className="w-full max-w-sm rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            />
          </div>
          <div>
            <label htmlFor="proveedores-estado" className="sr-only">
              Filtrar por estado
            </label>
            <select
              id="proveedores-estado"
              value={estadoFilter}
              onChange={(e) => setEstadoFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            >
              <option value="">Todos los estados</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {ESTADO_LABELS[estado]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtrados.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No hay proveedores que coincidan con los filtros.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Proveedor</th>
                  <th scope="col" className="px-4 py-3">RIF</th>
                  <th scope="col" className="px-4 py-3">IVA</th>
                  <th scope="col" className="px-4 py-3">Moneda</th>
                  <th scope="col" className="px-4 py-3">Banco / Cuenta</th>
                  <th scope="col" className="px-4 py-3 text-right">Crédito</th>
                  <th scope="col" className="px-4 py-3 text-right">Facturas</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((proveedor: Proveedor) => (
                  <ProveedorRow key={proveedor.id} proveedor={proveedor} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function ProveedorRow({ proveedor }: { proveedor: Proveedor }) {
  const inactivo = proveedor.status !== 'ACTIVO';
  return (
    <>
      <tr className={`cursor-pointer transition-colors hover:bg-slate-50 ${inactivo ? 'opacity-70' : ''}`}>
        <td className="px-4 py-3">
          <p className="font-medium text-slate-800">{proveedor.nombre}</p>
          {proveedor.email && <p className="text-xs text-slate-500">{proveedor.email}</p>}
        </td>
        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
          {proveedor.rif}
        </td>
        <td className="px-4 py-3 text-slate-600">
          {proveedor.condicionIva === 'FORMAL'
            ? 'Formal'
            : proveedor.condicionIva === 'NO_SUJETO'
              ? 'No sujeto'
              : 'Ordinario'}
          {proveedor.agenteRetencion && (
            <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
              Retentor
            </span>
          )}
        </td>
        <td className="px-4 py-3 text-slate-600">
          {MONEDA_LABELS[proveedor.monedaOperacion] ?? proveedor.monedaOperacion}
        </td>
        <td className="px-4 py-3 text-slate-600">
          {proveedor.banco ? (
            <span>
              {describirBanco(proveedor.banco)}
              {proveedor.numeroCuenta && (
                <span className="block font-mono text-xs tabular-nums text-slate-400">
                  {proveedor.numeroCuenta}
                </span>
              )}
            </span>
          ) : (
            '—'
          )}
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
          {proveedor.diasCredito === 0 ? 'Contado' : `${proveedor.diasCredito} días`}
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-slate-800">
          {proveedor._count.facturas}
        </td>
        <td className="px-4 py-3">
          <span
            className={`rounded-full px-2 py-1 text-xs font-semibold ${
              ESTADO_STYLES[proveedor.status] ?? 'bg-slate-100 text-slate-700'
            }`}
          >
            {ESTADO_LABELS[proveedor.status] ?? proveedor.status}
          </span>
        </td>
        <td className="px-4 py-3 text-right whitespace-nowrap">
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/internal/proveedores/${proveedor.id}/editar`}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Editar ${proveedor.nombre}`}
              className="rounded-md px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            >
              Editar
            </Link>
            <Link
              href={`/internal/proveedores/${proveedor.id}`}
              aria-label={`Ver detalle de ${proveedor.nombre}`}
              className="rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            >
              Ver
            </Link>
          </div>
        </td>
      </tr>
      <tr className="bg-slate-50/70">
        <td colSpan={9} className="px-4 pb-3 pt-1">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>
              Persona:{' '}
              {
                {
                  NATURAL_RESIDENTE: 'Natural residente',
                  NATURAL_NO_RESIDENTE: 'Natural no residente',
                  JURIDICA_DOMICILIADA: 'Jurídica domiciliada',
                  JURIDICA_NO_DOMICILIADA: 'Jurídica no domiciliada',
                }[proveedor.tipoPersona] ?? proveedor.tipoPersona
              }
            </span>
            {proveedor.retencionIva !== null && proveedor.retencionIva !== undefined && (
              <span>
                Retención IVA: <span className="font-medium text-slate-700">{proveedor.retencionIva}%</span>
              </span>
            )}
            {proveedor.sujetoRetencionIsler && <span>Sujeto a retención ISLR</span>}
            {proveedor.fechaVencimientoRif && (
              <span>
                RIF vence:{' '}
                <span className="font-medium text-slate-700">
                  {new Date(proveedor.fechaVencimientoRif).toLocaleDateString('es-VE')}
                </span>
              </span>
            )}
          </div>
        </td>
      </tr>
    </>
  );
}
