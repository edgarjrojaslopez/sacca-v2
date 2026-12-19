'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ComprobanteDetalle } from '../ComprobanteDetalle';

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

export default function EditarComprobantePage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();

  const [comprobante, setComprobante] = useState<Comprobante | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarComprobante();
  }, [id]);

  async function cargarComprobante() {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/internal/contabilidad/comprobantes/${id}`);
      if (res.ok) {
        const data = await res.json();
        setComprobante(data.comprobante);
      } else {
        router.push('/internal/contabilidad/comprobantes');
      }
    } catch (e) {
      console.error('Error cargando comprobante', e);
      router.push('/internal/contabilidad/comprobantes');
    } finally {
      setLoading(false);
    }
  }

  const handleClose = () => {
    router.push('/internal/contabilidad/comprobantes');
  };

  const handleSuccess = () => {
    cargarComprobante();
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-2xl font-bold text-blue-900 mb-4">Cargando comprobante...</h1>
        </div>
      </main>
    );
  }

  if (!comprobante) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-slate-600">Comprobante no encontrado</p>
          <button
            onClick={() => router.back()}
            className="mt-4 px-4 py-2 text-blue-600 bg-blue-100 hover:bg-blue-200 rounded"
          >
            Volver atrás
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => router.back()}
          className="mb-4 text-blue-700 hover:underline text-sm"
        >
          ← Volver atrás
        </button>
        <ComprobanteDetalle
          id={id}
          comprobante={comprobante}
          puedeEditar={true}
          onClose={handleClose}
        />
      </div>
    </main>
  );
}