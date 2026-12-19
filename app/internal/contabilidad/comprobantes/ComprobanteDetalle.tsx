'use client';

import { useEffect, useState } from 'react';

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

interface Props {
  id: string;
  comprobante?: Comprobante;
  puedeEditar: boolean;
  onClose: () => void;
}

const TIPOS: Record<string, string> = {
  INGRESO: 'bg-green-100 text-green-800',
  EGRESO: 'bg-red-100 text-red-800',
  AJUSTE: 'bg-yellow-100 text-yellow-800',
  APERTURA: 'bg-blue-100 text-blue-800',
  CIERRE: 'bg-purple-100 text-purple-800',
  TRASLADO: 'bg-indigo-100 text-indigo-800',
};

export function ComprobanteDetalle({ id, comprobante, puedeEditar, onClose }: Props) {
  const [detalle, setDetalle] = useState<Comprobante | null>(comprobante || null);
  const [loading, setLoading] = useState(!comprobante);

  useEffect(() => {
    if (!comprobante) {
      cargarDetalle();
    }
  }, [comprobante?.id]);

  async function cargarDetalle() {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/internal/contabilidad/comprobantes/${id}`);
      if (res.ok) {
        const data = await res.json();
        setDetalle(data.comprobante);
      }
    } catch (e) {
      console.error('Error cargando detalle', e);
    } finally {
      setLoading(false);
    }
  }

  const totalDebito = detalle?.asientos?.reduce((s, a) => s + Number(a.debitoVes), 0) || 0;
  const totalCredito = detalle?.asientos?.reduce((s, a) => s + Number(a.creditoVes), 0) || 0;
  const balanceado = Math.abs(totalDebito - totalCredito) < 0.01;

  if (!detalle) {
    return (
      <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
          <p className="text-slate-600">{loading ? 'Cargando...' : 'No se pudo cargar el comprobante'}</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 text-sm text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="border-b border-slate-200 px-6 py-4 flex justify-between items-start">
          <div>
            <h3 className="text-xl font-bold text-slate-900">{detalle.numero}</h3>
            <p className="text-sm text-slate-500 mt-1">{detalle.descripcion}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`px-2 py-0.5 text-xs font-medium rounded ${TIPOS[detalle.tipo] || 'bg-gray-100 text-gray-700'}`}>
              {detalle.tipo}
            </span>
            <span className="text-xs text-slate-500">Estado: {detalle.estado}</span>
          </div>
        </div>

        {/* Información básica */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-slate-500">Fecha</span>
              <p className="font-medium text-slate-900">{new Date(detalle.fecha).toLocaleDateString()}</p>
            </div>
            <div>
              <span className="text-slate-500">Referencia</span>
              <p className="font-medium text-slate-900">{detalle.referencia || '-'}</p>
            </div>
            <div>
              <span className="text-slate-500">Total VES</span>
              <p className="font-medium text-slate-900">{Number(detalle.montoTotalVes).toLocaleString()} VES</p>
            </div>
          </div>
        </div>

        {/* Estado de balance */}
        <div className="px-6 py-3 border-b border-slate-200">
          <div className="flex gap-4 text-sm">
            <span>Débitos: <span className="font-medium text-red-600">{totalDebito.toLocaleString()} VES</span></span>
            <span>Créditos: <span className="font-medium text-green-600">{totalCredito.toLocaleString()} VES</span></span>
            <span className={balanceado ? 'text-green-600' : 'text-red-600'}>
              {balanceado ? '✓ Balanceado' : '✗ No balanceado'}
            </span>
          </div>
        </div>

        {/* Lista de asientos */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-4">
            <h4 className="text-sm font-medium text-slate-700 mb-3">Asientos ({detalle.asientos.length})</h4>
            <div className="border rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-600">#</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-600">Cuenta</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-slate-600">Débito VES</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-slate-600">Crédito VES</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-600">Concepto</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {detalle.asientos.map(a => (
                    <tr key={a.id}>
                      <td className="px-3 py-2 text-sm text-slate-500">{a.orden + 1}</td>
                      <td className="px-3 py-2 text-sm">
                        <span className="font-mono text-blue-700">{a.cuentaContable?.codigo || '---'}</span>
                        <br />
                        <span className="text-slate-500 text-xs">{a.cuentaContable?.nombre || 'Cuenta desconocida'}</span>
                      </td>
                      <td className="px-3 py-2 text-sm text-right text-red-600 font-medium">
                        {Number(a.debitoVes).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-sm text-right text-green-600 font-medium">
                        {Number(a.creditoVes).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-sm text-slate-600">
                        {a.concepto || a.referencia || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-6 py-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Cerrar
          </button>
          {detalle.estado === 'BORRADOR' && puedeEditar && (
            <a
              href={`/internal/contabilidad/comprobantes/${detalle.id}`}
              className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Ver / Editar
            </a>
          )}
        </div>
      </div>
    </div>
  );
}