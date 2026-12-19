import Link from 'next/link';
import { PrestamoDetalle } from '../../../../components/prestamo-detalle';

export default async function PrestamoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="space-y-6">
      <PrestamoDetalle loanId={id} />
      <Link
        href="/internal/loans"
        className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
      >
        ← Volver a préstamos
      </Link>
    </div>
  );
}
