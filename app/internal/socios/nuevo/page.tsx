import { SocioForm, emptySocio } from '@/components/socio-form';
import { Metadata } from 'next';

export const metadata: Metadata = { title: 'Nuevo socio' };

export default function NuevoSocioPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Nuevo socio</h1>
        <p className="mt-1 text-sm text-slate-500">
          Alta del asociado y su cuenta de haberes en cero.
        </p>
      </header>
      <SocioForm initial={emptySocio} />
    </main>
  );
}
