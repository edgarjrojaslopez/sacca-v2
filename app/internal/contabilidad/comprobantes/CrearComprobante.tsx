'use client';

import { useState } from 'react';

interface CuentaContable {
  id: string;
  codigo: string;
  nombre: string;
}

interface AsientoForm {
  cuentaContableId: string;
  debitoVes: number;
  creditoVes: number;
  concepto: string;
  referencia: string;
  orden: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  cuentas: CuentaContable[];
  onSuccess: () => void;
}

const TIPOS = [
  { value: 'INGRESO', label: 'Ingreso' },
  { value: 'EGRESO', label: 'Egreso' },
  { value: 'AJUSTE', label: 'Ajuste' },
  { value: 'APERTURA', label: 'Apertura' },
  { value: 'CIERRE', label: 'Cierre' },
  { value: 'TRASLADO', label: 'Traslado' },
];

export function CrearComprobante({ isOpen, onClose, cuentas, onSuccess }: Props) {
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [tipo, setTipo] = useState('INGRESO');
  const [descripcion, setDescripcion] = useState('');
  const [referencia, setReferencia] = useState('');
  const [asientos, setAsientos] = useState<AsientoForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalDebito = asientos.reduce((s, a) => s + a.debitoVes, 0);
  const totalCredito = asientos.reduce((s, a) => s + a.creditoVes, 0);
  const balanceado = asientos.length > 0 && Math.abs(totalDebito - totalCredito) < 0.01;

  if (!isOpen) return null;

  const agregarAsiento = () => {
    setAsientos([...asientos, {
      cuentaContableId: '',
      debitoVes: 0,
      creditoVes: 0,
      concepto: '',
      referencia: '',
      orden: asientos.length,
    }]);
  };

  const actualizarAsiento = (index: number, campo: keyof AsientoForm, valor: any) => {
    const nuevos = [...asientos];
    nuevos[index] = { ...nuevos[index], [campo]: valor };
    setAsientos(nuevos);
  };

  const eliminarAsiento = (index: number) => {
    const nuevos = asientos
      .filter((_, i) => i !== index)
      .map((a, i) => ({ ...a, orden: i }));
    setAsientos(nuevos);
  };

  const guardar = async () => {
    setError(null);

    if (!descripcion.trim()) {
      setError('La descripción es obligatoria');
      return;
    }
    if (asientos.length === 0) {
      setError('Debes agregar al menos un asiento');
      return;
    }
    if (asientos.some(a => !a.cuentaContableId)) {
      setError('Todos los asientos deben tener una cuenta contable');
      return;
    }
    if (!balanceado) {
      setError(`No balanceado. Débitos: ${totalDebito.toFixed(2)}, Créditos: ${totalCredito.toFixed(2)}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/v1/internal/contabilidad/comprobantes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: new Date(fecha + 'T12:00:00.000Z').toISOString(),
          tipo,
          descripcion,
          referencia: referencia || undefined,
          asientos: asientos.map((a, i) => ({
            cuentaContableId: a.cuentaContableId,
            debitoVes: a.debitoVes,
            creditoVes: a.creditoVes,
            concepto: a.concepto || undefined,
            referencia: a.referencia || undefined,
            orden: i,
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al crear el comprobante');
      }

      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl my-8 flex flex-col">
        <div className="border-b border-slate-200 px-6 py-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-slate-900">Nuevo comprobante contable</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Datos generales */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Fecha *</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo *</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                {TIPOS.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Referencia</label>
              <input
                type="text"
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="Factura, orden, etc."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Descripción *</label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              placeholder="Descripción del comprobante"
            />
          </div>

          {/* Indicador de balance */}
          <div className={`p-3 rounded-lg border ${balanceado ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-600">
                Débitos: <span className="font-medium text-red-700">{totalDebito.toLocaleString()} VES</span>
                {' | '}
                Créditos: <span className="font-medium text-green-700">{totalCredito.toLocaleString()} VES</span>
              </span>
              <span className={`font-medium ${balanceado ? 'text-green-700' : 'text-red-700'}`}>
                {asientos.length === 0 ? 'Sin asientos' : balanceado ? '✓ Balanceado' : '✗ No balanceado'}
              </span>
            </div>
          </div>

          {/* Asientos */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-medium text-slate-700">Asientos ({asientos.length})</h4>
              <button
                onClick={agregarAsiento}
                className="px-3 py-1.5 text-sm text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200"
              >
                + Agregar asiento
              </button>
            </div>

            {asientos.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center text-slate-500 text-sm">
                Agrega asientos contables. Recuerda: la suma de débitos debe ser igual a la suma de créditos.
              </div>
            ) : (
              <div className="space-y-3">
                {asientos.map((a, i) => (
                  <div key={i} className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                    <div className="grid grid-cols-12 gap-3 items-start">
                      <div className="col-span-6">
                        <label className="block text-xs text-slate-500 mb-1">Cuenta contable *</label>
                        <select
                          value={a.cuentaContableId}
                          onChange={(e) => actualizarAsiento(i, 'cuentaContableId', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          <option value="">Seleccionar cuenta...</option>
                          {cuentas.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.codigo} — {c.nombre}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">Débito VES</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={a.debitoVes || ''}
                          onChange={(e) => actualizarAsiento(i, 'debitoVes', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">Crédito VES</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={a.creditoVes || ''}
                          onChange={(e) => actualizarAsiento(i, 'creditoVes', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <button
                          onClick={() => eliminarAsiento(i)}
                          className="px-3 py-2 text-sm text-red-600 hover:bg-red-100 rounded-lg"
                          title="Eliminar asiento"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <input
                        type="text"
                        value={a.concepto}
                        onChange={(e) => actualizarAsiento(i, 'concepto', e.target.value)}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        placeholder="Concepto del asiento"
                      />
                      <input
                        type="text"
                        value={a.referencia}
                        onChange={(e) => actualizarAsiento(i, 'referencia', e.target.value)}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        placeholder="Referencia (opcional)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 px-6 py-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            disabled={loading}
          >
            Cancelar
          </button>
          <button
            onClick={guardar}
            disabled={loading || !balanceado || !descripcion.trim()}
            className={`px-4 py-2 text-sm text-white rounded-lg font-medium ${
              loading || !balanceado || !descripcion.trim()
                ? 'bg-slate-300 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {loading ? 'Guardando...' : 'Guardar comprobante'}
          </button>
        </div>
      </div>
    </div>
  );
}