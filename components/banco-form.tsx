'use client';

import { createBanco, updateBanco, fetchCuentasContables, type Banco } from '@/lib/api-client';
import { useForm } from 'react-hook-form';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import Link from 'next/link';

const createBancoSchema = z.object({
  codigo: z.string().length(4, 'El código debe tener 4 dígitos'),
  nombre: z.string().min(1, 'El nombre es requerido'),
  rif: z.string().optional(),
  tipo: z.string().optional(),
  activo: z.boolean().optional(),
  cuentaContableId: z.string().optional(),
  saldoActualVes: z.number().optional(),
  saldoActualUsd: z.number().optional(),
});

type CreateBancoFormData = z.infer<typeof createBancoSchema>;

interface BancoFormProps {
  initialData?: Banco | null;
}

export function BancoForm({ initialData }: BancoFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isEditing = pathname.includes('/editar');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateBancoFormData>({
    defaultValues: {
      activo: true,
      saldoActualVes: initialData?.saldoActualVes ?? 0,
      saldoActualUsd: initialData?.saldoActualUsd ?? 0,
      codigo: initialData?.codigo ?? '',
      nombre: initialData?.nombre ?? '',
      rif: initialData?.rif ?? undefined,
      tipo: initialData?.tipo ?? undefined,
      cuentaContableId: initialData?.cuentaContable?.id ?? undefined,
    },
  });

  const { data: cuentasData, isLoading: isLoadingCuentas } = useQuery({
    queryKey: ['cuentas-contables'],
    queryFn: fetchCuentasContables,
  });

  const onSubmit = async (data: CreateBancoFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (isEditing && initialData) {
        await updateBanco(initialData.id, {
          codigo: data.codigo,
          nombre: data.nombre,
          rif: data.rif || undefined,
          tipo: data.tipo || undefined,
          activo: data.activo,
          cuentaContableId: data.cuentaContableId || undefined,
          saldoActualVes: data.saldoActualVes ?? 0,
          saldoActualUsd: data.saldoActualUsd ?? 0,
        });
      } else {
        await createBanco({
          codigo: data.codigo,
          nombre: data.nombre,
          rif: data.rif || undefined,
          tipo: data.tipo || undefined,
          activo: data.activo,
          cuentaContableId: data.cuentaContableId || undefined,
          saldoActualVes: data.saldoActualVes ?? 0,
          saldoActualUsd: data.saldoActualUsd ?? 0,
        });
      }

      reset();
      router.push('/internal/bancos');
      router.refresh();
    } catch (error: unknown) {
      if (error instanceof Error) {
        setSubmitError(error.message);
      } else {
        setSubmitError(isEditing ? 'Error inesperado al actualizar el banco' : 'Error inesperado al crear el banco');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {submitError && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="codigo"
            className="text-xs font-medium uppercase tracking-wide text-slate-700"
          >
            Código del Banco
          </label>
          <input
            id="codigo"
            {...register('codigo')}
            type="text"
            inputMode="numeric"
            maxLength={4}
            placeholder="0123"
            disabled={isEditing}
            className={`mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm ${
              errors.codigo
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500'
                : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
            } focus:outline-none ${isEditing ? 'bg-slate-100 cursor-not-allowed' : ''}`}
          />
          {errors.codigo && (
            <p className="mt-1 text-xs text-rose-600">{errors.codigo.message}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Código de 4 dígitos del Banco (BCV)
          </p>
        </div>

        <div>
          <label
            htmlFor="nombre"
            className="text-xs font-medium uppercase tracking-wide text-slate-700"
          >
            Nombre del Banco
          </label>
          <input
            id="nombre"
            {...register('nombre')}
            type="text"
            placeholder="Nombre del banco"
            className={`mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm ${
              errors.nombre
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500'
                : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
            } focus:outline-none`}
          />
          {errors.nombre && (
            <p className="mt-1 text-xs text-rose-600">{errors.nombre.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="rif"
            className="text-xs font-medium uppercase tracking-wide text-slate-700"
          >
            RIF
          </label>
          <input
            id="rif"
            {...register('rif')}
            type="text"
            placeholder="V-12345678-6"
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="tipo"
            className="text-xs font-medium uppercase tracking-wide text-slate-700"
          >
            Tipo
          </label>
          <select
            id="tipo"
            {...register('tipo')}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
          >
            <option value="">Seleccionar tipo...</option>
            <option value="Banco Universal">Banco Universal</option>
            <option value="Banco de Estado">Banco de Estado</option>
            <option value="Banco Comercial">Banco Comercial</option>
            <option value="Banco Cooperativo">Banco Cooperativo</option>
            <option value="Banca Múltiple">Banca Múltiple</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="cuentaContableId"
          className="text-xs font-medium uppercase tracking-wide text-slate-700"
        >
          Cuenta Contable
        </label>
        {isLoadingCuentas ? (
          <div className="mt-1">
            <select
              id="cuentaContableId"
              disabled
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm"
            >
              <option>Cargando cuentas...</option>
            </select>
          </div>
        ) : (
          <select
            id="cuentaContableId"
            {...register('cuentaContableId')}
            value={watch('cuentaContableId') ?? ''}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
          >
            <option value="">Seleccionar cuenta contable...</option>
            {cuentasData?.cuentas?.map((cuenta) => (
              <option key={cuenta.id} value={cuenta.id}>
                {cuenta.codigo} - {cuenta.nombre}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="saldoActualVes"
            className="text-xs font-medium uppercase tracking-wide text-slate-700"
          >
            Saldo Actual (Bs.)
          </label>
          <input
            id="saldoActualVes"
            {...register('saldoActualVes', { valueAsNumber: true })}
            type="number"
            step="0.01"
            defaultValue={0}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="saldoActualUsd"
            className="text-xs font-medium uppercase tracking-wide text-slate-700"
          >
            Saldo Actual (USD)
          </label>
          <input
            id="saldoActualUsd"
            {...register('saldoActualUsd', { valueAsNumber: true })}
            type="number"
            step="0.01"
            defaultValue={0}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-start">
        <div className="flex h-5 items-center">
          <input
            id="activo"
            {...register('activo')}
            type="checkbox"
            defaultChecked
            className="h-4 w-4 rounded-bordered border-slate-300 text-blue-600 focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div className="ml-3">
          <label htmlFor="activo" className="text-sm font-medium text-slate-700">
            Activo
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Link
          href="/internal/bancos"
          className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (isEditing ? 'Actualizando...' : 'Creando...') : isEditing ? 'Actualizar Banco' : 'Crear Banco'}
        </button>
      </div>
    </form>
  );
}