'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchProveedor, type ProveedorDetalle } from '../lib/api-client';
import { describirBanco } from '../lib/bancos';

const ESTADO_FACTURA: Record<string, string> = {
  PENDIENTE: 'bg-amber-100 text-amber-800',
  PARCIAL: 'bg-blue-100 text-blue-800',
  PAGADA: 'bg-emerald-100 text-emerald-800',
  ANULADA: 'bg-rose-100 text-rose-800',
  VENCIDA: 'bg-red-100 text-red-800',
};

const ESTADO_LABELS: Record<string, string> = {
  ACTIVO: 'Activo',
  INACTIVO: 'Inactivo',
  SUSPENDIDO: 'Bloqueado',
};

const MONEDA_LABELS: Record<string, string> = {
  VES: 'Bolívares (VES)',
  USD: 'Dólares (USD)',
  MULTIMONEDA: 'Multimoneda',
};

function dash(value: string | null | undefined) {
  return value && value.trim() !== '' ? value : '—';
}

function Item({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={`mt-0.5 text-sm text-slate-800 ${mono ? 'font-mono tabular-nums' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-blue-950">{title}</h2>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

export function ProveedorDetalle({ id }: { id: string }) {
  const { data: proveedor, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['proveedor', id],
    queryFn: () => fetchProveedor(id),
  });

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
        <p className="text-sm text-slate-500">Cargando proveedor...</p>
      </div>
    );
  }

  if (isError || !proveedor) {
    const es404 = (error as { status?: number } | undefined)?.status === 404;
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p>
          {es404
            ? 'El proveedor solicitado no existe.'
            : error instanceof Error && error.message
              ? error.message
              : 'No se pudo cargar el proveedor.'}
        </p>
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

  return (
    <DetalleProveedor proveedor={proveedor} />
  );
}

function DetalleProveedor({ proveedor }: { proveedor: ProveedorDetalle }) {
  const tieneFacturas = proveedor.facturas.length > 0;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{proveedor.nombre}</h2>
            <p className="font-mono text-sm tabular-nums text-slate-500">{proveedor.rif}</p>
          </div>
          <span className="self-start rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            {ESTADO_LABELS[proveedor.status] ?? proveedor.status}
          </span>
        </div>
      </div>

      <Section title="1 · Identificación legal y fiscal">
        <Item label="RIF" value={proveedor.rif} mono />
        <Item label="Razón social" value={dash(proveedor.nombre)} />
        <Item label="Dirección fiscal" value={dash(proveedor.direccion)} />
        <Item label="Teléfono" value={dash(proveedor.telefono)} />
        <Item label="Correo electrónico" value={dash(proveedor.email)} />
        <Item label="Contacto" value={dash(proveedor.contacto)} />
      </Section>

      <Section title="2 · Perfil tributario">
        <Item label="Tipo de persona" value={dash(proveedor.tipoPersona)} />
        <Item label="Condición ante el IVA" value={dash(proveedor.condicionIva)} />
        <Item
          label="Retención de IVA"
          value={
            proveedor.retencionIva !== null && proveedor.retencionIva !== undefined
              ? `${proveedor.retencionIva}%`
              : '—'
          }
          mono
        />
        <Item label="Agente de retención" value={proveedor.agenteRetencion ? 'Sí' : 'No'} />
        <Item
          label="Sujeto a retención de ISLR"
          value={proveedor.sujetoRetencionIsler ? 'Sí' : 'No'}
        />
        <Item label="Código de actividad" value={dash(proveedor.codigoActividad)} />
        <Item label="Código municipal (patente)" value={dash(proveedor.codigoMunicipal)} />
      </Section>

      <Section title="3 · Datos bancarios y financieros">
        <Item
          label="Moneda de operación"
          value={MONEDA_LABELS[proveedor.monedaOperacion] ?? proveedor.monedaOperacion}
        />
        <Item
          label="Banco / N° de cuenta"
          value={
            proveedor.banco ? (
              <span>
                {describirBanco(proveedor.banco)}
                {proveedor.numeroCuenta && (
                  <span className="block font-mono text-xs tabular-nums text-slate-500">
                    {proveedor.numeroCuenta} · {proveedor.tipoCuenta}
                  </span>
                )}
              </span>
            ) : (
              '—'
            )
          }
        />
        <Item label="Titular de la cuenta" value={dash(proveedor.titularCuenta)} />
        <Item label="RIF / C.I. del titular" value={dash(proveedor.documentoTitular)} />
        <Item
          label="Pago móvil"
          value={
            proveedor.pagoMovilBanco || proveedor.pagoMovilTelefono ? (
              <span>
                {describirBanco(proveedor.pagoMovilBanco)}
                {proveedor.pagoMovilTelefono && (
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {' '}
                    {proveedor.pagoMovilTelefono}
                  </span>
                )}
                {proveedor.pagoMovilDocumento && (
                  <span className="block text-xs text-slate-500">
                    Documento: {proveedor.pagoMovilDocumento}
                  </span>
                )}
              </span>
            ) : (
              '—'
            )
          }
        />
        <Item label="Cuenta custodia (divisas)" value={dash(proveedor.cuentaCustodia)} />
        <Item label="Zelle" value={dash(proveedor.zelle)} />
        <Item label="ACH / Wire internacional" value={dash(proveedor.wireInternacional)} />
        <Item label="Billetera digital" value={dash(proveedor.billeteraDigital)} />
      </Section>

      <Section title="4 · Parámetros contables y comerciales">
        <Item
          label="Cuenta contable asociada"
          value={
            proveedor.cuentaContable ? (
              <span>
                {proveedor.cuentaContable.codigo} — {proveedor.cuentaContable.nombre}
              </span>
            ) : (
              'Sin cuenta asociada'
            )
          }
        />
        <Item
          label="Condición de pago"
          value={proveedor.diasCredito === 0 ? 'Contado' : `Crédito a ${proveedor.diasCredito} días`}
        />
        <Item
          label="Vencimiento del RIF"
          value={
            proveedor.fechaVencimientoRif
              ? new Date(proveedor.fechaVencimientoRif).toLocaleDateString('es-VE')
              : '—'
          }
        />
        <Item
          label="Registrado el"
          value={new Date(proveedor.fechaRegistro).toLocaleDateString('es-VE')}
        />
      </Section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-blue-950">
          Últimos documentos registrados
        </h2>
        {!tieneFacturas ? (
          <p className="text-sm text-slate-500">
            Este proveedor aún no tiene documentos (facturas, NC o ND).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2">Documento</th>
                  <th scope="col" className="px-3 py-2">Fecha</th>
                  <th scope="col" className="px-3 py-2">Vencimiento</th>
                  <th scope="col" className="px-3 py-2 text-right">Monto (VES)</th>
                  <th scope="col" className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proveedor.facturas.map((factura) => (
                  <tr key={factura.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {factura.tipoDocumento &&
                        factura.tipoDocumento !== 'FACTURA' && (
                          <span className="mr-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            {factura.tipoDocumento === 'NOTA_CREDITO' ? 'NC' : 'ND'}
                          </span>
                        )}
                      {factura.numeroFactura}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {new Date(factura.fecha).toLocaleDateString('es-VE')}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {new Date(factura.fechaVencimiento).toLocaleDateString('es-VE')}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums text-slate-800">
                      {factura.montoVes.toLocaleString('es-VE', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4,
                      })}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          ESTADO_FACTURA[factura.estado] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {factura.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
