import { BancoForm } from '@/components/banco-form';
import { fetchBanco } from '@/lib/api-client';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: 'Editar Banco',
    description: `Editar banco ${id}`,
  };
}

export default async function EditarBancoPage({ params }: Props) {
  const { id } = await params;

  try {
    const banco = await fetchBanco(id);
    return (
      <main className="mx-auto max-w-2xl px-4 py-6">
        <header className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Editar Banco</h1>
          <p className="mt-1 text-sm text-slate-500">
            Modifique los datos del banco: {banco.codigo} - {banco.nombre}
          </p>
        </header>
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="p-6">
            <BancoForm initialData={banco} />
          </div>
        </div>
        <div className="mt-4">
          <a
            href="/internal/bancos"
            className="text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            ← Volver a la lista de bancos
          </a>
        </div>
      </main>
    );
  } catch (error) {
    if (error instanceof Error && 'status' in error && error.status === 404) {
      notFound();
    }
    throw error;
  }
}