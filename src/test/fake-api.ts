import { vi } from 'vitest';
import type { Filament, Sale, Settings, Transaction } from '@/lib/manager/domain';
import { addMonths, installmentDate, splitInstallments } from '@/lib/manager/installments';

/** API falsa em memória, no mesmo contrato do backend (inclui o 422 do estoque). */
export function fakeServer() {
  const state = {
    sales: [] as Sale[],
    transactions: [] as Transaction[],
    /** corpos recebidos em POST /api/installment-purchases */
    installmentPosts: [] as Record<string, unknown>[],
    rejectInstallment: null as string | null,
    filaments: [{ id: 'f1', name: 'PLA Preto', brand: 'Voolt3D', material: 'PLA', color: 'Preto', weight: 1000, minimum: 300, cost: 89.9 }] as Filament[],
    settings: { name: 'Print Up', email: '', phone: '', city: '', theme: 'dark', alerts: true } as Settings,
    down: false,
    rejectSettings: false,
    gate: null as Promise<void> | null,
    calls: [] as string[],
  };
  const reply = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status });
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname } = new URL(String(input));
    const method = init?.method ?? 'GET';
    state.calls.push(`${method} ${pathname}`);
    if (state.down) throw new TypeError('fetch failed');
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (method === 'GET' && pathname === '/api/sales') return reply(state.sales);
    if (method === 'GET' && pathname === '/api/transactions') return reply(state.transactions);
    if (method === 'GET' && pathname === '/api/filaments') return reply(state.filaments);
    if (method === 'GET' && pathname === '/api/stock-movements') return reply([]);
    if (method === 'GET' && pathname === '/api/settings') return reply(state.settings);
    if (method === 'POST' && pathname === '/api/sales') { const sale = { id: `s${state.sales.length + 1}`, ...body }; state.sales.unshift(sale); return reply(sale, 201); }
    if (method === 'DELETE' && pathname.startsWith('/api/sales/')) { state.sales = state.sales.filter((s) => s.id !== pathname.split('/').pop()); return reply(null, 204); }
    if (method === 'POST' && pathname === '/api/installment-purchases') {
      state.installmentPosts.push(body);
      if (state.rejectInstallment) return reply({ message: state.rejectInstallment }, 400);
      const id = `p${state.installmentPosts.length}`;
      const parts = splitInstallments(Math.round(body.totalValue * 100), body.installments);
      parts.forEach((cents, i) => state.transactions.push({
        id: `${id}-t${i + 1}`, description: body.installments > 1 ? `${body.description} (${i + 1}/${body.installments})` : body.description, value: cents / 100, category: body.category, type: 'expense',
        date: installmentDate(body.purchaseDate, addMonths(body.firstMonth, i)), payment: 'Crédito', notes: body.notes, installmentPurchaseId: id, installmentNumber: i + 1, installmentCount: body.installments,
      }));
      return reply({ id }, 201);
    }
    if (method === 'DELETE' && pathname.startsWith('/api/installment-purchases/')) { const id = pathname.split('/').pop(); state.transactions = state.transactions.filter((t) => t.installmentPurchaseId !== id); return reply(null, 204); }
    if (method === 'DELETE' && pathname.startsWith('/api/transactions/')) { const id = pathname.split('/').pop(); state.transactions = state.transactions.filter((t) => t.id !== id); return reply(null, 204); }
    if (method === 'POST' && pathname === '/api/stock-movements') {
      const filament = state.filaments.find((f) => f.id === body.filamentId)!;
      if (body.type === 'consume' && body.quantity > filament.weight) return reply({ message: 'O consumo não pode exceder o estoque disponível.' }, 422);
      filament.weight -= body.quantity;
      return reply({ id: 'm1', ...body }, 201);
    }
    if (method === 'PATCH' && pathname === '/api/settings') {
      if (state.gate) await state.gate;
      if (state.rejectSettings) return reply({ message: 'E-mail inválido.' }, 400);
      state.settings = { ...state.settings, ...body };
      return reply(state.settings);
    }
    return reply({ message: 'não encontrado' }, 404);
  });
  return state;
}
