'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { ComprobanteDetalle } from './ComprobanteDetalle';
import { CrearComprobanteSimple } from './CrearComprobanteSimple';

interface Asiento {
  id: string;
  cuentaContableId: string;
  debitoVes: number;
  creditoVes: number;
  debitoUsd?: number | null;
  creditoUsd?: number | null;
  concepto?: string;
  referencia?: string;
  orden: number;
  cuentaContable: { codigo: string; nombre: string };
}

interface Comprobante {
  id: string;
  numero: string;
  fecha: string;
  tipo: 'INGRESO' | 'EGRESO' | 'AJUSTE' | 'APERTURA' | 'CIERRE' | 'TRASLADO';
  estado: 'BORRADOR' | 'VALIDADO' | 'ANULADO';
  descripcion: string;
  referencia?: string;
  montoTotalVes: number;
  montoTotalUsd?: number | null;
  asientos: Asiento[];
}

const TIPOS = [
  { value: 'INGRESO', label: 'Ingreso', color: 'bg-green-100 text-green-800' },
  { value: 'EGRESO', label: 'Egreso', color: 'bg-red-100 text-red-800' },
  { value: 'AJUSTE', label: 'Ajuste', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'APERTURA', label: 'Apertura', color: 'bg-blue-100 text-blue-800' },
  { value: 'CIERRE', label: 'Cierre', color: 'bg-purple-100 text-purple-800' },
  { value: 'TRASLADO', label: 'Traslado', color: 'bg-indigo-100 text-indigo-800' },
];

const ESTADOS = [
  { value: 'BORRADOR', label: 'Borrador' },
  { value: 'VALIDADO', label: 'Validado' },
  { value: 'ANULADO', label: 'Anulado' },
];

// Roles que pueden crear/editar comprobantes
const ROLES_PERMISOS = ['super_admin', 'banks', 'contador'];

export default function ComprobantesPage() {
  const { data: session, status } = useSession();
  const [comprobantes, setComprobantes] = useState<Comprobante[]>([]);
  const [loading, setLoading] = useState(status === 'loading');
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    tipo: 'todos' as string,
    estado: 'todos' as string,
    fechaDesde: '' as string,
    fechaHasta: '' as string,
  });
  const [mostrarDetalle, setMostrarDetalle] = useState<string | null>(null);
  const [mostrarCrear, setMostrarCrear] = useState(false);

  // Verificar si el usuario tiene permiso para crear
  const userRole = session?.user?.role as string | undefined;
  const puedeCrear = userRole !== undefined && ROLES_PERMISOS.includes(userRole);

  useEffect(() => {
    if (status === 'authenticated') {
      cargarComprobantes();
    }
  }, [filters, status]);

  async function cargarComprobantes() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.tipo && filters.tipo !== 'todos') params.set('tipo', filters.tipo);
      if (filters.estado && filters.estado !== 'todos') params.set('estado', filters.estado);
      if (filters.fechaDesde) params.set('fechaDesde', filters.fechaDesde);
      if (filters.fechaHasta) params.set('fechaHasta', filters.fechaHasta);

      const res = await fetch(`/api/v1/internal/contabilidad/comprobantes?${params}`);
      if (!res.ok) throw new Error('Error al cargar comprobantes');
      const data = await res.json();
      setComprobantes(data.comprobantes || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const handleResetFilters = () => {
    setFilters({
      tipo: 'todos',
      estado: 'todos',
      fechaDesde: '',
      fechaHasta: '',
    });
  };

  const handleCrearComprobante = () => {
    if (puedeCrear) {
      setMostrarCrear(true);
    }
  };

  const totalDebitos = comprobantes.reduce((s, c) => s + c.asientos.reduce((s2, a) => s2 + a.debitoVes, 0), 0);
  const totalCreditos = comprobantes.reduce((s, c) => s + c.asientos.reduce((s2, a) => s2 + a.creditoVes, 0), 0);

  if (status === 'loading' || loading) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl font-bold text-blue-900 mb-4">Comprobantes Contables</h1>
          <p className="text-slate-600">Cargando...</p>
        </div>
      </main>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl font-bold text-blue-900 mb-4">Comprobantes Contables</h1>
          <p className="text-slate-600">Por favor, inicia sesión para continuar.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Comprobantes Contables</h1>
            <p className="text-slate-600 mt-1 text-sm">Contabilidad SUDECA</p>
          </div>
          {puedeCrear && (
            <button
              onClick={handleCrearComprobante}
              className="inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
            >
              + Nuevo comprobante
            </button>
          )}
        </div>

        {/* Resumen */}
        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Total comprobantes</p>
            <p className="text-2xl font-bold text-blue-900">{comprobantes.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Total débitos</p>
            <p className="text-lg font-medium text-red-600">{totalDebitos.toLocaleString()} VES</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Total créditos</p>
            <p className="text-lg font-medium text-green-600">{totalCreditos.toLocaleString()} VES</p>
          </div>
        </div>

        {/* Filtros */}
        <div className="mb-6 bg-white rounded-xl border border-slate-200 p-4">
          <div className="grid grid-cols-4 gap-4">
            <select
              value={filters.tipo}
              onChange={(e) => setFilters({ ...filters, tipo: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            >
              <option value="todos">Todos los tipos</option>
              {TIPOS.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select
              value={filters.estado}
              onChange={(e) => setFilters({ ...filters, estado: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            >
              <option value="todos">Todos los estados</option>
              {ESTADOS.map(e => (
                <option key={e.value} value={e.value}>{e.label}</option>
              ))}
            </select>
            <input
              type="date"
              value={filters.fechaDesde}
              onChange={(e) => setFilters({ ...filters, fechaDesde: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="date"
              value={filters.fechaHasta}
              onChange={(e) => setFilters({ ...filters, fechaHasta: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="mt-3">
            <button
              onClick={cargarComprobantes}
              className="px-4 py-2 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Filtrar
            </button>
            <button
              onClick={handleResetFilters}
              className="ml-2 px-4 py-2 text-sm text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-lg"
            >
              Limpiar
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Lista de comprobantes */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-lg font-semibold text-slate-800">
              {comprobantes.length} comprobantes
            </h2>
          </div>

          {comprobantes.length === 0 ? (
            <div className="p-6 text-center text-slate-500">
              <p className="mb-2">No hay comprobantes registrados.</p>
              {puedeCrear && (
                <button
                  onClick={handleCrearComprobante}
                  className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Crear primer comprobante
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {comprobantes.map(c => {
                const tipoSeleccionado = TIPOS.find(t => t.value === c.tipo);

                return (
                  <div
                    key={c.id}
                    className="px-4 py-3 hover:bg-slate-50 cursor-pointer"
                    onClick={() => setMostrarDetalle(c.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-blue-700 text-lg">{c.numero}</span>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded ${tipoSeleccionado?.color || 'bg-gray-100 text-gray-700'}`}>
                            {c.tipo}
                          </span>
                          <span className="text-xs text-slate-500">{c.estado}</span>
                        </div>
                        <p className="text-slate-800 text-sm mt-1">{c.descripcion}</p>
                        <div className="text-xs text-slate-500 space-y-1">
                          <p>Fecha: {new Date(c.fecha).toLocaleDateString()}</p>
                          <p>
                            Asientos: {c.asientos.length} |{' '}
                            Dé: {c.asientos.reduce((s, a) => s + a.debitoVes, 0).toLocaleString()} VES |{' '}
                            Cré: {c.asientos.reduce((s, a) => s + a.creditoVes, 0).toLocaleString()} VES
                          </p>
                          {c.referencia && <p className="text-slate-400">Ref: {c.referencia}</p>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          onClick={() => window.history.back()}
          className="mt-6 text-blue-700 underline text-sm"
        >
          ← Volver atrás
        </button>
      </div>

      {/* Modal de detalle */}
      {mostrarDetalle && (
        <ComprobanteDetalle
          id={mostrarDetalle}
          comprobante={comprobantes.find(c => c.id === mostrarDetalle)}
          onClose={() => setMostrarDetalle(null)}
          puedeEditar={puedeCrear}
        />
      )}

      {/* Modal de crear */}
      {mostrarCrear && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="border-b border-slate-200 px-4 py-3 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">Crear comprobante contable</h3>
              <button
                onClick={() => setMostrarCrear(false)}
                className="text-slate-400 hover:text-slate-600 text-xl"
              >
                ✕
              </button>
            </div>
            <CrearComprobanteSimple
              onClose={() => setMostrarCrear(false)}
              onSuccess={() => {
                setMostrarCrear(false);
                cargarComprobantes();
              }}
            />
          </div>
        </div>
      )}
    </main>
  );
}