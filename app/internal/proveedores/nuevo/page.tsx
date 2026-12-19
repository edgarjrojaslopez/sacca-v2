import Link from 'next/link';
import { ProveedorForm } from '../../../../components/proveedor-form';

export default function NuevoProveedorPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Nuevo Proveedor</h1>
        <p className="mt-1 text-sm text-slate-500">
          Alta de proveedor con identificación fiscal, perfil tributario, datos bancarios y
          parámetros contables para el control de cuentas por pagar y retenciones.
        </p>
      </div>
      <ProveedorForm />
      <Link
        href="/internal/proveedores"
        className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
      >
        ← Volver a la lista de proveedores
      </Link>
    </div>
  );
}
