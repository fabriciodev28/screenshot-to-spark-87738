import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addMonths, monthLabel } from '@/lib/manager/installments';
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

describe('Compra parcelada (Financeiro)', () => {
  const pad = (n: number) => String(n).padStart(2, '0');
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const todayStr = `${thisMonth}-${pad(now.getDate())}`;
  const dialog = () => within(screen.getByRole('dialog'));

  async function openAndFill(over: { total?: string; count?: string } = {}) {
    app(<RecordsPage mode="finance" />);
    fireEvent.click(await screen.findByRole('button', { name: /compra parcelada/i }));
    fireEvent.change(await screen.findByLabelText('Descrição'), { target: { value: 'Notebook' } });
    fireEvent.change(screen.getByLabelText('Valor total (R$)'), { target: { value: over.total ?? '100' } });
    if (over.count) fireEvent.change(screen.getByLabelText('Quantidade de parcelas'), { target: { value: over.count } });
  }
  const submit = () => fireEvent.click(screen.getByRole('button', { name: /registrar compra parcelada/i }));

  it('mostra a prévia mês a mês, com os centavos que sobram nas primeiras parcelas', async () => {
    await openAndFill();
    expect(dialog().getByText(/1x de R\$\s33,34 e 2x de R\$\s33,33/)).toBeInTheDocument();
    expect(dialog().getByText(new RegExp(`${monthLabel(thisMonth)} a ${monthLabel(addMonths(thisMonth, 2))}`))).toBeInTheDocument();
    const items = within(dialog().getByRole('list', { name: 'Prévia das parcelas' })).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]!.textContent).toContain('1/3');
    expect(items[2]!.textContent).toContain(monthLabel(addMonths(thisMonth, 2)));
  });

  it('"fatura já fechou" empurra a primeira parcela para o mês seguinte', async () => {
    await openAndFill();
    const monthSelect = screen.getByLabelText('Mês da primeira parcela') as HTMLSelectElement;
    expect(monthSelect.value).toBe(thisMonth.slice(5));

    fireEvent.click(screen.getByLabelText(/fatura deste mês já fechou/i));
    expect(monthSelect.value).toBe(addMonths(thisMonth, 1).slice(5));
    expect(dialog().getByText(new RegExp(`${monthLabel(addMonths(thisMonth, 1))} a ${monthLabel(addMonths(thisMonth, 3))}`))).toBeInTheDocument();

    submit();
    await waitFor(() => expect(server.installmentPosts).toHaveLength(1));
    expect(server.installmentPosts[0]).toEqual({ description: 'Notebook', category: 'Filamentos', totalValue: 100, installments: 3, purchaseDate: todayStr, firstMonth: addMonths(thisMonth, 1), notes: '' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('o mês da primeira parcela pode ser escolhido à mão (e desmarca o atalho)', async () => {
    await openAndFill({ total: '600', count: '6' });
    const target = addMonths(thisMonth, 2);
    fireEvent.click(screen.getByLabelText(/fatura deste mês já fechou/i));
    fireEvent.change(screen.getByLabelText('Mês da primeira parcela'), { target: { value: target.slice(5) } });
    fireEvent.change(screen.getByLabelText('Ano da primeira parcela'), { target: { value: target.slice(0, 4) } });
    expect((screen.getByLabelText(/fatura deste mês já fechou/i) as HTMLInputElement).checked).toBe(false);
    fireEvent.change(screen.getByLabelText('Tipo de compra'), { target: { value: 'Equipamentos' } });

    submit();
    await waitFor(() => expect(server.installmentPosts).toHaveLength(1));
    expect(server.installmentPosts[0]).toMatchObject({ category: 'Equipamentos', totalValue: 600, installments: 6, purchaseDate: todayStr, firstMonth: target });
  });

  it('sem fatura fechada, a 1ª parcela cai no mês atual e aparece na lista; as futuras só nos outros meses', async () => {
    await openAndFill();
    submit();
    expect(await screen.findByText('Notebook (1/3)')).toBeInTheDocument();
    expect(screen.queryByText('Notebook (2/3)')).not.toBeInTheDocument(); // cai no mês seguinte
    expect(server.transactions.map((t) => t.description)).toEqual(['Notebook (1/3)', 'Notebook (2/3)', 'Notebook (3/3)']);
    expect(server.transactions.every((t) => t.payment === 'Crédito' && t.type === 'expense')).toBe(true);
  });

  it('não deixa a 1ª parcela ser anterior ao mês da compra (e não chama a API)', async () => {
    await openAndFill();
    fireEvent.change(screen.getByLabelText('Data da compra'), { target: { value: '2030-03-15' } });
    expect((screen.getByLabelText('Mês da primeira parcela') as HTMLSelectElement).value).toBe('03'); // acompanha a data da compra
    fireEvent.change(screen.getByLabelText('Mês da primeira parcela'), { target: { value: '01' } });
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe('A primeira parcela não pode ser anterior ao mês da compra.');
    expect(server.installmentPosts).toHaveLength(0);
  });

  it('mostra no formulário o erro devolvido pela API e mantém o diálogo aberto', async () => {
    server.rejectInstallment = 'O valor total é pequeno demais para esta quantidade de parcelas.';
    await openAndFill();
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe('O valor total é pequeno demais para esta quantidade de parcelas.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('excluir uma parcela: pergunta se é só ela ou a compra inteira', async () => {
    await openAndFill();
    submit();
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir Notebook (1/3)' }));
    expect(await screen.findByText(/parcela 1 de 3 de uma compra parcelada/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Excluir só esta parcela' }));
    await waitFor(() => expect(screen.queryByText('Notebook (1/3)')).not.toBeInTheDocument());
    expect(server.transactions.map((t) => t.description)).toEqual(['Notebook (2/3)', 'Notebook (3/3)']); // as outras ficam
  });

  it('excluir a compra inteira remove todas as parcelas, inclusive as de outros meses', async () => {
    await openAndFill();
    submit();
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir Notebook (1/3)' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir compra inteira' }));
    await waitFor(() => expect(screen.queryByText('Notebook (1/3)')).not.toBeInTheDocument());
    expect(server.transactions).toEqual([]);
  });

  it('despesa comum continua com o diálogo de exclusão simples', async () => {
    server.transactions.push({ id: 'x1', description: 'Conta de luz', value: 100, category: 'Energia elétrica', type: 'expense', date: `${thisMonth}-05`, payment: 'Pix', notes: '' });
    app(<RecordsPage mode="finance" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir Conta de luz' }));
    expect(await screen.findByText('Excluir registro?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Excluir compra inteira' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir registro' }));
    await waitFor(() => expect(server.transactions).toEqual([]));
  });
});

describe('Estoque: cor do filamento no card', () => {
  const filament = (id: string, name: string, color: string) => ({ id, name, brand: 'Marca', material: 'PLA', color, weight: 1000, minimum: 300, cost: 90 });
  const cardOf = async (name: string) => (await screen.findByText(name)).closest('article')!;

  it('cada card mostra a amostra da cor do seu filamento', async () => {
    server.filaments.push(filament('f2', 'PLA Azul elétrico', 'Azul'), filament('f3', 'PETG Cristal', 'Transparente'));
    app(<InventoryPage />);

    const black = within(await cardOf('PLA Preto')).getByTitle('Cor: Preto');
    expect(black).toHaveAttribute('data-known', 'true');
    expect(black).toHaveStyle({ background: '#161616' });

    const blueCard = await cardOf('PLA Azul elétrico');
    expect(within(blueCard).getByTitle('Cor: Azul')).toHaveStyle({ background: '#2563eb' });
    expect(within(blueCard).queryByTitle('Cor: Preto')).not.toBeInTheDocument(); // não vaza entre cards

    expect(within(await cardOf('PETG Cristal')).getByTitle('Cor: Transparente')).toHaveAttribute('data-known', 'true');
    expect(document.querySelectorAll('article [data-known]')).toHaveLength(3); // uma amostra por card
  });

  it('cor desconhecida vira amostra tracejada, sem inventar uma cor; o nome continua escrito no card', async () => {
    server.filaments.push(filament('f2', 'Filamento Raro', 'Xyzzy'));
    app(<InventoryPage />);
    const card = await cardOf('Filamento Raro');
    const swatch = within(card).getByTitle('Cor: Xyzzy (sem amostra)');
    expect(swatch).toHaveAttribute('data-known', 'false');
    expect(swatch.getAttribute('style')).toBeNull();
    expect(within(card).getByText(/PLA · Xyzzy/)).toBeInTheDocument();
  });
});
