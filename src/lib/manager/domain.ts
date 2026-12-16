export type Payment = 'Pix' | 'Dinheiro' | 'Crédito' | 'Débito' | 'Transferência' | 'Outros';
export const payments: Payment[] = ['Pix', 'Dinheiro', 'Crédito', 'Débito', 'Transferência', 'Outros'];
export const expenseCategories = ['Filamentos', 'Energia elétrica', 'Embalagens', 'Manutenção', 'Equipamentos', 'Ferramentas', 'Outros'];
export interface Sale { id: string; product: string; value: number; date: string; payment: Payment; notes: string; financialEntryId?: string }
export interface Transaction { id: string; description: string; value: number; category: string; type: 'income' | 'expense'; date: string; payment: Payment; notes: string; saleId?: string; installmentPurchaseId?: string; installmentNumber?: number; installmentCount?: number }
export interface Filament { id: string; name: string; brand: string; material: string; color: string; weight: number; minimum: number; cost: number }
export interface StockMovement { id: string; filamentId: string; type: 'purchase' | 'consume' | 'adjust'; quantity: number; date: string; notes: string; cost: number; previousWeight: number; resultingWeight: number }
export interface Settings { name: string; email: string; phone: string; city: string; theme: 'dark' | 'light'; alerts: boolean }
export interface ManagerData { sales: Sale[]; transactions: Transaction[]; filaments: Filament[]; movements: StockMovement[]; settings: Settings }
export const money = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
export const number = (n: number, digits = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const dateLabel = (date: string) => date.split('-').reverse().join('/');
export const inPeriod = (date: string, period: string) => date.startsWith(period);
export function totals(data: ManagerData, period: string) {
  const rows = data.transactions.filter(t => inPeriod(t.date, period));
  const income = rows.filter(t => t.type === 'income').reduce((a, t) => a + t.value, 0);
  const expense = rows.filter(t => t.type === 'expense').reduce((a, t) => a + t.value, 0);
  const sales = data.sales.filter(t => inPeriod(t.date, period));
  const sold = sales.reduce((a, t) => a + t.value, 0);
  return { income, expense, result: income - expense, weight: data.filaments.reduce((a, f) => a + f.weight, 0) / 1000, count: sales.length, sold, average: sales.length ? sold / sales.length : 0 };
}
export function stockWeight(current: number, type: StockMovement['type'], quantity: number, justification: string) {
  if (!Number.isFinite(quantity) || quantity < 0) throw new Error('Informe uma quantidade válida.');
  if (type !== 'adjust' && quantity === 0) throw new Error('A quantidade deve ser maior que zero.');
  if (type === 'adjust' && !justification.trim()) throw new Error('A justificativa é obrigatória para ajustar o estoque.');
  if (type === 'consume' && quantity > current) throw new Error('O consumo não pode exceder o estoque disponível.');
  return type === 'purchase' ? current + quantity : type === 'consume' ? current - quantity : quantity;
}
