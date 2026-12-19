import Link from 'next/link';

export default function NuevaCuentaPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-blue-900">Nueva Cuenta Contable</h1>
          <p className="mt-2 text-slate-600">
            Agregue una cuenta al plan de cuentas de la caja de ahorros.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">Datos de la cuenta</h2>
          <p className="mt-2 text-slate-600">
            Pendiente de integración con el formulario de creación de cuenta contable.
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <Link
            href="/internal/contabilidad/cuentas"
            className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Cancelar
          </Link>
        </div>

        <Link href="/internal/contabilidad" className="mt-6 inline-block text-blue-700 underline">
          Volver a contabilidad
        </Link>
      </div>
    </main>
  );
}
