import { describe, expect, it } from 'vitest';
import { addMonths, installmentDate, installmentSchedule, monthLabel, splitInstallments } from './installments';

// Estes casos são os mesmos do teste do backend: a prévia da tela e o que a API grava nunca podem divergir.
describe('regras de parcelamento (mesmas do backend)', () => {
  it('divide em centavos e a soma das parcelas é sempre exatamente o total', () => {
    expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitInstallments(10000, 4)).toEqual([2500, 2500, 2500, 2500]);
    expect(splitInstallments(100000, 6)).toEqual([16667, 16667, 16667, 16667, 16666, 16666]);
    expect(splitInstallments(5990, 1)).toEqual([5990]);
    for (const total of [1, 7, 99, 100, 12345, 99999, 1000001]) {
      for (const n of [1, 2, 3, 5, 7, 12, 24, 60]) {
        if (total < n) continue;
        const parts = splitInstallments(total, n);
        expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
        expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('soma meses atravessando o ano', () => {
    expect(addMonths('2026-11', 0)).toBe('2026-11');
    expect(addMonths('2026-11', 2)).toBe('2027-01');
    expect(addMonths('2026-12', 14)).toBe('2028-02');
  });

  it('a parcela cai no dia da compra; em meses curtos, no último dia', () => {
    expect(installmentDate('2026-11-15', '2027-02')).toBe('2027-02-15');
    expect(installmentDate('2026-12-31', '2027-02')).toBe('2027-02-28');
    expect(installmentDate('2026-12-31', '2028-02')).toBe('2028-02-29');
  });
});

describe('prévia das parcelas', () => {
  const base = { totalValue: 1000, installments: 6, purchaseDate: '2026-11-26', firstMonth: '2026-12' };

  it('gera mês, data e valor de cada parcela, atravessando o ano', () => {
    const schedule = installmentSchedule(base);
    expect(schedule.map((s) => s.month)).toEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05']);
    expect(schedule.map((s) => s.date)).toEqual(['2026-12-26', '2027-01-26', '2027-02-26', '2027-03-26', '2027-04-26', '2027-05-26']);
    expect(schedule.map((s) => s.value)).toEqual([166.67, 166.67, 166.67, 166.67, 166.66, 166.66]);
    expect(Math.round(schedule.reduce((a, s) => a + s.value, 0) * 100)).toBe(100000);
  });

  it('fica vazia enquanto os dados não formam uma compra válida', () => {
    expect(installmentSchedule({ ...base, totalValue: NaN })).toEqual([]);
    expect(installmentSchedule({ ...base, totalValue: 0 })).toEqual([]);
    expect(installmentSchedule({ ...base, installments: 0 })).toEqual([]);
    expect(installmentSchedule({ ...base, installments: 61 })).toEqual([]);
    expect(installmentSchedule({ ...base, installments: 2.5 })).toEqual([]);
    expect(installmentSchedule({ ...base, totalValue: 0.02, installments: 3 })).toEqual([]); // < R$ 0,01 por parcela
    expect(installmentSchedule({ ...base, purchaseDate: '' })).toEqual([]);
    expect(installmentSchedule({ ...base, totalValue: 0.03, installments: 3 }).map((s) => s.value)).toEqual([0.01, 0.01, 0.01]);
  });

  it('rótulo curto do mês', () => {
    expect(monthLabel('2027-01')).toBe('jan/2027');
    expect(monthLabel('2026-12')).toBe('dez/2026');
  });
});
