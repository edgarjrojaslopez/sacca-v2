import { z } from 'zod';

export const balanceResponseSchema = z.object({
  memberId: z.string(),
  memberContributionVes: z.coerce.number(),
  employerContributionVes: z.coerce.number(),
  voluntarySavingsVes: z.coerce.number(),
  dividendsVes: z.coerce.number(),
  blockedAmountVes: z.coerce.number(),
  totalVes: z.coerce.number().optional(),
  availableVes: z.coerce.number().optional(),
});

export const ledgerResponseSchema = z.object({
  memberId: z.string(),
  transactions: z.array(
    z.object({
      id: z.string().optional(),
      transactionType: z.string(),
      amountVes: z.coerce.number(),
      transactionDate: z.string().optional(),
      description: z.string().nullable().optional(),
    }),
  ),
});

export const exchangeRateSchema = z.object({
  currencyPair: z.string(),
  rate: z.number(),
  source: z.string(),
  effectiveDate: z.string(),
});

export async function fetchBalance(memberId: string) {
  const response = await fetch(
    `/api/v1/internal/savings/${encodeURIComponent(memberId)}/balance`,
    { cache: 'no-store' },
  );
  if (!response.ok) {
    throw new Error(`Balance request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return balanceResponseSchema.parse(data);
}

export async function fetchLedger(memberId: string) {
  const response = await fetch(
    `/api/v1/internal/savings/${encodeURIComponent(memberId)}/ledger`,
    { cache: 'no-store' },
  );
  if (!response.ok) {
    throw new Error(`Ledger request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return ledgerResponseSchema.parse(data);
}

export async function fetchLatestExchangeRate() {
  const response = await fetch('/api/v1/internal/exchange-rates/latest', {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Exchange rate request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return exchangeRateSchema.parse(data);
}

export const createExchangeRateSchema = z.object({
  currencyPair: z.string(),
  rate: z.number(),
  source: z.string(),
  effectiveDate: z.string(),
});

export async function createExchangeRate(data: {
  rate: number;
  source: string;
  effectiveDate: string;
}) {
  const response = await fetch('/api/v1/internal/exchange-rates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(`Create exchange rate request failed with status ${response.status}`);
  }
  const responseData: unknown = await response.json();
  return createExchangeRateSchema.parse(responseData);
}

export const loanSummarySchema = z.object({
  id: z.string(),
  memberId: z.string(),
  memberName: z.string().nullable(),
  memberCedula: z.string().nullable(),
  loanTypeName: z.string().nullable(),
  principalVes: z.string(),
  interestRate: z.string(),
  termCount: z.number(),
  frequency: z.string(),
  status: z.string(),
  paymentVes: z.string().nullable(),
  outstandingPrincipalVes: z.string(),
  outstandingTotalVes: z.string(),
  installmentsTotal: z.number(),
  installmentsPaid: z.number(),
  installmentsOverdue: z.number(),
  maxDaysOverdue: z.number(),
  disbursedAt: z.string().nullable(),
});

export const loansResponseSchema = z.object({
  loans: z.array(loanSummarySchema),
});

export async function fetchLoans() {
  const response = await fetch('/api/v1/internal/loans', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Loans request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return loansResponseSchema.parse(data);
}

export const pagoProveedorSchema = z.object({
  id: z.string(),
  monto: z.coerce.number(),
  fecha: z.string(),
  tipoComprobante: z.string(),
  referencia: z.string().nullable(),
  comprobante: z.string().nullable(),
});

export const cuentaPorPagarSchema = z.object({
  id: z.string(),
  facturaId: z.string(),
  montoPendiente: z.coerce.number(),
  montoPagado: z.coerce.number(),
  fechaPagoProgramado: z.string().nullable(),
  estado: z.string(),
  creadoEn: z.string(),
  actualizadoEn: z.string().nullable(),
  factura: z.object({
    id: z.string(),
    tipoDocumento: z.string().optional(),
    numeroFactura: z.string(),
    fecha: z.string(),
    fechaVencimiento: z.string(),
    montoVes: z.coerce.number(),
    montoUsd: z.coerce.number().nullable().optional(),
    estado: z.string(),
    descripcion: z.string().nullable(),
    referencia: z.string().nullable(),
    proveedor: z.object({
      id: z.string(),
      rif: z.string(),
      nombre: z.string(),
    }),
  }),
  pagos: z.array(pagoProveedorSchema),
});

export const cuentasPorPagarResponseSchema = z.object({
  cuentas: z.array(cuentaPorPagarSchema),
});

export type CuentaPorPagar = z.infer<typeof cuentaPorPagarSchema>;
export type PagoProveedor = z.infer<typeof pagoProveedorSchema>;

export async function fetchCuentasPorPagar() {
  const response = await fetch('/api/v1/internal/cuentas-por-pagar', {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Cuentas por pagar request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return cuentasPorPagarResponseSchema.parse(data);
}

export const cuentaContableSchema = z.object({
  id: z.string(),
  codigo: z.string(),
  nombre: z.string(),
  clase: z.string(),
  naturaleza: z.string(),
  nivel: z.number(),
  activo: z.boolean().optional(),
});

export const cuentasContablesResponseSchema = z.object({
  cuentas: z.array(cuentaContableSchema),
});

export type CuentaContable = z.infer<typeof cuentaContableSchema>;

export async function fetchCuentasContables() {
  const response = await fetch('/api/v1/internal/contabilidad/cuentas', {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Cuentas contables request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return cuentasContablesResponseSchema.parse(data);
}

export const proveedorResponseSchema = z.object({
  id: z.string(),
  rif: z.string(),
  nombre: z.string(),
});

export type CreateProveedorInput = {
  rif: string;
  nombre: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  tipoPersona?: string;
  condicionIva?: string;
  retencionIva?: number;
  agenteRetencion?: boolean;
  sujetoRetencionIsler?: boolean;
  codigoActividad?: string;
  codigoMunicipal?: string;
  monedaOperacion?: string;
  banco?: string;
  numeroCuenta?: string;
  tipoCuenta?: string;
  titularCuenta?: string;
  documentoTitular?: string;
  pagoMovilBanco?: string;
  pagoMovilTelefono?: string;
  pagoMovilDocumento?: string;
  cuentaCustodia?: string;
  zelle?: string;
  wireInternacional?: string;
  billeteraDigital?: string;
  cuentaContableId?: string;
  diasCredito?: number;
  fechaVencimientoRif?: string;
  status?: string;
};

export interface UpdateProveedorInput {
  rif?: string;
  nombre?: string;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  status?: string;
  tipoPersona?: string;
  condicionIva?: string;
  retencionIva?: number | null;
  agenteRetencion?: boolean;
  sujetoRetencionIsler?: boolean;
  codigoActividad?: string | null;
  codigoMunicipal?: string | null;
  monedaOperacion?: string;
  banco?: string | null;
  numeroCuenta?: string | null;
  tipoCuenta?: string;
  titularCuenta?: string | null;
  documentoTitular?: string | null;
  pagoMovilBanco?: string | null;
  pagoMovilTelefono?: string | null;
  pagoMovilDocumento?: string | null;
  cuentaCustodia?: string | null;
  zelle?: string | null;
  wireInternacional?: string | null;
  billeteraDigital?: string | null;
  cuentaContableId?: string | null;
  diasCredito?: number;
  fechaVencimientoRif?: string | null;
  contacto?: string | null;
}

export async function createProveedor(data: CreateProveedorInput) {
  const response = await fetch('/api/v1/internal/proveedores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `No se pudo crear el proveedor (HTTP ${response.status})`;
    const err = new Error(message) as Error & {
      status?: number;
      details?: unknown;
    };
    err.status = response.status;
    err.details = body;
    throw err;
  }
  const parsed: unknown = body;
  return {
    proveedor: z.object({ id: z.string(), rif: z.string(), nombre: z.string() }).parse(
      (parsed as { proveedor: unknown }).proveedor ?? parsed,
    ),
  };
}

export const proveedorSchema = z.object({
  id: z.string(),
  rif: z.string(),
  nombre: z.string(),
  contacto: z.string().nullable(),
  telefono: z.string().nullable(),
  email: z.string().nullable(),
  direccion: z.string().nullable(),
  status: z.string(),
  tipoPersona: z.string(),
  condicionIva: z.string(),
  retencionIva: z.coerce.number().nullable(),
  agenteRetencion: z.boolean(),
  sujetoRetencionIsler: z.boolean(),
  monedaOperacion: z.string(),
  banco: z.string().nullable(),
  numeroCuenta: z.string().nullable(),
  diasCredito: z.number(),
  fechaVencimientoRif: z.string().nullable(),
  _count: z.object({ facturas: z.number() }),
});

export const proveedoresResponseSchema = z.object({
  proveedores: z.array(proveedorSchema),
});

export type Proveedor = z.infer<typeof proveedorSchema>;

export async function fetchProveedores() {
  const response = await fetch('/api/v1/internal/proveedores', {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Proveedores request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return proveedoresResponseSchema.parse(data);
}

export const proveedorDetalleSchema = z.object({
  id: z.string(),
  rif: z.string(),
  nombre: z.string(),
  contacto: z.string().nullable(),
  telefono: z.string().nullable(),
  email: z.string().nullable(),
  direccion: z.string().nullable(),
  status: z.string(),
  tipoPersona: z.string(),
  condicionIva: z.string(),
  retencionIva: z.coerce.number().nullable(),
  agenteRetencion: z.boolean(),
  sujetoRetencionIsler: z.boolean(),
  codigoActividad: z.string().nullable(),
  codigoMunicipal: z.string().nullable(),
  monedaOperacion: z.string(),
  banco: z.string().nullable(),
  numeroCuenta: z.string().nullable(),
  tipoCuenta: z.string(),
  titularCuenta: z.string().nullable(),
  documentoTitular: z.string().nullable(),
  pagoMovilBanco: z.string().nullable(),
  pagoMovilTelefono: z.string().nullable(),
  pagoMovilDocumento: z.string().nullable(),
  cuentaCustodia: z.string().nullable(),
  zelle: z.string().nullable(),
  wireInternacional: z.string().nullable(),
  billeteraDigital: z.string().nullable(),
  cuentaContable: z
    .object({ id: z.string(), codigo: z.string(), nombre: z.string() })
    .nullable()
    .optional(),
  diasCredito: z.number(),
  fechaVencimientoRif: z.string().nullable(),
  fechaRegistro: z.string(),
  facturas: z.array(
    z.object({
      id: z.string(),
      tipoDocumento: z.string().optional(),
      numeroFactura: z.string(),
      fecha: z.string(),
      fechaVencimiento: z.string(),
      montoVes: z.coerce.number(),
      montoUsd: z.coerce.number().nullable(),
      tasaAplicada: z.coerce.number().nullable(),
      estado: z.string(),
      descripcion: z.string().nullable(),
      referencia: z.string().nullable(),
    }),
  ),
});

export type ProveedorDetalle = z.infer<typeof proveedorDetalleSchema>;

export async function fetchProveedor(id: string) {
  const response = await fetch(
    `/api/v1/internal/proveedores/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => ({}));
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Proveedor request failed with status ${response.status}`;
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  const data: unknown = await response.json();
  return proveedorDetalleSchema.parse((data as { proveedor: unknown }).proveedor);
}

export async function updateProveedor(id: string, data: UpdateProveedorInput) {
  const response = await fetch(
    `/api/v1/internal/proveedores/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
  );
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `No se pudo actualizar el proveedor (HTTP ${response.status})`;
    const err = new Error(message) as Error & { status?: number; details?: unknown };
    err.status = response.status;
    err.details = body;
    throw err;
  }
  return {
    proveedor: proveedorDetalleSchema.parse((body as { proveedor: unknown }).proveedor),
  };
}

export interface CreateFacturaInput {
  proveedorId: string;
  tipoDocumento: 'FACTURA' | 'NOTA_CREDITO' | 'NOTA_DEBITO';
  numeroFactura: string;
  fecha: string;
  fechaVencimiento: string;
  montoVes: number;
  montoUsd?: number;
  tasaAplicada?: number;
  descripcion?: string;
  referencia?: string;
}

export async function crearFacturaProveedor(data: CreateFacturaInput) {
  const response = await fetch('/api/v1/internal/facturas-proveedor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `No se pudo registrar el documento (HTTP ${response.status})`;
    const err = new Error(message) as Error & { status?: number; details?: unknown };
    err.status = response.status;
    err.details = body;
    throw err;
  }
  return {
    factura: z.object({ id: z.string(), numeroFactura: z.string(), tipoDocumento: z.string() }).parse(
      (body as { factura: unknown }).factura,
    ),
  };
}

// ============================================================================
// BANCOS
// ============================================================================

export const bancoSchema = z.object({
  id: z.string(),
  codigo: z.string(),
  nombre: z.string(),
  rif: z.string().nullable(),
  tipo: z.string().nullable(),
  activo: z.boolean(),
  cuentaContable: z
    .object({ id: z.string(), codigo: z.string(), nombre: z.string() })
    .nullable()
    .optional(),
  saldoActualVes: z.number(),
  saldoActualUsd: z.number().nullable(),
});

export const bancosResponseSchema = z.object({
  bancos: z.array(bancoSchema),
});

export type Banco = z.infer<typeof bancoSchema>;

export async function fetchBancos() {
  const response = await fetch('/api/v1/internal/bancos', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Bancos request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  return bancosResponseSchema.parse(data);
}

export async function fetchBanco(id: string) {
  const response = await fetch(`/api/v1/internal/bancos/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => ({}));
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Banco request failed with status ${response.status}`;
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  const data: unknown = await response.json();
  return bancoSchema.parse((data as { banco: unknown }).banco);
}

export type CreateBancoInput = {
  codigo: string;
  nombre: string;
  rif?: string;
  tipo?: string;
  activo?: boolean;
  cuentaContableId?: string | null;
  saldoActualVes?: number;
  saldoActualUsd?: number;
};

export async function createBanco(data: CreateBancoInput) {
  const response = await fetch('/api/v1/internal/bancos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `No se pudo crear el banco (HTTP ${response.status})`;
    const err = new Error(message) as Error & { status?: number; details?: unknown };
    err.status = response.status;
    err.details = body;
    throw err;
  }
  return bancoSchema.parse((body as { banco: unknown }).banco);
}

export type UpdateBancoInput = Partial<CreateBancoInput>;

export async function updateBanco(id: string, data: UpdateBancoInput) {
  const response = await fetch(`/api/v1/internal/bancos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `No se pudo actualizar el banco (HTTP ${response.status})`;
    const err = new Error(message) as Error & { status?: number; details?: unknown };
    err.status = response.status;
    err.details = body;
    throw err;
  }
  return bancoSchema.parse((body as { banco: unknown }).banco);
}

export async function deleteBanco(id: string) {
  const response = await fetch(`/api/v1/internal/bancos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => ({}));
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `No se pudo eliminar el banco (HTTP ${response.status})`;
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  return true;
}
