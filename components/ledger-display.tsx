'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchLedger } from '../lib/api-client';

interface LedgerDisplayProps {
  memberId: string;
}

export function LedgerDisplay({ memberId }: LedgerDisplayProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['ledger', memberId],
    queryFn: () => fetchLedger(memberId),
  });

  if (isLoading) {
    return <p>Cargando movimientos...</p>;
  }

  if (isError || !data) {
    return <p>No se pudo cargar el ledger.</p>;
  }

  const transactions = data.transactions ?? [];

  if (transactions.length === 0) {
    return <p>No hay movimientos registrados.</p>;
  }

  return (
    <section>
      <h2>Movimientos</h2>
      <ul>
        {transactions.map((entry, index) => (
          <li key={entry.id ?? `${entry.transactionType}-${index}`}>
            <span>{entry.transactionType}</span>
            <span>{entry.amountVes}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
