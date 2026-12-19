'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBancos, type Banco } from '../lib/api-client';
import { nombreDeBanco } from '../lib/bancos';

function KpiCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}

export function BancosList() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['bancos'],
    queryFn: fetchBancos,
  });

  const [search, setSearch] = useState('');

  const kpis = useMemo(() => {
    if (!data) return null;
    const activos = data.bancos.filter((b) => b.activo).length;
    const totalSaldoVes = data.bancos.reduce((sum, b) => sum + (Number(b.saldoActualVes) || 0), 0);
    const totalSaldoUsd = data.bancos.reduce((sum, b) => sum + (Number(b.saldoActualUsd) || 0), 0);
    return { total: data.bancos.length, activos, saldoVes: totalSaldoVes, saldoUsd: totalSaldoUsd };
  }, [data]);

  const filtrados = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    if (!term) return data.bancos;
    return data.bancos.filter((banco) => {
      const nombreBanco = nombreDeBanco(banco.codigo) ?? banco.nombre;
      return nombreBanco.toLowerCase().includes(term) || banco.codigo.includes(term);
    });
  }, [data, search]);

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="h-48 animate-pulse rounded-lg bg-slate-100" />
        <p className="text-sm text-slate-500">Cargando bancos...</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p>No se pudo cargar la lista de bancos.</p>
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

  if (data.bancos.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-700">Aún no hay bancos registrados.</p>
        <p className="mt-1 text-xs text-slate-500">
          Cree el primero con el código del BCV y el nombre oficial del banco.
        </p>
        <Link
          href="/internal/bancos/nuevo"
          className="mt-4 inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Nuevo banco
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <KpiCard label="Bancos" value={String(kpis?.total ?? 0)} accent="text-blue-900" />
        <KpiCard label="Activos" value={String(kpis?.activos ?? 0)} accent="text-emerald-700" />
        <KpiCard
          label="Saldo total (Bs.)"
          value={`${(kpis?.saldoVes ?? 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          accent="text-slate-800"
        />
        <KpiCard
          label="Saldo total (USD)"
          value={`${(kpis?.saldoUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          accent="text-blue-800"
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4 sm:p-6">
          <div className="flex-1">
            <label htmlFor="bancos-search" className="sr-only">
              Buscar banco por código o nombre
            </label>
            <input
              id="bancos-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código o nombre del banco..."
              className="w-full max-w-sm rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Código</th>
                <th scope="col" className="px-4 py-3">Nombre del Banco</th>
                <th scope="col" className="px-4 py-3">Tipo</th>
                <th scope="col" className="px-4 py-3">Saldo (Bs.)</th>
                <th scope="col" className="px-4 py-3 text-right">Estado</th>
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((banco) => (
                <BancoRow key={banco.id} banco={banco} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function BancoRow({ banco }: { banco: Banco }) {
  const nombreBanco = nombreDeBanco(banco.codigo) ?? banco.nombre;
  return (
    <>
      <tr className="cursor-pointer transition-colors hover:bg-slate-50">
        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
          {banco.codigo}
        </td>
        <td className="px-4 py-3">
          <p className="font-medium text-slate-800">{nombreBanco}</p>
          {banco.rif && <p className="text-xs text-slate-500">{banco.rif}</p>}
        </td>
        <td className="px-4 py-3 text-slate-600">
          {banco.tipo ?? 'Banco Universal'}
        </td>
        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-slate-700">
          {banco.saldoActualVes
            ? Number(banco.saldoActualVes).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : '—'}
        </td>
        <td className="px-4 py-3 text-right">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              banco.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {banco.activo ? 'Activo' : 'Inactivo'}
          </span>
        </td>
        <td className="px-4 py-3 text-right whitespace-nowrap">
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/internal/bancos/${banco.id}/editar`}
              className="rounded-md px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            >
              Editar
            </Link>
          </div>
        </td>
      </tr>
    </>
  );
}