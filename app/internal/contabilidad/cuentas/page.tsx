'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Cuenta {
  id: string;
  codigo: string;
  codContable: string;
  codPrimerAuxiliar: string;
  codContableAuxiliar: string | null;
  nombre: string;
  clase: string;
  naturaleza: string;
  nivel: number;
  cuentaPadre: string | null;
  hijos: Cuenta[];
  abierto: boolean;
  codigoFormateado?: string;
}

interface ModalCuenta {
  open: boolean;
  cuenta: Cuenta | null;
  modo: 'crear' | 'editar';
}

interface EditarPreview {
  [key: string]: string;
}

export default function PlanCuentasPage() {
  const [cuentas, setCuentas] = useState<Cuenta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalCuenta>({ open: false, cuenta: null, modo: 'crear' });
  const [formData, setFormData] = useState<EditarPreview>({
    codContable: '',
    codPrimerAuxiliar: '',
    codContableAuxiliar: '',
    nombre: '',
    clase: 'ACTIVOS',
    naturaleza: 'ACREDORA',
    nivel: '1',
    cuentaPadre: '',
  });
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'success' | 'error' } | null>(null);

  useEffect(() => {
    async function cargar() {
      try {
        const res = await fetch('/api/v1/internal/contabilidad/cuentas');
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const data = await res.json();

        if (data.cuentas) {
          console.log('Cuentas recibidas:', data.cuentas.length);
          if (data.cuentas.length > 0) {
            console.log('Primera cuenta:', data.cuentas[0]);
            console.log('Cuentas raíz:', data.cuentas.filter((c: Cuenta) => !c.cuentaPadre || c.cuentaPadre === null).length);
          }
          setCuentas(construirArbol(data.cuentas));
          setError(null);
        } else {
          setError(data.error || 'Error al obtener datos');
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, []);

  useEffect(() => {
    if (modal.modo === 'editar' && modal.cuenta) {
      setFormData({
        id: modal.cuenta.id,
        codContable: modal.cuenta.codContable || '',
        codPrimerAuxiliar: modal.cuenta.codPrimerAuxiliar || '',
        codContableAuxiliar: modal.cuenta.codContableAuxiliar || '',
        nombre: modal.cuenta.nombre || '',
        clase: modal.cuenta.clase || 'ACTIVOS',
        naturaleza: modal.cuenta.naturaleza || 'ACREDORA',
        nivel: modal.cuenta.nivel?.toString() || '1',
        cuentaPadre: modal.cuenta.cuentaPadre || '',
      });
    }
  }, [modal]);

  const claseOptions: { value: string; label: string }[] = [
    { value: 'ACTIVOS', label: 'Activos' },
    { value: 'PASIVOS', label: 'Pasivos' },
    { value: 'PATRIMONIO', label: 'Patrimonio' },
    { value: 'INGRESOS', label: 'Ingresos' },
    { value: 'GASTOS', label: 'Gastos' },
    { value: 'IMPUESTOS', label: 'Impuestos' },
    { value: 'CUENTAORDEN', label: 'Cuentas de Orden' },
  ];

  const naturalezaOptions = [
    { value: 'DEUDORA', label: 'Deudora' },
    { value: 'ACREDORA', label: 'Acreedora' },
  ];

  function generarCodigoCompleto(codContable: string, codPrimerAuxiliar: string, codContableAuxiliar: string | null | undefined): string {
    const cc = String(codContable || '000000000').padStart(9, '0');
    const cpa = String(codPrimerAuxiliar || '000').padStart(3, '0');
    const cca = codContableAuxiliar ? String(codContableAuxiliar).padStart(8, '0') : null;

    // Formato SUDECA para codContable: xxx.xx.xx.xx (4 segmentos: 3-2-2-2)
    const formattedCC = `${cc.substring(0, 3)}.${cc.substring(3, 5)}.${cc.substring(5, 7)}.${cc.substring(7, 9)}`;

    // codPrimerAuxiliar se agrega como segmento final sin formato interno
    if (cpa !== '000') {
      if (cca) {
        // CodContableAuxiliar (8 dígitos) como segmento con formato xxxxxxxx
        return `${formattedCC}.${cpa}.${cca}`;
      }
      return `${formattedCC}.${cpa}`;
    }

    return formattedCC;
  }

  function normalizarCodigo(codigo: string): string {
    if (codigo.includes('.')) {
      return codigo.split('.').map(p => p.replace(/^0+/, '') || '0').join('.');
    }
    // Si es numérico sin puntos, asumir formato SUDECA compacto
    const normalizado = codigo.padStart(7, '0');
    return [
      normalizado.substring(0, 3),
      normalizado.substring(3, 5),
      normalizado.substring(5, 7),
    ].map(p => p.replace(/^0+/, '') || '0').join('.');
  }

  interface CuentaConMetadatos extends Cuenta {
    codigoNormalizado: string;
    codigoFormateado: string;
  }

  function construirArbol(raw: any[]): Cuenta[] {
    const mapa = new Map<string, CuentaConMetadatos>();
    const raiz: Cuenta[] = [];

    // 1. Crear nodos base con código normalizado para búsqueda
    raw.forEach((c: any) => {
      const codigoNormalizado = normalizarCodigo(c.codigo);
      const codigoFormateado = generarCodigoCompleto(c.codContable, c.codPrimerAuxiliar, c.codContableAuxiliar);
      mapa.set(c.id, {
        ...c,
        codigoFormateado,
        codigoNormalizado,
        hijos: [],
        abierto: (c.nivel || 1) <= 2
      } as CuentaConMetadatos);
    });

    // 2. Vincular hijos a padres - inferir por código jerárquico si no hay cuentaPadre
    raw.forEach((c: any) => {
      const nodo = mapa.get(c.id)!;
      let padreEncontrado = false;

      // Primero intentar por cuentaPadre (ID)
      if (c.cuentaPadre && mapa.has(c.cuentaPadre)) {
        mapa.get(c.cuentaPadre)!.hijos.push(nodo);
        padreEncontrado = true;
      } else {
        // Inferir padre por código: 111.01 -> padre 111, 111 -> padre 1
        const codigoNormalizado = normalizarCodigo(c.codigo);
        const partes = codigoNormalizado.split('.');

        if (partes.length > 1) {
          // Buscar padre: quitar último segmento
          const codigoPadre = partes.slice(0, -1).join('.');

          // Buscar en el mapa por código normalizado
          let padreEncontradoEnMapa = false;
          mapa.forEach(cuenta => {
            if (padreEncontradoEnMapa) return;
            if (cuenta.codigoNormalizado === codigoPadre) {
              cuenta.hijos.push(nodo);
              padreEncontradoEnMapa = true;
            }
          });
          padreEncontrado = padreEncontradoEnMapa;
        }
      }

      if (!padreEncontrado) {
        raiz.push(nodo);
      }
    });

    // 3. Ordenar por código
    const resultado = raiz.sort((a, b) => a.codigo.localeCompare(b.codigo));
    console.log('Árbol construido:', resultado.length, 'raíces', 'de', raw.length, 'total');
    return resultado;
  }

  const abrirModalCrear = () => {
    setFormData({
      codContable: '',
      codPrimerAuxiliar: '',
      codContableAuxiliar: '',
      nombre: '',
      clase: 'ACTIVOS',
      naturaleza: 'ACREDORA',
      nivel: '1',
      cuentaPadre: '',
    });
    setModal({ open: true, cuenta: null, modo: 'crear' });
  };

  const abrirModalEditar = (cuenta: Cuenta) => {
    setModal({ open: true, cuenta, modo: 'editar' });
  };

  const cerrarModal = () => {
    setModal({ open: false, cuenta: null, modo: 'crear' });
    setMensaje(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    const ruta = modal.modo === 'crear'
      ? '/api/v1/internal/contabilidad/cuentas'
      : `/api/v1/internal/contabilidad/cuentas/${formData.id}`;

    const metodo = modal.modo === 'crear' ? 'POST' : 'PATCH';

    try {
      const res = await fetch(ruta, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codContable: formData.codContable,
          codPrimerAuxiliar: formData.codPrimerAuxiliar,
          codContableAuxiliar: formData.codContableAuxiliar || null,
          nombre: formData.nombre,
          clase: formData.clase,
          naturaleza: formData.naturaleza,
          nivel: parseInt(formData.nivel),
          cuentaPadre: formData.cuentaPadre || null,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error en la operación');
      }

      setMensaje({
        texto: modal.modo === 'crear' ? 'Cuenta creada correctamente' : 'Cuenta actualizada correctamente',
        tipo: 'success'
      });

      setTimeout(() => {
        cargarCuentas();
        cerrarModal();
      }, 1500);
    } catch (e: any) {
      setMensaje({
        texto: e.message,
        tipo: 'error'
      });
    }
  };

  const handleBorrar = async (id: string) => {
    if (!confirm('¿Está seguro de borrar esta cuenta? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      const res = await fetch(`/api/v1/internal/contabilidad/cuentas/${id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Error al borrar');
      }

      setMensaje({
        texto: 'Cuenta borrada correctamente',
        tipo: 'success'
      });

      setTimeout(() => {
        cargarCuentas();
      }, 1500);
    } catch (e: any) {
      setMensaje({
        texto: e.message,
        tipo: 'error'
      });
    }
  };

  const cargarCuentas = async () => {
    try {
      const res = await fetch('/api/v1/internal/contabilidad/cuentas');
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const data = await res.json();
      if (data.cuentas) {
        setCuentas(construirArbol(data.cuentas));
      }
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  };

  function renderNodo(c: Cuenta, depth = 0) {
    return (
      <div key={c.id} className="select-none">
        <div
          className="flex items-center gap-2 py-1 hover:bg-slate-50 border-b border-slate-50 px-2 group"
          style={{ paddingLeft: 0 }}
        >
          <span className="font-mono text-blue-700 w-auto min-w-[200px] shrink-0 text-left">{c.codigoFormateado}</span>
          <span className={`${c.nivel === 1 ? 'font-bold text-blue-900 uppercase' : 'text-slate-800'}`}>
            {c.nombre}
          </span>
          <div className="ml-auto flex gap-4 text-[10px] font-semibold text-slate-400 shrink-0">
            <span>{c.clase}</span>
            <span>{c.naturaleza}</span>
          </div>
          <div className="flex gap-2 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => abrirModalEditar(c)}
              className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              ✎ Editar
            </button>
            <button
              onClick={() => handleBorrar(c.id)}
              className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
            >
              🗑 Borrar
            </button>
          </div>
        </div>
        {c.hijos.length > 0 && c.hijos.map(h => renderNodo(h, depth + 1))}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Plan de Cuentas</h1>
            <p className="text-slate-600 mt-1 text-sm italic">SUDECA - Formato xxx.xx.xx.xx (9 dígitos) + xxx.xxx + xxxxxxxx</p>
          </div>
          <Link href="/internal/contabilidad" className="text-blue-700 text-sm hover:underline">
            ← Volver
          </Link>
        </div>

        {mensaje && (
          <div className={`mb-4 p-4 rounded-lg ${
            mensaje.tipo === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}>
            {mensaje.texto}
          </div>
        )}

        <div className="flex justify-end mb-4">
          <button
            onClick={abrirModalCrear}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            + Nueva Cuenta
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-100 px-4 py-2 flex text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span className="min-w-[200px] text-left">Código</span>
            <span>Denominación</span>
            <span className="ml-auto">Clase / Naturaleza</span>
          </div>

          <div className="max-h-[75vh] overflow-y-auto">
            {loading && <p className="py-20 text-center text-slate-400">Procesando plan de cuentas...</p>}
            {error && <p className="py-20 text-center text-red-500 font-medium">Error: {error}</p>}

            {!loading && !error && (
              <div className="divide-y divide-slate-50">
                {cuentas.map(c => renderNodo(c))}
              </div>
            )}
          </div>
        </div>

        {modal.open && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-2xl font-bold text-blue-900">
                  {modal.modo === 'crear' ? 'Nueva Cuenta' : 'Editar Cuenta'}
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      CodContable (9 dígitos) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="111010101"
                      value={formData.codContable}
                      onChange={(e) => setFormData({ ...formData, codContable: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                      maxLength={9}
                    />
                    <p className="text-xs text-slate-500 mt-1">9 dígitos - Cuenta principal SUDECA</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      CodPrimerAuxiliar (3 dígitos) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="001"
                      value={formData.codPrimerAuxiliar}
                      onChange={(e) => setFormData({ ...formData, codPrimerAuxiliar: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                      maxLength={3}
                    />
                    <p className="text-xs text-slate-500 mt-1">3 dígitos - Subcuenta auxiliar</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      CodContableAuxiliar (8 dígitos)
                    </label>
                    <input
                      type="text"
                      placeholder="12345678"
                      value={formData.codContableAuxiliar}
                      onChange={(e) => setFormData({ ...formData, codContableAuxiliar: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                      maxLength={8}
                    />
                    <p className="text-xs text-slate-500 mt-1">8 dígitos - Cédula socio (opcional)</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Nombre *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Caja Chica Principal"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Clase *
                    </label>
                    <select
                      required
                      value={formData.clase}
                      onChange={(e) => setFormData({ ...formData, clase: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Seleccione clase</option>
                      {claseOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Naturaleza *
                    </label>
                    <select
                      required
                      value={formData.naturaleza}
                      onChange={(e) => setFormData({ ...formData, naturaleza: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Seleccione naturaleza</option>
                      {naturalezaOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Nivel *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="5"
                      placeholder="1"
                      value={formData.nivel}
                      onChange={(e) => setFormData({ ...formData, nivel: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="text-xs text-slate-500 mt-1">1-5 niveles de jerarquía</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Cuenta Padre (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="ID del padre o código"
                      value={formData.cuentaPadre}
                      onChange={(e) => setFormData({ ...formData, cuentaPadre: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="text-xs text-slate-500 mt-1">Para cuentas hijas</p>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-4 flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={cerrarModal}
                    className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                  >
                    {modal.modo === 'crear' ? 'Crear Cuenta' : 'Actualizar Cuenta'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}