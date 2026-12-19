import Decimal from 'decimal.js';

// Aritmética monetaria decimal (Fase 0). Todo monto que se suma, compara o
// redondea en el servidor debe pasar por aquí; nunca Number/parseFloat.
// La base de datos guarda Decimal(18,4) (montos) y Decimal(18,6) (tasas).

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export type MoneyInput = Decimal | string | number | null | undefined;

export function dec(value: MoneyInput): Decimal {
  if (value === null || value === undefined || value === '') return new Decimal(0);
  // Prisma.Decimal y decimal.js comparten toString(); pasar por string
  // evita convertir a flotante en cualquier punto del camino.
  return new Decimal(value.toString());
}

export function sumDec(values: readonly MoneyInput[]): Decimal {
  let total = new Decimal(0);
  for (const value of values) total = total.plus(dec(value));
  return total;
}

/** Redondea a 4 decimales (precisión Decimal(18,4) de la base de datos). */
export function roundMoney(value: MoneyInput): Decimal {
  return dec(value).toDecimalPlaces(4);
}

/** true si débitos y créditos cuadran exactamente a 4 decimales. */
export function isBalanced(
  debits: readonly MoneyInput[],
  credits: readonly MoneyInput[],
): boolean {
  return roundMoney(sumDec(debits)).equals(roundMoney(sumDec(credits)));
}

/** Convierte VES a USD de referencia; sin tasa válida devuelve 0. */
export function vesToUsdRef(amountVes: MoneyInput, rate: MoneyInput): Decimal {
  const r = dec(rate);
  if (r.lessThanOrEqualTo(0)) return new Decimal(0);
  return roundMoney(dec(amountVes).dividedBy(r));
}

/** Formato para pantalla: es-VE con 2 decimales. Solo presentación. */
export function formatVes(value: MoneyInput): string {
  return dec(value).toNumber().toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
