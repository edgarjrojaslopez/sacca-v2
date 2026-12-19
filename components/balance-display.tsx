'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchBalance } from '../lib/api-client';
import { Currency } from './bcv-toggle';

interface BalanceDisplayProps {
  memberId: string;
  currency?: Currency;
  rate?: number;
}

export function BalanceDisplay({ memberId, currency = 'VES', rate }: BalanceDisplayProps) {
  const {
    data: balance,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['balance', memberId, currency],
    queryFn: () => fetchBalance(memberId),
  });

  if (isLoading) {
    return <p>Cargando balance...</p>;
  }

  if (isError || !balance) {
    return <p>No se pudo cargar el balance.</p>;
  }

  const toDisplayValue = (amountVes: number): number => {
    if (currency === 'USD' && rate && rate > 0) {
      return amountVes / rate;
    }
    return amountVes;
  };

  const field = (label: string, amountVes: number) => (
    <div>
      <dt>{label}</dt>
      <dd>{toDisplayValue(amountVes)}</dd>
    </div>
  );

  return (
    <section>
      <h2>Balance operativo</h2>
      <dl>
        {field('Contribución del socio', balance.memberContributionVes)}
        {field('Contribución patronal', balance.employerContributionVes)}
        {field('Ahorro voluntario', balance.voluntarySavingsVes)}
        {field('Dividendos', balance.dividendsVes)}
        {field('Bloqueado', balance.blockedAmountVes)}
      </dl>
    </section>
  );
}
