import { BancoForm } from '@/components/banco-form';
import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nuevo Banco',
  description: 'Crear nuevo banco',
};

export default function NuevoBancoPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Crear Banco</h1>
        <p className="mt-1 text-sm text-slate-500">
          Complete los datos del nuevo banco.
        </p>
      </header>
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="p-6">
          <BancoForm />
        </div>
      </div>
      <div className="mt-4">
        <Link
          href="/internal/bancos"
          className="text-sm font-medium text-blue-700 hover:text-blue-800"
        >
          ← Volver a la lista de bancos
        </Link>
      </div>
    </main>
  );
}