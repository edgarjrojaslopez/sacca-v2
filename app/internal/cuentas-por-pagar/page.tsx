import Link from 'next/link';
import { CuentasPorPagarDisplay } from '../../../components/cuentas-por-pagar-display';
import { CxpNuevoDocumento } from '../../../components/cxp-nuevo-documento';

export default function CuentasPorPagarPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Cuentas por Pagar</h1>
          <p className="mt-1 text-sm text-slate-500">
            Compromisos de pago de la caja con proveedores, seguimiento de vencimientos y
            historial de pagos.
          </p>
        </div>
        <CxpNuevoDocumento />
      </div>
      <div>
        <CuentasPorPagarDisplay />
      </div>
      <div className="flex flex-wrap gap-4">
        <Link
          href="/internal/proveedores"
          className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
        >
          ← Volver a proveedores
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
