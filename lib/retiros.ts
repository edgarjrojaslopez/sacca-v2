// Fase 4: lógica pura de retiros de haberes (sin BD, testeable).
// Defaults aprobados por Edgar (2026-12-20):
// 1. Tope del retiro parcial configurable, default = disponible completo
//    (80% de haberes - bloqueado por préstamos).
// 2. Frecuencia configurable, default 1 retiro parcial cada 6 meses.
// 3. Orden de descuento por cubeta: voluntario -> socio -> patronal.
import Decimal from 'decimal.js';
import { dec } from './money';
import { cents, membershipMonths, InstallmentLike, PaymentAllocation } from './prestamos';
import { canWriteInternal } from './rbac';

export const WITHDRAWAL_TYPES = ['PARTIAL', 'TOTAL'] as const;
export type WithdrawalType = (typeof WITHDRAWAL_TYPES)[number];

export const WITHDRAWAL_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  CANCELLED: 'Cancelado',
  PAID: 'Pagado',
  REVERSED: 'Reversado',
};

export const WITHDRAWAL_TYPE_LABELS: Record<string, string> = {
  PARTIAL: 'Parcial',
  TOTAL: 'Total (liquidación)',
};

export type HaberesBucket = 'VOLUNTARY' | 'MEMBER' | 'EMPLOYER' | 'DIVIDENDS';

export const BUCKET_LABELS: Record<HaberesBucket, string> = {
  VOLUNTARY: 'Aporte voluntario',
  MEMBER: 'Aporte del socio',
  EMPLOYER: 'Aporte patronal',
  DIVIDENDS: 'Dividendos',
};

/** Orden aprobado de descuento del retiro parcial. */
export const PARTIAL_BUCKET_ORDER: HaberesBucket[] = ['VOLUNTARY', 'MEMBER', 'EMPLOYER'];

export interface BucketBalances {
  memberVes: Decimal;
  employerVes: Decimal;
  voluntaryVes: Decimal;
  dividendsVes: Decimal;
  blockedVes: Decimal;
}

export function bucketBalance(buckets: BucketBalances, bucket: HaberesBucket): Decimal {
  switch (bucket) {
    case 'VOLUNTARY':
      return buckets.voluntaryVes;
    case 'MEMBER':
      return buckets.memberVes;
    case 'EMPLOYER':
      return buckets.employerVes;
    case 'DIVIDENDS':
      return buckets.dividendsVes;
  }
}

export interface WithdrawalConfig {
  /** % de haberes que forma el disponible (config general, default 80). */
  availablePercentage: Decimal;
  /** Tope del retiro parcial como % del disponible (default 100 = completo). */
  partialCapPercentage: Decimal;
  /** Meses mínimos entre retiros parciales pagados (default 6; 0 = sin límite). */
  frequencyMonths: number;
  /** Antigüedad mínima en meses para retiro parcial (default 6). */
  minMembershipMonths: number;
}

export const DEFAULT_WITHDRAWAL_CONFIG: WithdrawalConfig = {
  availablePercentage: new Decimal(80),
  partialCapPercentage: new Decimal(100),
  frequencyMonths: 6,
  minMembershipMonths: 6,
};

/** Haberes base del disponible: socio + patronal + voluntario (sin dividendos). */
export function haberesBase(buckets: BucketBalances): Decimal {
  return cents(buckets.memberVes.plus(buckets.employerVes).plus(buckets.voluntaryVes));
}

export function haberesTotal(buckets: BucketBalances): Decimal {
  return cents(haberesBase(buckets).plus(buckets.dividendsVes));
}

/**
 * Disponible para retiro parcial = % de haberes base - bloqueado por
 * préstamos, con el tope configurable aplicado encima. Nunca negativo y
 * nunca mayor que la suma de las cubetas descontables (voluntario+socio+
 * patronal), para que el descuento por cubetas siempre cuadre.
 */
export function availableForPartialWithdrawal(
  buckets: BucketBalances,
  config: WithdrawalConfig,
): { availableVes: Decimal; maxPartialVes: Decimal } {
  let available = cents(
    haberesBase(buckets)
      .times(config.availablePercentage)
      .dividedBy(100)
      .minus(buckets.blockedVes),
  );
  if (available.lessThan(0)) available = new Decimal(0);
  let maxPartial = cents(available.times(config.partialCapPercentage).dividedBy(100));
  const discountable = PARTIAL_BUCKET_ORDER.reduce(
    (acc, bucket) => acc.plus(Decimal.max(bucketBalance(buckets, bucket), 0)),
    new Decimal(0),
  );
  if (maxPartial.greaterThan(discountable)) maxPartial = cents(discountable);
  if (maxPartial.lessThan(0)) maxPartial = new Decimal(0);
  return { availableVes: available, maxPartialVes: maxPartial };
}

export interface BucketAllocation {
  bucket: HaberesBucket;
  amountVes: string;
}

/**
 * Descuenta un monto de las cubetas en el orden aprobado
 * (voluntario -> socio -> patronal). Falla si el monto supera la suma de
 * cubetas descontables; ninguna cubeta queda negativa.
 */
export function allocateBuckets(
  buckets: BucketBalances,
  amountVes: Decimal,
): BucketAllocation[] {
  if (amountVes.lessThanOrEqualTo(0)) throw new Error('El monto debe ser mayor que cero');
  let remaining = cents(amountVes);
  const allocations: BucketAllocation[] = [];
  for (const bucket of PARTIAL_BUCKET_ORDER) {
    if (remaining.lessThanOrEqualTo(0)) break;
    const balance = Decimal.max(cents(bucketBalance(buckets, bucket)), 0);
    const part = Decimal.min(remaining, balance);
    if (part.greaterThan(0)) {
      allocations.push({ bucket, amountVes: part.toFixed(2) });
      remaining = cents(remaining.minus(part));
    }
  }
  if (remaining.greaterThan(0)) {
    throw new Error(
      `El monto supera los saldos descontables por cubeta (faltan Bs. ${remaining.toFixed(2)})`,
    );
  }
  return allocations;
}

/** Descuento total: cada cubeta completa (incluye dividendos) a cero. */
export function allocateAllBuckets(buckets: BucketBalances): BucketAllocation[] {
  const order: HaberesBucket[] = ['VOLUNTARY', 'MEMBER', 'EMPLOYER', 'DIVIDENDS'];
  const allocations: BucketAllocation[] = [];
  for (const bucket of order) {
    const balance = cents(bucketBalance(buckets, bucket));
    if (balance.greaterThan(0)) {
      allocations.push({ bucket, amountVes: balance.toFixed(2) });
    } else if (balance.lessThan(0)) {
      throw new Error(`La cubeta ${BUCKET_LABELS[bucket]} tiene saldo negativo; revisar el ledger`);
    }
  }
  return allocations;
}

/** Suma meses a una fecha (clamp de fin de mes). */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), lastDay));
  result.setHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
  return result;
}

export interface PartialEligibilityInput {
  memberStatus: string;
  membershipDate: Date | null;
  buckets: BucketBalances;
  amountVes: Decimal;
  /** Fecha del último retiro parcial PAGADO (no reversado), si existe. */
  lastPaidPartialAt: Date | null;
  /** Ya hay otra solicitud parcial pendiente/aprobada del socio. */
  hasOpenPartial: boolean;
  config: WithdrawalConfig;
  now: Date;
}

export interface PartialEligibilityResult {
  eligible: boolean;
  errors: string[];
  availableVes: Decimal;
  maxPartialVes: Decimal;
  haberesBaseVes: Decimal;
  haberesTotalVes: Decimal;
  blockedVes: Decimal;
  seniorityMonths: number | null;
  nextAllowedAt: Date | null;
  bucketAllocations: BucketAllocation[];
}

export function evaluatePartialWithdrawal(
  input: PartialEligibilityInput,
): PartialEligibilityResult {
  const errors: string[] = [];
  const { availableVes, maxPartialVes } = availableForPartialWithdrawal(
    input.buckets,
    input.config,
  );
  const seniorityMonths = membershipMonths(input.membershipDate, input.now);
  let nextAllowedAt: Date | null = null;

  if (input.memberStatus !== 'ACTIVE') {
    errors.push(`El socio no está activo (estado ${input.memberStatus})`);
  }
  if (input.amountVes.lessThanOrEqualTo(0)) errors.push('El monto debe ser mayor que cero');
  if (input.amountVes.greaterThan(maxPartialVes)) {
    errors.push(
      `El monto supera el máximo retirable: Bs. ${maxPartialVes.toFixed(2)} ` +
        `(${input.config.availablePercentage.toFixed(0)}% de haberes Bs. ${haberesBase(input.buckets).toFixed(2)} ` +
        `menos bloqueado Bs. ${input.buckets.blockedVes.toFixed(2)} = disponible Bs. ${availableVes.toFixed(2)}` +
        (input.config.partialCapPercentage.lessThan(100)
          ? `, tope ${input.config.partialCapPercentage.toFixed(0)}% del disponible`
          : '') +
        ')',
    );
  }
  if (seniorityMonths === null) {
    errors.push(
      'El socio no tiene fecha de ingreso a la caja registrada; no se puede verificar la antigüedad mínima',
    );
  } else if (seniorityMonths < input.config.minMembershipMonths) {
    errors.push(
      `Antigüedad insuficiente: ${seniorityMonths} meses (mínimo ${input.config.minMembershipMonths} para retiro parcial)`,
    );
  }
  if (input.config.frequencyMonths > 0 && input.lastPaidPartialAt) {
    nextAllowedAt = addMonths(input.lastPaidPartialAt, input.config.frequencyMonths);
    if (input.now < nextAllowedAt) {
      errors.push(
        `Frecuencia de retiros: el último retiro parcial pagado fue el ${input.lastPaidPartialAt.toISOString().slice(0, 10)}; ` +
          `el próximo se permite desde el ${nextAllowedAt.toISOString().slice(0, 10)} (cada ${input.config.frequencyMonths} meses)`,
      );
    }
  }
  if (input.hasOpenPartial) {
    errors.push('El socio ya tiene una solicitud de retiro parcial pendiente o aprobada');
  }

  let bucketAllocations: BucketAllocation[] = [];
  if (input.amountVes.greaterThan(0) && input.amountVes.lessThanOrEqualTo(maxPartialVes)) {
    try {
      bucketAllocations = allocateBuckets(input.buckets, input.amountVes);
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  return {
    eligible: errors.length === 0,
    errors,
    availableVes,
    maxPartialVes,
    haberesBaseVes: haberesBase(input.buckets),
    haberesTotalVes: haberesTotal(input.buckets),
    blockedVes: cents(input.buckets.blockedVes),
    seniorityMonths,
    nextAllowedAt,
    bucketAllocations,
  };
}

/**
 * Deuda a cruzar en la liquidación total de un préstamo: capital vigente
 * completo + interés vencido (cuotas con vencimiento <= hoy). El interés
 * futuro no se cobra: al cruzar, el préstamo se cancela y ese interés
 * queda sin efecto (documentado en README-FASE4).
 */
export function liquidationDebtOf(
  installments: readonly InstallmentLike[],
  now: Date,
): { principalVes: Decimal; overdueInterestVes: Decimal; totalVes: Decimal } {
  let principal = new Decimal(0);
  let overdueInterest = new Decimal(0);
  for (const inst of installments) {
    principal = principal.plus(inst.principalDueVes.minus(inst.paidPrincipalVes));
    if (inst.dueDate.getTime() <= now.getTime()) {
      overdueInterest = overdueInterest.plus(inst.interestDueVes.minus(inst.paidInterestVes));
    }
  }
  return {
    principalVes: cents(Decimal.max(principal, 0)),
    overdueInterestVes: cents(Decimal.max(overdueInterest, 0)),
    totalVes: cents(Decimal.max(principal, 0).plus(Decimal.max(overdueInterest, 0))),
  };
}

/**
 * Asignaciones del pago de cruce: todo el capital restante de cada cuota +
 * el interés vencido. Con esto el préstamo queda cancelado (el interés
 * futuro restante se condona al liquidar; el reverso del retiro deshace
 * exactamente estas asignaciones).
 */
export function allocateLiquidationCross(
  installments: readonly InstallmentLike[],
  now: Date,
): { allocations: PaymentAllocation[]; principalVes: Decimal; interestVes: Decimal; totalVes: Decimal } {
  const allocations: PaymentAllocation[] = [];
  let principalTotal = new Decimal(0);
  let interestTotal = new Decimal(0);
  const ordered = [...installments].sort((a, b) => a.installmentNumber - b.installmentNumber);
  for (const inst of ordered) {
    const principalDue = cents(Decimal.max(inst.principalDueVes.minus(inst.paidPrincipalVes), 0));
    const interestDue =
      inst.dueDate.getTime() <= now.getTime()
        ? cents(Decimal.max(inst.interestDueVes.minus(inst.paidInterestVes), 0))
        : new Decimal(0);
    if (principalDue.greaterThan(0) || interestDue.greaterThan(0)) {
      allocations.push({
        installmentId: inst.id,
        installmentNumber: inst.installmentNumber,
        principalVes: principalDue.toFixed(2),
        interestVes: interestDue.toFixed(2),
      });
      principalTotal = principalTotal.plus(principalDue);
      interestTotal = interestTotal.plus(interestDue);
    }
  }
  return {
    allocations,
    principalVes: cents(principalTotal),
    interestVes: cents(interestTotal),
    totalVes: cents(principalTotal.plus(interestTotal)),
  };
}

export interface LiquidationInput {
  memberStatus: string;
  buckets: BucketBalances;
  /** Deuda total a cruzar (suma de préstamos activos). */
  debtVes: Decimal;
}

export interface LiquidationResult {
  eligible: boolean;
  errors: string[];
  haberesTotalVes: Decimal;
  debtVes: Decimal;
  netVes: Decimal;
  /** Si la deuda supera los haberes: saldo que el socio seguiría debiendo. */
  amountOwedByMemberVes: Decimal;
  bucketAllocations: BucketAllocation[];
}

export function evaluateLiquidation(input: LiquidationInput): LiquidationResult {
  const errors: string[] = [];
  const total = haberesTotal(input.buckets);
  const debt = cents(input.debtVes);
  const net = cents(total.minus(debt));
  const owed = net.lessThan(0) ? cents(net.negated()) : new Decimal(0);

  if (input.memberStatus !== 'ACTIVE') {
    errors.push(`El socio no está activo (estado ${input.memberStatus})`);
  }
  if (total.lessThanOrEqualTo(0) && debt.lessThanOrEqualTo(0)) {
    errors.push('El socio no tiene haberes ni deuda que liquidar');
  }
  if (owed.greaterThan(0)) {
    errors.push(
      `La deuda (Bs. ${debt.toFixed(2)}) supera los haberes (Bs. ${total.toFixed(2)}): ` +
        `quedaría un saldo a cobrar de Bs. ${owed.toFixed(2)}. La liquidación no se paga hasta ` +
        'que el socio abone la diferencia o la caja acuerde otra vía; no se genera un neto negativo.',
    );
  }

  let bucketAllocations: BucketAllocation[] = [];
  if (errors.length === 0) {
    try {
      bucketAllocations = allocateAllBuckets(input.buckets);
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  return {
    eligible: errors.length === 0,
    errors,
    haberesTotalVes: total,
    debtVes: debt,
    netVes: Decimal.max(net, 0),
    amountOwedByMemberVes: owed,
    bucketAllocations,
  };
}

export type WithdrawalPaymentDuplicateCheck = 'new' | 'same' | 'conflict';

/**
 * Idempotencia del pago por referencia única global: misma referencia en el
 * mismo retiro y mismo monto = reintento; en otro retiro u otro monto =
 * conflicto 409.
 */
export function checkWithdrawalPaymentDuplicate(
  existing: {
    id: string;
    paymentReference: string | null;
    amountVes: string | { toString(): string };
    status: string;
  } | null,
  incoming: { withdrawalId: string; amountVes: string },
): WithdrawalPaymentDuplicateCheck {
  if (!existing) return 'new';
  const same =
    existing.id === incoming.withdrawalId &&
    existing.status === 'PAID' &&
    dec(existing.amountVes.toString()).equals(dec(incoming.amountVes));
  return same ? 'same' : 'conflict';
}

/** Auditor y roles sin escritura nunca escriben (regla de todas las fases). */
export function canWriteWithdrawal(role: string | null | undefined): boolean {
  return canWriteInternal(role);
}
