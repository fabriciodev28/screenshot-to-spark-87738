import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeServer } from '@/test/fake-api';
import { ManagerProvider, useManager } from './store';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ManagerProvider>{children}</ManagerProvider>
  </QueryClientProvider>
);
const setup = async () => {
  const hook = renderHook(() => useManager(), { wrapper });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
};

let server: ReturnType<typeof fakeServer>;
beforeEach(() => { server = fakeServer(); });
afterEach(() => vi.unstubAllGlobals());

describe('store ligado à API', () => {
  it('começa vazio, carrega os dados da API e expõe o mesmo formato de antes', async () => {
    const hook = renderHook(() => useManager(), { wrapper });
    expect(hook.result.current.loading).toBe(true);
    expect(hook.result.current.data.filaments).toEqual([]);
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    expect(hook.result.current.data.filaments).toHaveLength(1);
    expect(hook.result.current.error).toBeNull();
  });

  it('o período inicial é o mês atual (não mais um mês fixo de demonstração)', async () => {
    const { result } = await setup();
    const now = new Date();
    expect(result.current.period).toBe(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  });

  it('addSale grava e só resolve com a lista já recarregada; removeSale idem', async () => {
    const { result } = await setup();
    await act(() => result.current.actions.addSale({ product: 'Vaso', value: 89.9, date: '2026-11-26', payment: 'Pix', notes: '' }));
    await waitFor(() => expect(result.current.data.sales.map((s) => s.product)).toEqual(['Vaso']));
    expect(server.calls).toContain('POST /api/sales');

    await act(() => result.current.actions.removeSale(result.current.data.sales[0]!.id));
    await waitFor(() => expect(result.current.data.sales).toEqual([]));
  });

  it('rejeita com a mensagem da API e não altera os dados (consumo acima do estoque)', async () => {
    const { result } = await setup();
    let message = '';
    await act(async () => {
      await result.current.actions.addMovement({ filamentId: 'f1', type: 'consume', quantity: 5000, date: '2026-11-27', notes: '' }).catch((e: Error) => { message = e.message; });
    });
    expect(message).toBe('O consumo não pode exceder o estoque disponível.');
    expect(result.current.data.filaments[0]!.weight).toBe(1000);

    await act(() => result.current.actions.addMovement({ filamentId: 'f1', type: 'consume', quantity: 250, date: '2026-11-27', notes: 'Vaso' }));
    await waitFor(() => expect(result.current.data.filaments[0]!.weight).toBe(750));
  });

  it('compra parcelada: grava, recarrega as parcelas; excluir a compra remove todas', async () => {
    const { result } = await setup();
    await act(() => result.current.actions.addInstallmentPurchase({ description: 'Notebook', category: 'Equipamentos', totalValue: 100, installments: 3, purchaseDate: '2026-11-26', firstMonth: '2026-12', notes: '' }));
    await waitFor(() => expect(result.current.data.transactions).toHaveLength(3));
    expect(result.current.data.transactions.map((t) => [t.description, t.value, t.date])).toEqual([
      ['Notebook (1/3)', 33.34, '2026-12-26'], ['Notebook (2/3)', 33.33, '2027-01-26'], ['Notebook (3/3)', 33.33, '2027-02-26'],
    ]);
    expect(result.current.data.transactions.every((t) => t.installmentPurchaseId === 'p1' && t.installmentCount === 3)).toBe(true);

    await act(() => result.current.actions.removeInstallmentPurchase('p1'));
    await waitFor(() => expect(result.current.data.transactions).toEqual([]));
  });

  it('configurações: o tema muda na hora (antes da resposta da API) e depois é confirmado', async () => {
    const { result } = await setup();
    let release!: () => void;
    server.gate = new Promise<void>((resolve) => { release = resolve; });

    let pending!: Promise<void>;
    act(() => { pending = result.current.actions.saveSettings({ theme: 'light' }); });
    await waitFor(() => expect(result.current.data.settings.theme).toBe('light'));
    expect(server.settings.theme).toBe('dark'); // a API ainda não respondeu

    release();
    await act(() => pending);
    expect(server.settings.theme).toBe('light');
    await waitFor(() => expect(result.current.data.settings.theme).toBe('light'));
  });

  it('configurações: se a API recusar, desfaz a mudança otimista e propaga a mensagem', async () => {
    const { result } = await setup();
    let release!: () => void;
    server.gate = new Promise<void>((resolve) => { release = resolve; });
    server.rejectSettings = true;

    let outcome!: Promise<string>;
    act(() => { outcome = result.current.actions.saveSettings({ theme: 'light' }).then(() => 'ok', (e: Error) => e.message); });
    await waitFor(() => expect(result.current.data.settings.theme).toBe('light')); // mudou na hora...

    release();
    await act(async () => { expect(await outcome).toBe('E-mail inválido.'); });
    await waitFor(() => expect(result.current.data.settings.theme).toBe('dark')); // ...e voltou
  });

  it('servidor fora do ar na primeira carga => error preenchido; reload() recupera quando volta', async () => {
    server.down = true;
    const hook = renderHook(() => useManager(), { wrapper });
    await waitFor(() => expect(hook.result.current.error).toContain('conectar ao servidor'));
    expect(hook.result.current.data.sales).toEqual([]);

    server.down = false;
    act(() => hook.result.current.reload());
    await waitFor(() => expect(hook.result.current.error).toBeNull());
    expect(hook.result.current.data.filaments).toHaveLength(1);
  });
});
