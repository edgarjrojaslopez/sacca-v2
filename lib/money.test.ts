import { describe, expect, it } from 'vitest';
import { dec, formatVes, isBalanced, roundMoney, sumDec, vesToUsdRef } from './money';

describe('dinero decimal', () => {
  it('suma sin deriva de punto flotante', () => {
    expect(sumDec(['0.1', '0.2']).toString()).toBe('0.3');
    expect(sumDec(Array(10).fill('0.1')).toString()).toBe('1');
  });

  it('trata null/undefined como cero', () => {
    expect(dec(null).toString()).toBe('0');
    expect(sumDec([null, undefined, '5.5']).toString()).toBe('5.5');
  });

  it('redondea a 4 decimales', () => {
    expect(roundMoney('1.23455').toString()).toBe('1.2346');
    expect(roundMoney('1.23454').toString()).toBe('1.2345');
  });

  it('detecta comprobantes balanceados y desbalanceados', () => {
    expect(isBalanced(['100.10', '0.20'], ['100.30'])).toBe(true);
    expect(isBalanced(['100.10'], ['100.11'])).toBe(false);
  });

  it('convierte a USD de referencia solo con tasa válida', () => {
    expect(vesToUsdRef('3650', '36.5').toString()).toBe('100');
    expect(vesToUsdRef('3650', '0').toString()).toBe('0');
    expect(vesToUsdRef('3650', null).toString()).toBe('0');
  });

  it('formatea para pantalla', () => {
    expect(formatVes('1234.5')).toContain('1');
  });
});
