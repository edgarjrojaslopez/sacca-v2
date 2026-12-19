'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface SocioRow {
  id: string;
  nationalId: string | null;
  fullName: string;
  email: string;
  employer: string | null;
  status: string;
  haberes: { totalVes: string; availableVes: string };
}

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Activo',
  SUSPENDED: 'Suspendido',
  RETIRED: 'Retirado',
  DECEASED: 'Fallecido',
};

function money(value: string): string {
  return Number(value).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function SociosList() {
  const [socios, setSocios] = useState<SocioRow[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (status) params.set('status', status);
        const res = await fetch(`/api/v1/internal/socios?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Error al cargar socios');
        setSocios(data.socios);
        setError('');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, cédula, correo o código..."
          className="w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm"
          aria-label="Buscar socio"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          <option value="ACTIVE">Activos</option>
          <option value="SUSPENDED">Suspendidos</option>
          <option value="RETIRED">Retirados</option>
          <option value="DECEASED">Fallecidos</option>
        </select>
        <Link
          href="/internal/socios/nuevo"
          className="ml-auto rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Nuevo socio
        </Link>
      </div>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Socio</th>
              <th className="px-4 py-3">Cédula</th>
              <th className="px-4 py-3">Empleador</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Haberes (Bs.)</th>
              <th className="px-4 py-3 text-right">Disponible 80% (Bs.)</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Cargando socios...
                </td>
              </tr>
            ) : socios.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No hay socios que coincidan. Crea el primero con «Nuevo socio».
                </td>
              </tr>
            ) : (
              socios.map((s) => (
                <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/internal/socios/${s.id}`} className="font-semibold text-blue-900 hover:underline">
                      {s.fullName}
                    </Link>
                    <div className="text-xs text-slate-500">{s.email}</div>
                  </td>
                  <td className="px-4 py-3">{s.nationalId ?? '—'}</td>
                  <td className="px-4 py-3">{s.employer ?? '—'}</td>
                  <td className="px-4 py-3">{STATUS_LABEL[s.status] ?? s.status}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{money(s.haberes.totalVes)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{money(s.haberes.availableVes)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
