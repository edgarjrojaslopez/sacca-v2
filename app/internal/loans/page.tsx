import Link from 'next/link';
import { LoansDisplay } from '../../../components/loans-display';

export default function InternalLoansPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Cartera de Préstamos</h1>
        <p className="mt-1 text-sm text-slate-500">
          Supervisión de préstamos vigentes, estado de cuotas y cálculo de amortización para la caja.
        </p>
      </div>
      <div>
        <LoansDisplay />
      </div>
      <Link href="/internal" className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline">
        ← Volver al panel principal
      </Link>
    </div>
  );
}
