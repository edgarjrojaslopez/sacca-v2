import Link from 'next/link';

export default function SistemaPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Administración y Sistema</h1>
        <p className="mt-1 text-sm text-slate-500">
          Control de parámetros de la caja de ahorros, correlativos de documentos y mantenimiento de la base de datos.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Configuración de Caja</h2>
            <p className="text-sm text-slate-600 mb-4">
              Nombre de la institución, RIF, dirección, límites estatutarios y tasa de interés anual por defecto.
            </p>
          </div>
          <Link
            href="/internal/sistema/configuracion"
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ver configuración
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Numeración de Documentos</h2>
            <p className="text-sm text-slate-600 mb-4">
              Control de secuenciales y prefijos por tipo de documento oficial (comprobantes, recibos, etc.).
            </p>
          </div>
          <Link
            href="/internal/sistema/numeracion"
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ver numeración
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Mantenimiento de BD</h2>
            <p className="text-sm text-slate-600 mb-4">
              Reparación de integridad referencial, reindexación, limpieza de logs y registros de auditoría.
            </p>
          </div>
          <Link
            href="/internal/sistema/mantenimiento"
            className="inline-flex items-center justify-center rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Ver mantenimiento
          </Link>
        </div>
      </div>

      <Link href="/internal" className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline">
        ← Volver al panel principal
      </Link>
    </div>
  );
}
