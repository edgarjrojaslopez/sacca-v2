import { describe, expect, it } from 'vitest';
import { generateBalanceStatementPdf } from './pdf';

describe('generateBalanceStatementPdf', () => {
  it('generates a PDF buffer', async () => {
    const buffer = await generateBalanceStatementPdf({
      memberId: 'member-operational-001',
      memberContributionVes: 0,
      employerContributionVes: 0,
      voluntarySavingsVes: 0,
      dividendsVes: 0,
      blockedAmountVes: 0,
    });

    expect(buffer).toBeDefined();
    expect(buffer.subarray(0, 4).toString('utf-8')).toBe('%PDF');
  });
});
