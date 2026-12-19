'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchLatestExchangeRate } from '../lib/api-client';

export type Currency = 'VES' | 'USD';

interface BcvToggleProps {
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
}

export function BcvToggle({ currency, onCurrencyChange }: BcvToggleProps) {
  const { data: rate } = useQuery({
    queryKey: ['exchangeRate', 'latest'],
    queryFn: fetchLatestExchangeRate,
  });

  return (
    <div>
      <div>
        <button type="button" onClick={() => onCurrencyChange('VES')}>
          VES
        </button>
        <button type="button" onClick={() => onCurrencyChange('USD')}>
          USD
        </button>
      </div>
      {rate ? (
        <p>Tasa BCV (VES por USD): {rate.rate}</p>
      ) : (
        <p>Cargando tasa BCV...</p>
      )}
    </div>
  );
}
