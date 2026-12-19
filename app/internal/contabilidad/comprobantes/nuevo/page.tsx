'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CrearComprobante } from '../CrearComprobante';

interface CuentaContable {
  id: string;
  codigo: string;
  nombre: string;
}

export default function NuevoComprobantePage() {
  const [cuentas, setCuentas] = useState<CuentaContable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    cargarCuentas();
  }, []);

  async function cargarCuentas() {
    try {
      const res = await fetch('/api/v1/internal/contabilidad/cuentas');
      if (res.ok) {
        const data = await res.json();
        setCuentas(data.cuentas || data);
      }
    } catch (e) {
      console.error('Error cargando cuentas', e);
      setError('Error al cargar cuentas contables');
    } finally {
      setLoading(false);
    }
  }

  const handleSuccess = () => {
    router.push('/internal/contabilidad/comprobantes');
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-2xl font-bold text-blue-900 mb-4">Crear comprobante contable</h1>
          <p className="text-slate-600 mb-6">Cargando cuentas contables...</p>
        </div>
        {error && (
          <div className="mx-auto max-w-4xl bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold text-blue-900 mb-4">Crear comprobante contable</h1>
        <p className="text-slate-600 mb-6">Ingrese los datos del comprobante y sus asientos contables.</p>
      </div>

      <CrearComprobante
        isOpen={true}
        onClose={() => router.push('/internal/contabilidad/comprobantes')}
        cuentas={cuentas}
        onSuccess={handleSuccess}
      />
    </main>
  );
}