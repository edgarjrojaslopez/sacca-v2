'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchCuentasPorPagar,
  type CuentaPorPagar,
  type PagoProveedor,
} from '../lib/api-client';

const ESTADOS = ['PENDIENTE', 'PARCIAL', 'PAGADA', 'ANULADA', 'CREDITO'] as const;

const ESTADO_LABELS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  PARCIAL: 'Parcial',
  PAGADA: 'Pagada',
  ANULADA: 'Anulada',
  CREDITO: 'A favor',
};

const ESTADO_STYLES: Record<string, string> = {
  PENDIENTE: 'bg-amber-100 text-amber-800',
  PARCIAL: 'bg-blue-100 text-blue-800',
  PAGADA: 'bg-emerald-100 text-emerald-800',
  ANULADA: 'bg-rose-100 text-rose-800',
  CREDITO: 'bg-indigo-100 text-indigo-800',
};

const TIPOS_COMPROBANTE: Record<string, string> = {
  TRANSFERENCIA: 'Transferencia',
  PAGO_MOVIL: 'Pago móvil',
  ZELLE: 'Zelle',
  EFECTIVO: 'Efectivo',
  CHEQUE: 'Cheque',
};

function formatMoney(value: number, currency = 'VES') {
  return `${value.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })} ${currency}`;
}

function formatDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleDateString('es-VE') : '—';
}

function KpiCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}

function PagosDetail({ pagos }: { pagos: PagoProveedor[] }) {
  if (pagos.length === 0) {
    return <p className="text-sm text-slate-500">Sin pagos registrados.</p>;
  }
  return (
    <ul className="space-y-2">
      {pagos.map((pago) => (
        <li key={pago.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="text-slate-600">{formatDate(pago.fecha)}</span>
          <span className="font-medium text-slate-800">
            {TIPOS_COMPROBANTE[pago.tipoComprobante] ?? pago.tipoComprobante}
          </span>
          {pago.referencia && <span className="text-slate-500">Ref: {pago.referencia}</span>}
          <span className="ml-auto font-semibold tabular-nums text-slate-800">
            {formatMoney(pago.monto)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function CuentasPorPagarDisplay() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['cuentasPorPagar'],
    queryFn: fetchCuentasPorPagar,
  });

  const [estadoFilter, setEstadoFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const kpis = useMemo(() => {
    if (!data) return null;
    const abiertas = data.cuentas.filter(
      (c) => c.estado === 'PENDIENTE' || c.estado === 'PARCIAL',
    );
    const creditos = data.cuentas.filter((c) => c.estado === 'CREDITO');
    const totalPendiente = abiertas.reduce((sum, c) => sum + c.montoPendiente, 0);
    const totalPagado = data.cuentas.reduce((sum, c) => sum + c.montoPagado, 0);
    const totalAfavor = creditos.reduce((sum, c) => sum + c.montoPendiente, 0);
    const hoy = new Date();
    const vencidas = abiertas.filter(
      (c) => c.fechaPagoProgramado && new Date(c.fechaPagoProgramado) < hoy,
    );
    return { totalPendiente, totalPagado, totalAfavor, vencidas: vencidas.length };
  }, [data]);

  const cuentasFiltradas = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    return data.cuentas.filter((cuenta) => {
      if (estadoFilter && cuenta.estado !== estadoFilter) return false;
      if (!term) return true;
      const hayCoincidencia =
        cuenta.factura.proveedor.nombre.toLowerCase().includes(term) ||
        cuenta.factura.proveedor.rif.toLowerCase().includes(term) ||
        cuenta.factura.numeroFactura.toLowerCase().includes(term);
      return hayCoincidencia;
    });
  }, [data, estadoFilter, search]);

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="h-48 animate-pulse rounded-lg bg-slate-100" />
        <p className="text-sm text-slate-500">Cargando cuentas por pagar...</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p>No se pudo cargar la cartera de cuentas por pagar.</p>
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

  if (data.cuentas.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-700">
          No hay cuentas por pagar registradas.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Las cuentas se generan al registrar una factura de proveedor.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Pendiente de pago"
          value={formatMoney(kpis?.totalPendiente ?? 0)}
          accent="text-amber-700"
        />
        <KpiCard
          label="Total pagado"
          value={formatMoney(kpis?.totalPagado ?? 0)}
          accent="text-emerald-700"
        />
        <KpiCard
          label="Saldos a favor (NC)"
          value={formatMoney(kpis?.totalAfavor ?? 0)}
          accent="text-indigo-700"
        />
        <KpiCard
          label="Con fecha programada vencida"
          value={String(kpis?.vencidas ?? 0)}
          accent="text-rose-700"
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="cxp-search" className="sr-only">
              Buscar por proveedor, RIF o número de documento
            </label>
            <input
              id="cxp-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar proveedor, RIF o n° de documento"
              className="w-full max-w-sm rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            />
          </div>
          <div>
            <label htmlFor="cxp-estado" className="sr-only">
              Filtrar por estado
            </label>
            <select
              id="cxp-estado"
              value={estadoFilter}
              onChange={(e) => setEstadoFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
            >
              <option value="">Todos los estados</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {ESTADO_LABELS[estado] ?? estado}
                </option>
              ))}
            </select>
          </div>
        </div>

        {cuentasFiltradas.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No hay cuentas que coincidan con los filtros.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Proveedor</th>
                  <th scope="col" className="px-4 py-3">Documento</th>
                  <th scope="col" className="px-4 py-3">Vencimiento</th>
                  <th scope="col" className="px-4 py-3 text-right">Monto (VES)</th>
                  <th scope="col" className="px-4 py-3 text-right">Pagado (VES)</th>
                  <th scope="col" className="px-4 py-3 text-right">Pendiente (VES)</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cuentasFiltradas.map((cuenta: CuentaPorPagar) => {
                  const totalFactura =
                    (cuenta.montoPendiente + cuenta.montoPagado) ||
                    cuenta.factura.montoVes;
                  const abierto = cuenta.estado === 'PENDIENTE' || cuenta.estado === 'PARCIAL';
                  const vencida =
                    abierto &&
                    cuenta.fechaPagoProgramado !== null &&
                    new Date(cuenta.fechaPagoProgramado).getTime() < Date.now();
                  const estaExpandida = expandedId === cuenta.id;

                  return (
                    <FragmentCuenta
                      key={cuenta.id}
                      cuenta={cuenta}
                      totalFactura={totalFactura}
                      vencida={vencida}
                      estaExpandida={estaExpandida}
                      onToggle={() =>
                        setExpandedId((prev) => (prev === cuenta.id ? null : cuenta.id))
                      }
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function FragmentCuenta({
  cuenta,
  totalFactura,
  vencida,
  estaExpandida,
  onToggle,
}: {
  cuenta: CuentaPorPagar;
  totalFactura: number;
  vencida: boolean;
  estaExpandida: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        className={`cursor-pointer transition-colors hover:bg-slate-50 ${
          cuenta.estado === 'ANULADA' ? 'opacity-60' : ''
        }`}
        onClick={onToggle}
      >
        <td className="px-4 py-3">
          <p className="font-medium text-slate-800">{cuenta.factura.proveedor.nombre}</p>
          <p className="text-xs text-slate-500">{cuenta.factura.proveedor.rif}</p>
        </td>
        <td className="px-4 py-3 text-slate-600">
          {cuenta.factura.tipoDocumento && cuenta.factura.tipoDocumento !== 'FACTURA' && (
            <span className="mr-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
              {cuenta.factura.tipoDocumento === 'NOTA_CREDITO' ? 'NC' : 'ND'}
            </span>
          )}
          {cuenta.factura.numeroFactura}
        </td>
        <td className="px-4 py-3 text-slate-600">
          <span className={vencida ? 'font-semibold text-rose-700' : ''}>
            {formatDate(cuenta.factura.fechaVencimiento)}
          </span>
          {vencida && (
            <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
              Vencida
            </span>
          )}
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-slate-800">
          {formatMoney(totalFactura)}
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
          {formatMoney(cuenta.montoPagado)}
        </td>
        <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
          {formatMoney(cuenta.montoPendiente)}
        </td>
        <td className="px-4 py-3">
          <span
            className={`rounded-full px-2 py-1 text-xs font-semibold ${
              ESTADO_STYLES[cuenta.estado] ?? 'bg-slate-100 text-slate-700'
            }`}
          >
            {ESTADO_LABELS[cuenta.estado] ?? cuenta.estado}
          </span>
        </td>
        <td className="px-4 py-3 text-right">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            aria-expanded={estaExpandida}
            aria-label={estaExpandida ? 'Ocultar pagos' : 'Ver pagos'}
            className="rounded-md px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
          >
            {estaExpandida ? 'Ocultar pagos' : `Pagos (${cuenta.pagos.length})`}
          </button>
        </td>
      </tr>
      {estaExpandida && (
        <tr className="bg-slate-50/70">
          <td colSpan={8} className="px-4 pb-4 pt-1">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Historial de pagos
            </p>
            <PagosDetail pagos={cuenta.pagos} />
          </td>
        </tr>
      )}
    </>
  );
}
