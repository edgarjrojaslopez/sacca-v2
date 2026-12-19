// Pure financial calculation helpers for savings balances and ledger integrity.
// Fase 0: la aritmética interna es decimal (lib/money); los valores se
// devuelven como number solo en la frontera para compatibilidad con la UI,
// redondeados a 4 decimales (semántica NUMERIC(18,4)).
import { dec, roundMoney, sumDec } from './money';

export const LEDGER_TRANSACTION_TYPES = [
  'MEMBER_CONTRIBUTION',
  'EMPLOYER_CONTRIBUTION',
  'VOLUNTARY_DEPOSIT',
  'PARTIAL_WITHDRAWAL',
  'TOTAL_WITHDRAWAL',
  'LOAN_GUARANTEE_LOCK',
  'LOAN_GUARANTEE_RELEASE',
  'DIVIDEND_CREDIT',
] as const;

export type LedgerTransactionType = (typeof LEDGER_TRANSACTION_TYPES)[number];

export interface LedgerEntryInput {
  transactionType: LedgerTransactionType;
  amountVes: number | string;
}

const CREDIT_TYPES: ReadonlySet<string> = new Set([
  'MEMBER_CONTRIBUTION',
  'EMPLOYER_CONTRIBUTION',
  'VOLUNTARY_DEPOSIT',
  'DIVIDEND_CREDIT',
  'LOAN_GUARANTEE_RELEASE',
]);

const DEBIT_TYPES: ReadonlySet<string> = new Set([
  'PARTIAL_WITHDRAWAL',
  'TOTAL_WITHDRAWAL',
  'LOAN_GUARANTEE_LOCK',
]);

export function isCreditTransaction(transactionType: LedgerTransactionType): boolean {
  return CREDIT_TYPES.has(transactionType);
}

export function isDebitTransaction(transactionType: LedgerTransactionType): boolean {
  return DEBIT_TYPES.has(transactionType);
}

// Signed effect in VES. Contributions and releases credit the balance; withdrawals
// and locks reduce it. Unknown types are treated as zero-effect so integrity
// checks can flag them downstream.
export function signedAmountVes(entry: LedgerEntryInput): number {
  const amount = dec(entry.amountVes.toString());
  if (isCreditTransaction(entry.transactionType)) {
    return amount.toNumber();
  }
  if (isDebitTransaction(entry.transactionType)) {
    return amount.negated().toNumber();
  }
  return 0;
}

// Round to 4 decimal places (NUMERIC(18,4) precision), decimal-exact.
export function roundToFourDecimals(value: number | string): number {
  return roundMoney(value.toString()).toNumber();
}

// Net balance from a ledger sequence: credits minus debits, decimal-exact.
export function computeBalance(entries: LedgerEntryInput[]): number {
  const total = sumDec(
    entries.map((entry) => {
      const amount = dec(entry.amountVes.toString());
      if (isCreditTransaction(entry.transactionType)) return amount;
      if (isDebitTransaction(entry.transactionType)) return amount.negated();
      return dec(0);
    }),
  );
  return roundMoney(total).toNumber();
}
