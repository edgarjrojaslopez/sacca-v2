import Link from 'next/link';

export default function ContabilidadPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Módulo Contable y Financiero</h1>
        <p className="mt-1 text-sm text-slate-500">
          Plan Único de Cuentas (PUC SUDECA), emisión de comprobantes, asientos y libro diario.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Plan de Cuentas (PUC)</h2>
            <p className="text-sm text-slate-600 mb-4">
              Estructura jerárquica de cuentas contables reglamentadas por SUDECA.
            </p>
          </div>
          <Link
            href="/internal/contabilidad/cuentas"
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ver plan de cuentas
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Comprobantes Contables</h2>
            <p className="text-sm text-slate-600 mb-4">
              Emisión y contabilización de comprobantes de ingreso, egreso, ajuste y traslado.
            </p>
          </div>
          <Link
            href="/internal/contabilidad/comprobantes"
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ver comprobantes
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Libro Diario</h2>
            <p className="text-sm text-slate-600 mb-4">
              Registro cronológico de todos los asientos contabilizados y saldos en débito y crédito.
            </p>
          </div>
          <Link
            href="/internal/contabilidad/libro-diario"
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ver libro diario
          </Link>
        </div>
      </div>

      <Link href="/internal" className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline">
        ← Volver al panel principal
      </Link>
    </div>
  );
}
