import { describe, expect, it } from 'vitest';
import { computeBalance, roundToFourDecimals, signedAmountVes } from './savings';

describe('signedAmountVes', () => {
  it('returns positive amount for member contributions', () => {
    expect(signedAmountVes({ transactionType: 'MEMBER_CONTRIBUTION', amountVes: 100 })).toBe(100);
  });

  it('returns negative amount for withdrawals', () => {
    expect(signedAmountVes({ transactionType: 'TOTAL_WITHDRAWAL', amountVes: 40 })).toBe(-40);
  });

  it('returns negative amount for loan guarantee locks', () => {
    expect(signedAmountVes({ transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: 15 })).toBe(-15);
  });

  it('returns positive amount for loan guarantee releases', () => {
    expect(signedAmountVes({ transactionType: 'LOAN_GUARANTEE_RELEASE', amountVes: 15 })).toBe(15);
  });
});

describe('computeBalance', () => {
  it('returns zero for an empty ledger', () => {
    expect(computeBalance([])).toBe(0);
  });

  it('sums member contributions', () => {
    const balance = computeBalance([
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 50 },
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 75 },
    ]);
    expect(balance).toBe(125);
  });

  it('subtracts withdrawals from the running balance', () => {
    const balance = computeBalance([
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 100 },
      { transactionType: 'PARTIAL_WITHDRAWAL', amountVes: 30 },
      { transactionType: 'TOTAL_WITHDRAWAL', amountVes: 20 },
    ]);
    expect(balance).toBe(50);
  });

  it('nets credits and debits across mixed sequences', () => {
    const balance = computeBalance([
      { transactionType: 'EMPLOYER_CONTRIBUTION', amountVes: 200 },
      { transactionType: 'MEMBER_CONTRIBUTION', amountVes: 50 },
      { transactionType: 'LOAN_GUARANTEE_LOCK', amountVes: 30 },
      { transactionType: 'LOAN_GUARANTEE_RELEASE', amountVes: 30 },
      { transactionType: 'DIVIDEND_CREDIT', amountVes: 5 },
    ]);
    expect(balance).toBe(255);
  });
});

describe('roundToFourDecimals', () => {
  it('rounds floating point noise to 4 decimal places', () => {
    expect(roundToFourDecimals(0.1 + 0.2)).toBe(0.3);
  });

  it('rounds values with more than 4 decimals', () => {
    expect(roundToFourDecimals(10.12345)).toBe(10.1235);
  });
});
