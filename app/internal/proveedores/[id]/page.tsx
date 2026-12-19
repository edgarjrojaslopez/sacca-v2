import Link from 'next/link';
import { ProveedorDetalle } from '../../../../components/proveedor-detalle';

type ProveedorDetallePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProveedorDetallePage({ params }: ProveedorDetallePageProps) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Detalle del proveedor</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ficha completa del proveedor: identificación, perfil tributario, datos bancarios y
            últimas facturas.
          </p>
        </div>
        <Link
          href={`/internal/proveedores/${id}/editar`}
          className="inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Editar proveedor
        </Link>
      </div>
      <ProveedorDetalle id={id} />
      <div className="flex flex-wrap gap-4">
        <Link
          href="/internal/proveedores"
          className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
        >
          ← Volver a la lista de proveedores
        </Link>
        <Link
          href="/internal/cuentas-por-pagar"
          className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
        >
          Ver cuentas por pagar →
        </Link>
      </div>
    </div>
  );
}

