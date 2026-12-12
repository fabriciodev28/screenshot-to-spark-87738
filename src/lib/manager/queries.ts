import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { managerService, type SalesFilters, type TransactionFilters, type FilamentFilters, type MovementFilters } from './service';

const options = { staleTime: 30_000, retry: 1 };
export const initialPeriod = '2026-11';
export interface RecordFilters { period: string; search: string; filter: string; type: string }
export const managerQueries = {
  records: (mode: 'sales' | 'finance', filters: RecordFilters) => queryOptions({
    ...options, queryKey: ['manager', 'records', mode, filters],
    queryFn: async ({ signal }) => {
      const records = mode === 'sales'
        ? (await managerService.sales({ period: filters.period, search: filters.search, payment: filters.filter }, signal)).map(s => ({ id: s.id, description: s.product, value: s.value, date: s.date, payment: s.payment, category: 'Vendas', type: 'income', notes: s.notes }))
        : await managerService.transactions({ period: filters.period, search: filters.search, category: filters.filter, type: filters.type }, signal);
      return records.sort((a,b) => b.date.localeCompare(a.date));
    },
  }),
  sales: (filters: SalesFilters) => queryOptions({ ...options, queryKey: ['manager', 'sales', filters], queryFn: ({ signal }) => managerService.sales(filters, signal) }),
  transactions: (filters: TransactionFilters) => queryOptions({ ...options, queryKey: ['manager', 'transactions', filters], queryFn: ({ signal }) => managerService.transactions(filters, signal) }),
  filaments: (filters: FilamentFilters = {}) => queryOptions({ ...options, queryKey: ['manager', 'filaments', filters], queryFn: ({ signal }) => managerService.filaments(filters, signal) }),
  movements: (filters: MovementFilters = {}) => queryOptions({ ...options, queryKey: ['manager', 'movements', filters], queryFn: ({ signal }) => managerService.movements(filters, signal) }),
  dashboard: (period: string) => queryOptions({ ...options, queryKey: ['manager', 'dashboard', period], queryFn: ({ signal }) => managerService.dashboard(period, signal) }),
  summary: (period: string) => queryOptions({ ...options, queryKey: ['manager', 'summary', period], queryFn: ({ signal }) => managerService.summary(period, signal) }),
  settings: () => queryOptions({ ...options, queryKey: ['manager', 'settings'], queryFn: ({ signal }) => managerService.settings(signal) }),
};
// All filtered lists and dependent aggregates are invalidated together after a write.
export const invalidateManager = (client: QueryClient) => client.invalidateQueries({ queryKey: ['manager'] });

// External REST reads are browser-only: SSR has no API-origin cookies.
export async function primeManagerPage(client: QueryClient, page: 'dashboard' | 'sales' | 'finance' | 'inventory' | 'settings') {
  if (typeof window === 'undefined') return;
  // Failed reads stay in the Query cache for the page's retryable error boundary.
  const warm = async <T>(task: Promise<T>) => { await task.catch(() => undefined); };
  switch (page) {
    case 'dashboard': await warm(client.ensureQueryData(managerQueries.dashboard(initialPeriod))); break;
    case 'sales':
    case 'finance': await Promise.all([
      warm(client.ensureQueryData(managerQueries.summary(initialPeriod))),
      warm(client.ensureQueryData(managerQueries.records(page, { period: initialPeriod, search: '', filter: 'all', type: 'all' }))),
    ]); break;
    case 'inventory': await warm(client.ensureQueryData(managerQueries.filaments())); break;
    case 'settings': await warm(client.ensureQueryData(managerQueries.settings())); break;
  }
}
