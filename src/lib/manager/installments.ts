/** Regras de compra parcelada. Mantidas idênticas às do backend (src/installments.ts da Print Up API). */
export const MAX_INSTALLMENTS = 60;

/**
 * Divide o total (em centavos) em `count` parcelas que somam exatamente o total.
 * Os centavos que sobram vão, um a um, para as primeiras parcelas (100,00 em 3x => 33,34 + 33,33 + 33,33).
 */
export function splitInstallments(totalCents: number, count: number): number[] {
  const base = Math.floor(totalCents / count);
  const extra = totalCents - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

/** '2026-11' + 3 => '2027-02'. */
export function addMonths(period: string, months: number): string {
  const [year, month] = period.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(year, month - 1 + months, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Dia da cobrança = dia da compra; em meses mais curtos, o último dia do mês (31/01 => 28/02). */
export function installmentDate(purchaseDate: string, period: string): string {
  const day = Number(purchaseDate.slice(8, 10));
  const [year, month] = period.split('-').map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${period}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** '2027-01' => 'jan/2027'. */
export const monthLabel = (period: string) => `${MONTHS[Number(period.slice(5, 7)) - 1] ?? '?'}/${period.slice(0, 4)}`;

export interface ScheduleItem { number: number; month: string; date: string; value: number }
export interface ScheduleInput { totalValue: number; installments: number; purchaseDate: string; firstMonth: string }

/** Prévia das parcelas. Vazia quando os dados ainda não formam uma compra válida (a API faz a validação definitiva). */
export function installmentSchedule({ totalValue, installments, purchaseDate, firstMonth }: ScheduleInput): ScheduleItem[] {
  const cents = Math.round(totalValue * 100);
  const valid =
    Number.isFinite(cents) && cents >= 1 && Number.isInteger(installments) && installments >= 1 && installments <= MAX_INSTALLMENTS && cents >= installments &&
    /^\d{4}-\d{2}-\d{2}$/.test(purchaseDate) && /^\d{4}-\d{2}$/.test(firstMonth);
  if (!valid) return [];
  return splitInstallments(cents, installments).map((value, i) => {
    const month = addMonths(firstMonth, i);
    return { number: i + 1, month, date: installmentDate(purchaseDate, month), value: value / 100 };
  });
}
