'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  fetchProveedor,
  type ProveedorDetalle,
} from '../lib/api-client';
import { codigoDeBanco } from '../lib/bancos';
import { ProveedorForm, type ProveedorFormValues } from './proveedor-form';

export function ProveedorEditView({ id }: { id: string }) {
  const { data: proveedor, isLoading, isError, refetch } = useQuery({
    queryKey: ['proveedor', id],
    queryFn: () => fetchProveedor(id),
  });

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-64 animate-pulse rounded-lg bg-slate-100" />
        <p className="text-sm text-slate-500">Cargando proveedor...</p>
      </div>
    );
  }

  if (isError || !proveedor) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p>No se pudo cargar el proveedor para editarlo.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 inline-flex items-center rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const values: ProveedorFormValues = toFormValues(proveedor);

  return (
    <div className="space-y-6">
      <ProveedorForm values={values} providerId={id} />
      <Link
        href="/internal/proveedores"
        className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline"
      >
        ← Volver a la lista de proveedores
      </Link>
    </div>
  );
}

function toFormValues(p: ProveedorDetalle): ProveedorFormValues {
  // Los campos de banco pueden contener un código del catálogo o un nombre
  // legado escrito a mano; se normalizan al código para el selector.
  const banco = codigoDeBanco(p.banco) ?? p.banco ?? null;
  const pagoMovilBanco = codigoDeBanco(p.pagoMovilBanco) ?? p.pagoMovilBanco ?? null;
  return {
    rif: p.rif,
    nombre: p.nombre,
    direccion: p.direccion,
    telefono: p.telefono,
    email: p.email,
    contacto: p.contacto,
    tipoPersona: p.tipoPersona,
    condicionIva: p.condicionIva,
    retencionIva: p.retencionIva,
    agenteRetencion: p.agenteRetencion,
    sujetoRetencionIsler: p.sujetoRetencionIsler,
    codigoActividad: p.codigoActividad,
    codigoMunicipal: p.codigoMunicipal,
    monedaOperacion: p.monedaOperacion,
    banco,
    numeroCuenta: p.numeroCuenta,
    tipoCuenta: p.tipoCuenta,
    titularCuenta: p.titularCuenta,
    documentoTitular: p.documentoTitular,
    pagoMovilBanco,
    pagoMovilTelefono: p.pagoMovilTelefono,
    pagoMovilDocumento: p.pagoMovilDocumento,
    cuentaCustodia: p.cuentaCustodia,
    zelle: p.zelle,
    wireInternacional: p.wireInternacional,
    billeteraDigital: p.billeteraDigital,
    cuentaContableId: p.cuentaContable?.id ?? null,
    diasCredito: p.diasCredito,
    fechaVencimientoRif: p.fechaVencimientoRif ? p.fechaVencimientoRif.slice(0, 10) : null,
    status: p.status,
  };
}
