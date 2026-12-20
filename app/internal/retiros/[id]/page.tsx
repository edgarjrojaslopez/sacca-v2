import Link from 'next/link';
import { RetiroDetalle } from '../../../../components/retiro-detalle';

export default async function RetiroDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="space-y-6">
      <RetiroDetalle withdrawalId={id} />
      <Link
        href="/internal/retiros"
        className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
      >
        ← Volver a retiros
      </Link>
    </div>
  );
}
