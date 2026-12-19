import { SociosList } from '@/components/socios-list';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Socios',
  description: 'Socios y haberes de la caja de ahorros',
};

export default function SociosPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Socios</h1>
        <p className="mt-1 text-sm text-slate-500">
          Asociados de la caja, sus aportes y haberes derivados del ledger inmutable.
        </p>
      </header>
      <SociosList />
    </main>
  );
}
