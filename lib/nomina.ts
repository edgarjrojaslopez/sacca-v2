// Fase 2: lógica pura de nómina CSV (sin BD, testeable).
// Formato aceptado (documentado en README-FASE2):
// - Separador coma, punto y coma o tabulador (se detecta en el encabezado).
// - Montos: 1000.50 / 1000,50 / 1.000,50 / 1,000.50 / 1.000 (miles) / 1000
// - Columnas: cedula, aporte_socio, aporte_patronal, aporte_voluntario (opcional),
//   abono_prestamo (opcional, Fase 3: abono al préstamo activo más antiguo)
import Decimal from 'decimal.js';
import { dec, roundMoney } from './money';
import { AporteType } from './socios';

export interface PayrollRow {
  line: number;
  cedulaRaw: string;
  cedula: string | null;
  member: string | null;
  employer: string | null;
  voluntary: string | null;
  loanPayment: string | null;
  errors: string[];
}

export interface PayrollParseResult {
  rows: PayrollRow[];
  fileErrors: string[];
  delimiter: string;
}

export interface SocioLike {
  id: string;
  nationalId: string | null;
  fullName: string;
  status: string;
  employeeCode?: string | null;
}

export interface PreviewRow extends PayrollRow {
  loanId: string | null;
  loanOutstandingVes: string | null;
  socioId: string | null;
  socioName: string | null;
  socioStatus: string | null;
  employeeCode: string | null;
}

export interface PayrollTotals {
  member: Decimal;
  employer: Decimal;
  voluntary: Decimal;
  loanPayment: Decimal;
  grand: Decimal;
}

export function normalizeCedula(raw: string): string | null {
  const clean = raw.trim().toUpperCase().replace(/[\s.]/g, '');
  const match = clean.match(/^([VE])-?(\d{5,10})$/);
  if (match) return `${match[1]}-${match[2]}`;
  if (/^\d{5,10}$/.test(clean)) return `V-${clean}`;
  return null;
}

/** Parsea un monto venezolano/anglosajón a string decimal canónico o null. */
export function parseAmount(raw: string): string | null {
  let s = raw.trim().replace(/^(Bs\.?|VES)\s*/i, '').replace(/\s/g, '');
  if (s === '') return null;
  const negative = s.startsWith('-');
  if (negative) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s)) return null;

  let normalized: string;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,4})?$/.test(s)) {
    // 1.000 / 1.000,50 -> miles con punto, decimal con coma
    normalized = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d{1,4})?$/.test(s)) {
    // 1,000 / 1,000.50 -> miles con coma, decimal con punto
    normalized = s.replace(/,/g, '');
  } else if (/^\d+,\d{1,4}$/.test(s)) {
    normalized = s.replace(',', '.');
  } else if (/^\d+(\.\d{1,4})?$/.test(s)) {
    normalized = s;
  } else {
    return null;
  }
  if (!/^\d+(\.\d{1,4})?$/.test(normalized)) return null;
  const value = dec(normalized);
  return (negative ? value.negated() : value).toFixed(4);
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = false;
      } else current += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(current);
      current = '';
    } else current += ch;
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_');
}

export function parsePayrollCsv(content: string): PayrollParseResult {
  const text = content.replace(/^\uFEFF/, '');
  const lines = text.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');
  if (lines.length === 0) {
    return { rows: [], fileErrors: ['El archivo está vacío'], delimiter: ',' };
  }
  const headerLine = lines[0];
  const delimiter = headerLine.includes(';') ? ';' : headerLine.includes('\t') ? '\t' : ',';
  const headers = splitCsvLine(headerLine, delimiter).map(normalizeHeader);
  const idx = {
    cedula: headers.findIndex((h) => ['cedula', 'cedula_identidad', 'national_id'].includes(h)),
    member: headers.findIndex((h) => ['aporte_socio', 'socio', 'member_contribution'].includes(h)),
    employer: headers.findIndex((h) => ['aporte_patronal', 'patronal', 'employer_contribution'].includes(h)),
    voluntary: headers.findIndex((h) => ['aporte_voluntario', 'voluntario', 'voluntary_deposit'].includes(h)),
    loanPayment: headers.findIndex((h) => ['abono_prestamo', 'abono', 'loan_payment'].includes(h)),
  };
  const fileErrors: string[] = [];
  if (idx.cedula < 0) fileErrors.push('Falta la columna cedula');
  if (idx.member < 0) fileErrors.push('Falta la columna aporte_socio');
  if (idx.employer < 0) fileErrors.push('Falta la columna aporte_patronal');
  if (fileErrors.length > 0) return { rows: [], fileErrors, delimiter };
  if (lines.length < 2) fileErrors.push('El archivo no tiene filas de datos');

  const seen = new Map<string, number>();
  const rows: PayrollRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i], delimiter);
    const errors: string[] = [];
    const cedulaRaw = cells[idx.cedula] ?? '';
    const cedula = normalizeCedula(cedulaRaw);
    if (!cedula) errors.push(`Cédula inválida: "${cedulaRaw}"`);
    else if (seen.has(cedula)) errors.push(`Cédula duplicada en el archivo (línea ${seen.get(cedula)})`);
    else seen.set(cedula, i + 1);

    const parseField = (index: number, label: string, optional: boolean): string | null => {
      if (index < 0) return '0.0000';
      const raw = cells[index] ?? '';
      if (raw.trim() === '') {
        if (optional) return '0.0000';
        errors.push(`${label} vacío`);
        return null;
      }
      const value = parseAmount(raw);
      if (value === null) {
        errors.push(`${label} con formato inválido: "${raw}"`);
        return null;
      }
      if (dec(value).lessThan(0)) errors.push(`${label} negativo`);
      return value;
    };

    const member = parseField(idx.member, 'Aporte socio', false);
    const employer = parseField(idx.employer, 'Aporte patronal', false);
    const voluntary = parseField(idx.voluntary, 'Aporte voluntario', true);
    const loanPayment = parseField(idx.loanPayment, 'Abono a préstamo', true);
    if (member !== null && employer !== null && voluntary !== null && loanPayment !== null) {
      const rowTotal = dec(member).plus(employer).plus(voluntary).plus(loanPayment);
      if (rowTotal.lessThanOrEqualTo(0)) errors.push('La fila no tiene ningún monto mayor que cero');
    }
    rows.push({ line: i + 1, cedulaRaw, cedula, member, employer, voluntary, loanPayment, errors });
  }
  return { rows, fileErrors, delimiter };
}

export function payrollTotals(rows: readonly PayrollRow[]): PayrollTotals {
  let member = new Decimal(0);
  let employer = new Decimal(0);
  let voluntary = new Decimal(0);
  let loanPayment = new Decimal(0);
  for (const row of rows) {
    if (row.member !== null && dec(row.member).greaterThan(0)) member = member.plus(row.member);
    if (row.employer !== null && dec(row.employer).greaterThan(0)) employer = employer.plus(row.employer);
    if (row.voluntary !== null && dec(row.voluntary).greaterThan(0)) voluntary = voluntary.plus(row.voluntary);
    if (row.loanPayment != null && dec(row.loanPayment).greaterThan(0)) loanPayment = loanPayment.plus(row.loanPayment);
  }
  return {
    member: roundMoney(member),
    employer: roundMoney(employer),
    voluntary: roundMoney(voluntary),
    loanPayment: roundMoney(loanPayment),
    // Total del lote = aportes + abonos (total descontado por nómina).
    grand: roundMoney(member.plus(employer).plus(voluntary).plus(loanPayment)),
  };
}

export function serializeTotals(t: PayrollTotals) {
  return {
    member: t.member.toFixed(4),
    employer: t.employer.toFixed(4),
    voluntary: t.voluntary.toFixed(4),
    loanPayment: t.loanPayment.toFixed(4),
    grand: t.grand.toFixed(4),
  };
}

export interface PreviewResult {
  rows: PreviewRow[];
  totals: PayrollTotals;
  errors: string[];
  canConfirm: boolean;
  declaredTotal: string | null;
  declaredDifference: string | null;
}

/** Valida filas contra socios conocidos. No escribe nada. */
export interface ActiveLoanLike {
  loanId: string;
  outstandingTotalVes: string;
}

export function validatePreview(
  parsed: PayrollParseResult,
  socios: readonly SocioLike[],
  declaredTotalRaw?: string | null,
  activeLoanBySocioId?: ReadonlyMap<string, ActiveLoanLike>,
): PreviewResult {
  const byCedula = new Map<string, SocioLike>();
  for (const socio of socios) {
    if (socio.nationalId) {
      const normalized = normalizeCedula(socio.nationalId);
      if (normalized) byCedula.set(normalized, socio);
    }
  }
  const rows: PreviewRow[] = parsed.rows.map((row) => {
    const errors = [...row.errors];
    const socio = row.cedula ? byCedula.get(row.cedula) : undefined;
    if (row.cedula && !socio) errors.push('Cédula no encontrada entre los socios');
    if (socio && socio.status !== 'ACTIVE') {
      errors.push(`Socio no activo (estado ${socio.status}); no se le acreditan aportes`);
    }
    let loanId: string | null = null;
    let loanOutstandingVes: string | null = null;
    if (row.loanPayment != null && dec(row.loanPayment).greaterThan(0) && socio) {
      const activeLoan = activeLoanBySocioId?.get(socio.id);
      if (!activeLoan) {
        errors.push('Abono a préstamo sin préstamo activo con saldo para este socio');
      } else if (dec(row.loanPayment).greaterThan(dec(activeLoan.outstandingTotalVes))) {
        errors.push(
          `El abono a préstamo (${dec(row.loanPayment).toFixed(2)}) supera el saldo deudor (${dec(activeLoan.outstandingTotalVes).toFixed(2)}); corrige el archivo`,
        );
      } else {
        loanId = activeLoan.loanId;
        loanOutstandingVes = activeLoan.outstandingTotalVes;
      }
    }
    return {
      ...row,
      loanId,
      loanOutstandingVes,
      errors,
      socioId: socio?.id ?? null,
      socioName: socio?.fullName ?? null,
      socioStatus: socio?.status ?? null,
      employeeCode: socio?.employeeCode ?? null,
    };
  });

  const totals = payrollTotals(parsed.rows);
  const errors = [...parsed.fileErrors];
  let declaredTotal: string | null = null;
  let declaredDifference: string | null = null;
  if (declaredTotalRaw && declaredTotalRaw.trim() !== '') {
    declaredTotal = parseAmount(declaredTotalRaw);
    if (declaredTotal === null) {
      errors.push('El total declarado tiene formato inválido');
    } else {
      const diff = totals.grand.minus(dec(declaredTotal));
      declaredDifference = roundMoney(diff).toFixed(4);
      if (!diff.equals(0)) {
        errors.push(
          `El total del archivo (${totals.grand.toFixed(2)}) no cuadra con el total declarado (${dec(declaredTotal).toFixed(2)}); diferencia ${diff.toFixed(2)}`,
        );
      }
    }
  }
  const canConfirm =
    errors.length === 0 && rows.length > 0 && rows.every((r) => r.errors.length === 0);
  return { rows, totals, errors, canConfirm, declaredTotal, declaredDifference };
}

export function normalizePeriod(period: string): string | null {
  const clean = period.trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9-]{3,19}$/.test(clean) ? clean : null;
}

const SUFFIX: Record<AporteType, string> = {
  MEMBER_CONTRIBUTION: 'SOCIO',
  EMPLOYER_CONTRIBUTION: 'PATRONAL',
  VOLUNTARY_DEPOSIT: 'VOLUNTARIO',
};

/** Referencia determinística: re-subir el mismo lote no duplica. */
export function payrollReference(period: string, cedula: string, type: AporteType): string {
  return `NOM-${period}-${cedula.replace('-', '')}-${SUFFIX[type]}`;
}

export interface PayrollMovement {
  socioId: string;
  cedula: string;
  transactionType: AporteType;
  amountVes: string;
  referenceCode: string;
}

/** Movimientos a acreditar: montos en cero no generan movimiento. */
export function buildMovements(period: string, rows: readonly PreviewRow[]): PayrollMovement[] {
  const movements: PayrollMovement[] = [];
  for (const row of rows) {
    if (!row.socioId || !row.cedula) continue;
    const fields: Array<[AporteType, string | null]> = [
      ['MEMBER_CONTRIBUTION', row.member],
      ['EMPLOYER_CONTRIBUTION', row.employer],
      ['VOLUNTARY_DEPOSIT', row.voluntary],
    ];
    for (const [type, amount] of fields) {
      if (amount !== null && dec(amount).greaterThan(0)) {
        movements.push({
          socioId: row.socioId,
          cedula: row.cedula,
          transactionType: type,
          amountVes: dec(amount).toFixed(4),
          referenceCode: payrollReference(period, row.cedula, type),
        });
      }
    }
  }
  return movements;
}

export interface PayrollLoanPayment {
  socioId: string;
  cedula: string;
  loanId: string;
  amountVes: string;
  referenceCode: string;
}

/** Abonos a préstamo a aplicar: referencia determinística por período/cédula. */
export function buildLoanPayments(period: string, rows: readonly PreviewRow[]): PayrollLoanPayment[] {
  const payments: PayrollLoanPayment[] = [];
  for (const row of rows) {
    if (!row.socioId || !row.cedula || !row.loanId) continue;
    if (row.loanPayment !== null && dec(row.loanPayment).greaterThan(0)) {
      payments.push({
        socioId: row.socioId,
        cedula: row.cedula,
        loanId: row.loanId,
        amountVes: dec(row.loanPayment).toFixed(4),
        referenceCode: `NOM-${period}-${row.cedula.replace('-', '')}-ABONO`,
      });
    }
  }
  return payments;
}
