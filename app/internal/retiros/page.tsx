import Link from 'next/link';
import { RetirosList } from '../../../components/retiros-list';

export default function InternalRetirosPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Retiros de haberes</h1>
        <p className="mt-1 text-sm text-slate-500">
          Retiro parcial sobre el disponible (80% de haberes menos bloqueado) y liquidación
          total cruzando la deuda de préstamos. Todo queda en el ledger inmutable.
        </p>
      </div>
      <div>
        <RetirosList />
      </div>
      <Link href="/internal" className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline">
        ← Volver al panel principal
      </Link>
    </div>
  );
}
