import Link from 'next/link';
import { PrestamoNuevo } from '../../../../components/prestamo-nuevo';

export default function NuevoPrestamoPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">
          Nueva solicitud de préstamo
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Valida disponible (80% de haberes menos bloqueado), antigüedad mínima y capacidad de
          descuento antes de crear la solicitud.
        </p>
      </div>
      <PrestamoNuevo />
      <Link
        href="/internal/loans"
        className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
      >
        ← Volver a préstamos
      </Link>
    </div>
  );
}
