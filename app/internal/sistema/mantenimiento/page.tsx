import Link from 'next/link';

export default function MantenimientoPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Mantenimiento de Base de Datos</h1>
            <p className="mt-2 text-slate-600">
              Herramientas de reparación, integridad y operaciones de base de datos.
            </p>
          </div>
          <Link
            href="/internal/sistema"
            className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Volver a sistema
          </Link>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">Operaciones de mantenimiento</h2>
          <p className="mt-2 text-slate-600">
            Pendiente de integración con la API de mantenimiento de BD.
          </p>
        </div>
      </div>
    </main>
  );
}
