import { SocioDetalle } from '@/components/socio-detalle';
import { Metadata } from 'next';

export const metadata: Metadata = { title: 'Ficha del socio' };

export default async function SocioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <SocioDetalle socioId={id} />
    </main>
  );
}
