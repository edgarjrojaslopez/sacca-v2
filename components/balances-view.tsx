'use client';

import { useState } from 'react';
import { BalanceDisplay } from './balance-display';
import { BcvToggle, Currency } from './bcv-toggle';

export function BalancesView() {
  const [currency, setCurrency] = useState<Currency>('VES');

  return (
    <section>
      <BcvToggle currency={currency} onCurrencyChange={setCurrency} />
      <BalanceDisplay memberId="member-operational-001" currency={currency} />
    </section>
  );
}
