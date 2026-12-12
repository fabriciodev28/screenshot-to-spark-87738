import { z } from 'zod';
import { dashboardSchema, filamentSchema, movementSchema, saleSchema, settingsSchema, summarySchema, transactionSchema } from './contracts';
import type { Filament, Sale, Settings, StockMovement, Transaction } from './domain';

export interface SalesFilters { period: string; search?: string; payment?: string }
export interface TransactionFilters { period: string; search?: string; category?: string; type?: string }
export interface FilamentFilters { search?: string; material?: string; low?: boolean }
export interface MovementFilters { filamentId?: string; limit?: number }
export type NewSale = Omit<Sale, 'id' | 'financialEntryId'>;
export type NewTransaction = Omit<Transaction, 'id' | 'saleId'>;
export type NewFilament = Omit<Filament, 'id'>;
export type NewMovement = Omit<StockMovement, 'id' | 'previousWeight' | 'resultingWeight'>;
export type ManagerCommand =
  | { kind: 'sale'; data: NewSale }
  | { kind: 'transaction'; data: NewTransaction }
  | { kind: 'filament'; data: NewFilament }
  | { kind: 'movement'; data: NewMovement }
  | { kind: 'deleteSale'; id: string }
  | { kind: 'deleteTransaction'; id: string }
  | { kind: 'settings'; data: Partial<Settings> };

// VITE_API_BASE_URL is the API origin (optionally including a deployment prefix).
const apiBase = (import.meta.env['VITE_API_BASE_URL'] as string | undefined)?.replace(/\/+$/, '') ?? '';
type Parameters = Record<string, string | number | boolean | undefined>;
function url(path: string, params: Parameters = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== 'all' && value !== false) query.set(key, String(value));
  }
  return `${apiBase}/api/${path}${query.size ? `?${query}` : ''}`;
}
async function request(path: string, options: { method?: string; body?: unknown; params?: Parameters; signal?: AbortSignal } = {}) {
  const response = await fetch(url(path, options.params), {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json', ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  });
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const message = payload && typeof payload === 'object' && 'message' in payload ? payload.message : null;
    throw new Error(typeof message === 'string' ? message : `Não foi possível acessar a API (HTTP ${response.status}).`);
  }
  if (response.status === 204 || (options.method && options.method !== 'GET')) return undefined;
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('A API não retornou JSON. Verifique o endereço do serviço.');
  const payload: unknown = await response.json();
  return payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload;
}
async function read<T>(path: string, schema: z.ZodType<T>, params: Parameters, signal?: AbortSignal): Promise<T> {
  const payload = await request(path, { params, ...(signal ? { signal } : {}) });
  const result = schema.safeParse(payload);
  if (!result.success) throw new Error(`A resposta de /api/${path} não corresponde ao formato esperado.`);
  return result.data;
}
export const managerService = {
  sales: (filters: SalesFilters, signal?: AbortSignal) => read('sales', z.array(saleSchema), { ...filters }, signal),
  transactions: (filters: TransactionFilters, signal?: AbortSignal) => read('transactions', z.array(transactionSchema), { ...filters }, signal),
  filaments: (filters: FilamentFilters = {}, signal?: AbortSignal) => read('filaments', z.array(filamentSchema), { ...filters }, signal),
  movements: (filters: MovementFilters = {}, signal?: AbortSignal) => read('stock-movements', z.array(movementSchema), { ...filters }, signal),
  dashboard: (period: string, signal?: AbortSignal) => read('dashboard', dashboardSchema, { period }, signal),
  summary: (period: string, signal?: AbortSignal) => read('summary', summarySchema, { period }, signal),
  settings: (signal?: AbortSignal) => read('settings', settingsSchema, {}, signal),
  async execute(command: ManagerCommand): Promise<void> {
    switch (command.kind) {
      case 'sale': await request('sales', { method: 'POST', body: command.data }); break;
      case 'transaction': await request('transactions', { method: 'POST', body: command.data }); break;
      case 'filament': await request('filaments', { method: 'POST', body: command.data }); break;
      case 'movement': await request('stock-movements', { method: 'POST', body: command.data }); break;
      case 'deleteSale': await request(`sales/${encodeURIComponent(command.id)}`, { method: 'DELETE' }); break;
      case 'deleteTransaction': await request(`transactions/${encodeURIComponent(command.id)}`, { method: 'DELETE' }); break;
      case 'settings': await request('settings', { method: 'PATCH', body: command.data }); break;
    }
  },
};
