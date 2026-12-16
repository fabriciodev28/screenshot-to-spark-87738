import type { Filament, ManagerData, Sale, Settings, StockMovement, Transaction } from './domain';

/** URL da Print Up API. Defina VITE_API_URL no ambiente (veja .env.example). */
const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3333').replace(/\/+$/, '');

/** Erro com a mensagem em português vinda da API, pronta para exibir em toast ou formulário. */
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      // Só envia Content-Type quando há corpo: GET simples não dispara preflight de CORS.
      ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.', 0);
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(payload?.message ?? 'Não foi possível concluir a operação.', response.status);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export type NewSale = Pick<Sale, 'product' | 'value' | 'date' | 'payment' | 'notes'> & { createFinancialEntry?: boolean };
export type NewTransaction = Omit<Transaction, 'id' | 'saleId'>;
export type NewFilament = Omit<Filament, 'id'>;
export type NewMovement = Pick<StockMovement, 'filamentId' | 'type' | 'quantity' | 'date' | 'notes'> & { cost?: number; registerExpense?: boolean };
export type SettingsPatch = Partial<Settings>;
/** Compra no crédito parcelada: a API cria uma despesa por parcela, cada uma no seu mês. */
export interface NewInstallmentPurchase { description: string; category: string; totalValue: number; installments: number; purchaseDate: string; firstMonth: string; notes: string }

export const api = {
  /** Carrega tudo o que as telas precisam, no mesmo formato do antigo createDemoData(). */
  async load(): Promise<ManagerData> {
    const [sales, transactions, filaments, movements, settings] = await Promise.all([
      request<Sale[]>('GET', '/api/sales'),
      request<Transaction[]>('GET', '/api/transactions'),
      request<Filament[]>('GET', '/api/filaments'),
      request<StockMovement[]>('GET', '/api/stock-movements?limit=1000'),
      request<Settings>('GET', '/api/settings'),
    ]);
    return { sales, transactions, filaments, movements, settings };
  },
  createSale: (input: NewSale) => request<Sale>('POST', '/api/sales', input),
  deleteSale: (id: string) => request<void>('DELETE', `/api/sales/${encodeURIComponent(id)}`),
  createTransaction: (input: NewTransaction) => request<Transaction>('POST', '/api/transactions', input),
  deleteTransaction: (id: string) => request<void>('DELETE', `/api/transactions/${encodeURIComponent(id)}`),
  createInstallmentPurchase: (input: NewInstallmentPurchase) => request<unknown>('POST', '/api/installment-purchases', input),
  deleteInstallmentPurchase: (id: string) => request<void>('DELETE', `/api/installment-purchases/${encodeURIComponent(id)}`),
  createFilament: (input: NewFilament) => request<Filament>('POST', '/api/filaments', input),
  createMovement: (input: NewMovement) => request<StockMovement>('POST', '/api/stock-movements', input),
  updateSettings: (patch: SettingsPatch) => request<Settings>('PATCH', '/api/settings', patch),
};
