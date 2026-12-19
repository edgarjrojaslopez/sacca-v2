// Fase 3: lógica pura de préstamos (sin BD, testeable).
// Reglas (specs.md §5): disponible = % haberes (80% default, o el % del tipo
// de préstamo si es menor) - bloqueado; antigüedad mínima configurable
// (6 meses default); capacidad: cuotas vigentes + cuota nueva (equivalente
// mensual) + aporte obligatorio mensual <= % configurable del salario
// (40% default). Amortización francesa, decimal exacto, redondeo a céntimos
// y ajuste en la última cuota para que el capital sume exacto.
import Decimal from 'decimal.js';
import { dec } from './money';
import { canWriteInternal, InternalRole } from './rbac';

export const LOAN_FREQUENCIES = ['BIWEEKLY', 'MONTHLY'] as const;
export type LoanFrequency = (typeof LOAN_FREQUENCIES)[number];

export const LOAN_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  ACTIVE: 'Activo (desembolsado)',
  PAID: 'Pagado',
  DEFAULTED: 'En mora',
  CANCELLED: 'Cancelado',
};

export function cents(value: Decimal | string | number): Decimal {
  return dec(value.toString()).toDecimalPlaces(2);
}

export interface ScheduleRow {
  installmentNumber: number;
  dueDate: Date;
  principalVes: Decimal;
  interestVes: Decimal;
  totalVes: Decimal;
  balanceAfterVes: Decimal;
}

export function addMonthsClamped(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

export function periodicRate(annualRatePct: string | number, frequency: LoanFrequency): Decimal {
  return dec(annualRatePct.toString()).dividedBy(100).dividedBy(frequency === 'MONTHLY' ? 12 : 24);
}

/** Cuota nivelada (francés). Tasa 0 => capital / plazo. */
export function estimatePayment(params: {
  principalVes: string;
  annualRatePct: string | number;
  termCount: number;
  frequency: LoanFrequency;
}): Decimal {
  const principal = dec(params.principalVes);
  const r = periodicRate(params.annualRatePct, params.frequency);
  if (r.equals(0)) return cents(principal.dividedBy(params.termCount));
  const factor = new Decimal(1).plus(r).pow(-params.termCount);
  return cents(principal.times(r).dividedBy(new Decimal(1).minus(factor)));
}

/** Tabla de amortización: suma de capital = principal exacto. */
export function buildSchedule(params: {
  principalVes: string;
  annualRatePct: string | number;
  termCount: number;
  frequency: LoanFrequency;
  disbursementDate: Date;
}): ScheduleRow[] {
  const r = periodicRate(params.annualRatePct, params.frequency);
  const payment = estimatePayment(params);
  let balance = cents(params.principalVes);
  const rows: ScheduleRow[] = [];
  for (let i = 1; i <= params.termCount; i++) {
    const interest = cents(balance.times(r));
    const isLast = i === params.termCount;
    const principal = isLast ? balance : cents(payment.minus(interest));
    const total = cents(principal.plus(interest));
    balance = cents(balance.minus(principal));
    const dueDate =
      params.frequency === 'MONTHLY'
        ? addMonthsClamped(params.disbursementDate, i)
        : new Date(params.disbursementDate.getTime() + i * 14 * 24 * 60 * 60 * 1000);
    rows.push({
      installmentNumber: i,
      dueDate,
      principalVes: principal,
      interestVes: interest,
      totalVes: total,
      balanceAfterVes: balance,
    });
  }
  return rows;
}

/** Equivalente mensual de una cuota (quincenal x2). */
export function monthlyEquivalent(payment: Decimal, frequency: LoanFrequency): Decimal {
  return cents(frequency === 'BIWEEKLY' ? payment.times(2) : payment);
}

export interface LoanConfig {
  maxHaberesPercentage: Decimal; // config general, default 80
  minMembershipMonths: number; // default 6
  discountCapacityPercentage: Decimal; // default 40
  mandatoryContributionPercentage: Decimal; // % del salario, default 10
}

export const DEFAULT_LOAN_CONFIG: LoanConfig = {
  maxHaberesPercentage: new Decimal(80),
  minMembershipMonths: 6,
  discountCapacityPercentage: new Decimal(40),
  mandatoryContributionPercentage: new Decimal(10),
};

/**
 * Disponible para un tipo de préstamo: haberes base (socio+patronal+
 * voluntario) x % aplicable - bloqueado. El % aplicable es el del tipo si
 * está definido (>0) y no supera el de configuración; tipo con 0% no presta.
 * El bloqueado es el saldo de capital vigente de préstamos desembolsados,
 * registrado en el ledger como LOAN_GUARANTEE_LOCK menos RELEASE.
 */
export function availableForLoan(params: {
  haberesBaseVes: Decimal;
  blockedVes: Decimal;
  configPercentage: Decimal;
  loanTypePercentage: Decimal | null;
}): { percentage: Decimal; availableVes: Decimal } {
  let percentage = params.configPercentage;
  if (params.loanTypePercentage !== null) {
    percentage = Decimal.min(params.configPercentage, params.loanTypePercentage);
  }
  let available = cents(params.haberesBaseVes.times(percentage).dividedBy(100).minus(params.blockedVes));
  if (available.lessThan(0)) available = new Decimal(0);
  return { percentage, availableVes: available };
}

/** Meses completos de antigüedad desde membershipDate hasta `now`. */
export function membershipMonths(membershipDate: Date | null, now: Date): number | null {
  if (!membershipDate) return null;
  let months =
    (now.getFullYear() - membershipDate.getFullYear()) * 12 +
    (now.getMonth() - membershipDate.getMonth());
  if (now.getDate() < membershipDate.getDate()) months -= 1;
  return months;
}

export interface EligibilityInput {
  memberStatus: string;
  membershipDate: Date | null;
  monthlySalaryVes: Decimal;
  haberesBaseVes: Decimal;
  blockedVes: Decimal;
  /** Suma mensual equivalente de cuotas de préstamos vigentes. */
  currentMonthlyPaymentsVes: Decimal;
  amountVes: Decimal;
  termCount: number;
  maxInstallments: number;
  frequency: LoanFrequency;
  annualRatePct: Decimal;
  loanTypePercentage: Decimal | null;
  config: LoanConfig;
  now: Date;
  /** Excepción de antigüedad: solo super_admin con motivo. */
  seniorityException?: { actorRole: string | null | undefined; reason?: string | null } | null;
}

export interface EligibilityResult {
  eligible: boolean;
  errors: string[];
  warnings: string[];
  paymentVes: Decimal;
  monthlyPaymentVes: Decimal;
  availableVes: Decimal;
  percentage: Decimal;
  capacityLimitVes: Decimal;
  mandatoryContributionVes: Decimal;
  totalDiscountVes: Decimal;
  seniorityMonths: number | null;
  seniorityExceptionUsed: boolean;
}

export function evaluateEligibility(input: EligibilityInput): EligibilityResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { percentage, availableVes } = availableForLoan({
    haberesBaseVes: input.haberesBaseVes,
    blockedVes: input.blockedVes,
    configPercentage: input.config.maxHaberesPercentage,
    loanTypePercentage: input.loanTypePercentage,
  });
  const paymentVes =
    input.termCount > 0
      ? estimatePayment({
          principalVes: input.amountVes.toFixed(2),
          annualRatePct: input.annualRatePct.toFixed(2),
          termCount: input.termCount,
          frequency: input.frequency,
        })
      : new Decimal(0);
  const monthlyPaymentVes = monthlyEquivalent(paymentVes, input.frequency);
  const mandatoryContributionVes = cents(
    input.monthlySalaryVes.times(input.config.mandatoryContributionPercentage).dividedBy(100),
  );
  const capacityLimitVes = cents(
    input.monthlySalaryVes.times(input.config.discountCapacityPercentage).dividedBy(100),
  );
  const totalDiscountVes = cents(
    input.currentMonthlyPaymentsVes.plus(monthlyPaymentVes).plus(mandatoryContributionVes),
  );
  const seniorityMonths = membershipMonths(input.membershipDate, input.now);
  let seniorityExceptionUsed = false;

  if (input.memberStatus !== 'ACTIVE') {
    errors.push(`El socio no está activo (estado ${input.memberStatus})`);
  }
  if (input.amountVes.lessThanOrEqualTo(0)) errors.push('El monto debe ser mayor que cero');
  if (input.termCount < 1) errors.push('El plazo debe ser al menos 1 cuota');
  if (input.termCount > input.maxInstallments) {
    errors.push(`El plazo supera el máximo del tipo de préstamo (${input.maxInstallments} cuotas)`);
  }
  if (percentage.lessThanOrEqualTo(0)) {
    errors.push('Este tipo de préstamo no permite prestar sobre haberes (0%)');
  } else if (input.amountVes.greaterThan(availableVes)) {
    errors.push(
      `El monto supera el saldo disponible (${percentage.toFixed(0)}% de haberes menos bloqueado): máximo Bs. ${availableVes.toFixed(2)}`,
    );
  }

  const seniorityOk =
    seniorityMonths !== null && seniorityMonths >= input.config.minMembershipMonths;
  if (!seniorityOk) {
    const ex = input.seniorityException;
    if (ex && ex.actorRole === InternalRole.SuperAdmin && ex.reason && ex.reason.trim().length >= 5) {
      seniorityExceptionUsed = true;
      warnings.push('Antigüedad mínima exceptuada por super_admin con motivo registrado');
    } else {
      errors.push(
        seniorityMonths === null
          ? 'El socio no tiene fecha de ingreso a la caja registrada; no se puede verificar la antigüedad mínima'
          : `Antigüedad insuficiente: ${seniorityMonths} meses (mínimo ${input.config.minMembershipMonths}). Solo super_admin puede exceptuar con motivo`,
      );
    }
  }

  if (input.monthlySalaryVes.lessThanOrEqualTo(0)) {
    errors.push(
      'El socio no tiene salario mensual registrado; regístralo en su ficha para validar la capacidad de descuento',
    );
  } else if (totalDiscountVes.greaterThan(capacityLimitVes)) {
    errors.push(
      `Capacidad de descuento superada: cuotas vigentes Bs. ${input.currentMonthlyPaymentsVes.toFixed(2)} + cuota nueva mensual Bs. ${monthlyPaymentVes.toFixed(2)} + aporte obligatorio Bs. ${mandatoryContributionVes.toFixed(2)} = Bs. ${totalDiscountVes.toFixed(2)}, mayor que el ${input.config.discountCapacityPercentage.toFixed(0)}% del salario (Bs. ${capacityLimitVes.toFixed(2)})`,
    );
  }

  return {
    eligible: errors.length === 0,
    errors,
    warnings,
    paymentVes,
    monthlyPaymentVes,
    availableVes,
    percentage,
    capacityLimitVes,
    mandatoryContributionVes,
    totalDiscountVes,
    seniorityMonths,
    seniorityExceptionUsed,
  };
}

export interface InstallmentLike {
  id: string;
  installmentNumber: number;
  dueDate: Date;
  principalDueVes: Decimal;
  interestDueVes: Decimal;
  paidPrincipalVes: Decimal;
  paidInterestVes: Decimal;
}

export interface PaymentAllocation {
  installmentId: string;
  installmentNumber: number;
  principalVes: string;
  interestVes: string;
}

export function outstandingOf(installments: readonly InstallmentLike[]): {
  principalVes: Decimal;
  interestVes: Decimal;
  totalVes: Decimal;
} {
  let principal = new Decimal(0);
  let interest = new Decimal(0);
  for (const inst of installments) {
    principal = principal.plus(inst.principalDueVes.minus(inst.paidPrincipalVes));
    interest = interest.plus(inst.interestDueVes.minus(inst.paidInterestVes));
  }
  return {
    principalVes: cents(principal),
    interestVes: cents(interest),
    totalVes: cents(principal.plus(interest)),
  };
}

/**
 * Aplica un pago a las cuotas en orden (más antigua primero); dentro de cada
 * cuota primero interés y luego capital. Devuelve asignaciones exactas para
 * poder reversar el pago sin recalcular. Falla si el pago supera el saldo.
 */
export function allocatePayment(
  installments: readonly InstallmentLike[],
  amountVes: Decimal,
): { allocations: PaymentAllocation[]; principalVes: Decimal; interestVes: Decimal } {
  const outstanding = outstandingOf(installments);
  if (amountVes.lessThanOrEqualTo(0)) throw new Error('El pago debe ser mayor que cero');
  if (amountVes.greaterThan(outstanding.totalVes)) {
    throw new Error(
      `El pago (Bs. ${amountVes.toFixed(2)}) supera el saldo deudor (Bs. ${outstanding.totalVes.toFixed(2)})`,
    );
  }
  let remaining = cents(amountVes);
  let principalTotal = new Decimal(0);
  let interestTotal = new Decimal(0);
  const allocations: PaymentAllocation[] = [];
  const ordered = [...installments].sort((a, b) => a.installmentNumber - b.installmentNumber);
  for (const inst of ordered) {
    if (remaining.lessThanOrEqualTo(0)) break;
    const interestDue = cents(inst.interestDueVes.minus(inst.paidInterestVes));
    const principalDue = cents(inst.principalDueVes.minus(inst.paidPrincipalVes));
    if (interestDue.lessThanOrEqualTo(0) && principalDue.lessThanOrEqualTo(0)) continue;
    const interestPart = Decimal.min(remaining, Decimal.max(interestDue, 0));
    remaining = cents(remaining.minus(interestPart));
    const principalPart = Decimal.min(remaining, Decimal.max(principalDue, 0));
    remaining = cents(remaining.minus(principalPart));
    if (interestPart.greaterThan(0) || principalPart.greaterThan(0)) {
      allocations.push({
        installmentId: inst.id,
        installmentNumber: inst.installmentNumber,
        principalVes: principalPart.toFixed(2),
        interestVes: interestPart.toFixed(2),
      });
      principalTotal = principalTotal.plus(principalPart);
      interestTotal = interestTotal.plus(interestPart);
    }
  }
  return {
    allocations,
    principalVes: cents(principalTotal),
    interestVes: cents(interestTotal),
  };
}

export type InstallmentDerivedStatus = 'PAID' | 'PARTIAL' | 'OVERDUE' | 'PENDING';

export function installmentStatus(
  inst: InstallmentLike,
  now: Date,
): { status: InstallmentDerivedStatus; daysOverdue: number } {
  const remaining = inst.principalDueVes
    .minus(inst.paidPrincipalVes)
    .plus(inst.interestDueVes.minus(inst.paidInterestVes));
  if (remaining.lessThanOrEqualTo(0)) return { status: 'PAID', daysOverdue: 0 };
  const paidSomething = inst.paidPrincipalVes.plus(inst.paidInterestVes).greaterThan(0);
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysOverdue = Math.max(
    0,
    Math.floor((startOfDay(now).getTime() - startOfDay(inst.dueDate).getTime()) / msPerDay),
  );
  if (daysOverdue > 0) return { status: 'OVERDUE', daysOverdue };
  return { status: paidSomething ? 'PARTIAL' : 'PENDING', daysOverdue: 0 };
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export interface SegregationDecision {
  allowed: boolean;
  segregationOverride: boolean;
  reason?: string;
}

/**
 * Segregación genérica de préstamos (aprobar, reversar pago): quien creó la
 * solicitud / registró el pago no lo aprueba/reversa, salvo super_admin con
 * motivo (override en AuditLog). Auditor nunca escribe.
 */
export function canActSegregated(params: {
  actorId: string;
  actorRole: string | null | undefined;
  createdById: string | null | undefined;
  reason?: string | null;
  actionLabel: string;
}): SegregationDecision {
  if (!canWriteInternal(params.actorRole)) {
    return { allowed: false, segregationOverride: false, reason: 'Rol sin permiso de escritura' };
  }
  if (params.createdById && params.createdById === params.actorId) {
    if (
      params.actorRole === InternalRole.SuperAdmin &&
      params.reason &&
      params.reason.trim().length >= 5
    ) {
      return { allowed: true, segregationOverride: true };
    }
    return {
      allowed: false,
      segregationOverride: false,
      reason: `Quien creó el registro no puede ${params.actionLabel}; debe hacerlo otro usuario interno (o super_admin con motivo)`,
    };
  }
  return { allowed: true, segregationOverride: false };
}

export type PaymentDuplicateCheck = 'new' | 'same' | 'conflict';

export function checkPaymentDuplicate(
  existing: { loanId: string; amountVes: string | { toString(): string }; isReversal: boolean } | null,
  incoming: { loanId: string; amountVes: string },
): PaymentDuplicateCheck {
  if (!existing) return 'new';
  const same =
    !existing.isReversal &&
    existing.loanId === incoming.loanId &&
    dec(existing.amountVes.toString()).equals(dec(incoming.amountVes));
  return same ? 'same' : 'conflict';
}
