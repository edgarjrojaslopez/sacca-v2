import Link from 'next/link';
import { ProveedorEditView } from '../../../../../components/proveedor-edit-view';

type EditarProveedorPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarProveedorPage({ params }: EditarProveedorPageProps) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">
            Editar Proveedor
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Actualice la ficha del proveedor: identificación fiscal, perfil tributario, datos
            bancarios y parámetros contables.
          </p>
        </div>
        <Link
          href={`/internal/proveedores/${id}`}
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Ver ficha
        </Link>
      </div>
      <ProveedorEditView id={id} />
    </div>
  );
}
