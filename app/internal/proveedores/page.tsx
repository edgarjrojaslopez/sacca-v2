import Link from 'next/link';
import { ProveedoresList } from '../../../components/proveedores-list';

export default function ProveedoresPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Proveedores</h1>
          <p className="mt-1 text-sm text-slate-500">
            Gestión de proveedores, cuentas por pagar, retenciones y datos bancarios de la caja.
          </p>
        </div>
        <Link
          href="/internal/proveedores/nuevo"
          className="inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Nuevo proveedor
        </Link>
      </div>
      <ProveedoresList />
      <div className="flex flex-wrap gap-4">
        <Link
          href="/internal/cuentas-por-pagar"
          className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
        >
          Ver cuentas por pagar →
        </Link>
        <Link
          href="/internal"
          className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
        >
          Volver al panel principal
        </Link>
      </div>
    </div>
  );
}
