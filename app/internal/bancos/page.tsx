import { BancosList } from '@/components/bancos-list';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bancos',
  description: 'Gestión de bancos y cuentas bancarias',
};

export default function BancosPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bancos</h1>
        <p className="mt-1 text-sm text-slate-500">
          Administre los bancos con sus saldos y cuentas contables.
        </p>
      </header>
      <BancosList />
    </main>
  );
}