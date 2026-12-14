import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeServer } from '@/test/fake-api';
import { InventoryPage } from './inventory';
import { RecordsPage } from './records';
import { SettingsPage } from './settings';
import { ManagerProvider } from './store';

const app = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ManagerProvider>{ui}</ManagerProvider>
    </QueryClientProvider>,
  );

let server: ReturnType<typeof fakeServer>;
beforeEach(() => { server = fakeServer(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('telas ligadas à API (formulários reais)', () => {
  it('Vendas: registra pela tela, envia à API e a venda aparece; excluir remove', async () => {
    app(<RecordsPage mode="sales" />);
    fireEvent.click(await screen.findByRole('button', { name: /registrar venda/i }));
    fireEvent.change(await screen.findByLabelText('Nome do produto'), { target: { value: 'Teste UI' } });
    fireEvent.change(screen.getByLabelText('Valor (R$)'), { target: { value: '123.45' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar registro/i }));

    expect(await screen.findByText('Teste UI')).toBeInTheDocument();
    expect(server.sales).toHaveLength(1);
    expect(server.sales[0]).toMatchObject({ product: 'Teste UI', value: 123.45, payment: 'Pix', notes: '' });

    fireEvent.click(screen.getByRole('button', { name: 'Excluir Teste UI' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir registro' }));
    await waitFor(() => expect(screen.queryByText('Teste UI')).not.toBeInTheDocument());
    expect(server.sales).toHaveLength(0);
  });

  it('Estoque: mostra no formulário o erro vindo da API e, com valor válido, fecha e baixa o saldo', async () => {
    app(<InventoryPage />);
    const card = (await screen.findByText('PLA Preto')).closest('article')!;

    fireEvent.click(within(card).getByRole('button', { name: /consumo/i }));
    fireEvent.change(await screen.findByLabelText('Quantidade (g)'), { target: { value: '99999' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar registro/i }));
    expect((await screen.findByRole('alert')).textContent).toBe('O consumo não pode exceder o estoque disponível.');
    expect(server.filaments[0]!.weight).toBe(1000);

    fireEvent.change(screen.getByLabelText('Quantidade (g)'), { target: { value: '250' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar registro/i }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(server.filaments[0]!.weight).toBe(750);
    expect(await within(card).findByText('750')).toBeInTheDocument();
  });

  it('Configurações: os campos já abrem com os valores da API e salvar envia o PATCH', async () => {
    server.settings.name = 'Minha Loja 3D';
    app(<SettingsPage />);
    await waitFor(() => expect((screen.getByLabelText('Nome da loja') as HTMLInputElement).value).toBe('Minha Loja 3D'));

    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'Horizonte' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar configurações/i }));
    await waitFor(() => expect(server.settings.city).toBe('Horizonte'));

    fireEvent.click(screen.getByRole('button', { name: /claro/i }));
    await waitFor(() => expect(server.settings.theme).toBe('light'));
  });
});
