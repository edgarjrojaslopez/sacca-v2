import Link from 'next/link';
import { RetiroNuevo } from '../../../../components/retiro-nuevo';

export default function NuevoRetiroPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">
          Nueva solicitud de retiro
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Simula disponible, cubetas y reglas antes de crear la solicitud. El descuento va
          voluntario → socio → patronal.
        </p>
      </div>
      <RetiroNuevo />
      <Link
        href="/internal/retiros"
        className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
      >
        ← Volver a retiros
      </Link>
    </div>
  );
}
