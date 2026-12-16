import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const mockFetch = (impl: (url: string, init?: RequestInit) => Response | Promise<Response>) => {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => impl(String(input), init));
  vi.stubGlobal('fetch', fn);
  return fn;
};
afterEach(() => vi.unstubAllGlobals());

describe('cliente da API', () => {
  it('load() busca os cinco recursos e monta o mesmo formato do ManagerData', async () => {
    const settings = { name: 'Loja', email: '', phone: '', city: '', theme: 'light', alerts: false };
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/api/sales')) return json([{ id: 's1' }]);
      if (url.endsWith('/api/transactions')) return json([{ id: 't1' }]);
      if (url.endsWith('/api/filaments')) return json([{ id: 'f1' }]);
      if (url.includes('/api/stock-movements')) return json([{ id: 'm1' }]);
      if (url.endsWith('/api/settings')) return json(settings);
      return json({ message: 'rota inesperada' }, 404);
    });

    const data = await api.load();

    expect(data).toEqual({ sales: [{ id: 's1' }], transactions: [{ id: 't1' }], filaments: [{ id: 'f1' }], movements: [{ id: 'm1' }], settings });
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(fetchMock.mock.calls.every(([url]) => String(url).startsWith('http://localhost:3333/api/'))).toBe(true);
  });

  it('envia JSON nos POSTs e não manda Content-Type nos GETs (evita preflight de CORS)', async () => {
    const fetchMock = mockFetch(() => json({ id: 'x' }, 201));
    await api.createMovement({ filamentId: 'f1', type: 'consume', quantity: 250, date: '2026-11-27', notes: 'Vaso' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('http://localhost:3333/api/stock-movements');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init?.body))).toEqual({ filamentId: 'f1', type: 'consume', quantity: 250, date: '2026-11-27', notes: 'Vaso' });

    mockFetch(() => json([]));
    const getMock = mockFetch(() => json([]));
    await api.load().catch(() => undefined);
    expect(getMock.mock.calls[0]?.[1]).toEqual({ method: 'GET' });
  });

  it('repassa a mensagem em português da API como ApiError, com o status', async () => {
    mockFetch(() => json({ message: 'O consumo não pode exceder o estoque disponível.' }, 422));
    const error = await api.createMovement({ filamentId: 'f1', type: 'consume', quantity: 9999, date: '2026-11-27', notes: '' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe('O consumo não pode exceder o estoque disponível.');
    expect((error as ApiError).status).toBe(422);
  });

  it('usa mensagem genérica quando a resposta de erro não é JSON', async () => {
    mockFetch(() => new Response('<html>Bad gateway</html>', { status: 502 }));
    await expect(api.deleteSale('abc')).rejects.toMatchObject({ message: 'Não foi possível concluir a operação.', status: 502 });
  });

  it('compra parcelada: POST com o corpo completo e DELETE da compra inteira', async () => {
    const fetchMock = mockFetch(() => json({}, 201));
    const input = { description: 'Notebook', category: 'Equipamentos', totalValue: 1000, installments: 6, purchaseDate: '2026-11-26', firstMonth: '2026-12', notes: '' };
    await api.createInstallmentPurchase(input);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('http://localhost:3333/api/installment-purchases');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual(input);

    mockFetch(() => new Response(null, { status: 204 }));
    const del = mockFetch(() => new Response(null, { status: 204 }));
    await api.deleteInstallmentPurchase('abc');
    expect(del.mock.calls[0]![1]?.method).toBe('DELETE');
    expect(String(del.mock.calls[0]![0])).toBe('http://localhost:3333/api/installment-purchases/abc');
  });

  it('servidor fora do ar => ApiError status 0 com mensagem de conexão', async () => {
    mockFetch(() => { throw new TypeError('fetch failed'); });
    await expect(api.load()).rejects.toMatchObject({ status: 0, message: expect.stringContaining('conectar ao servidor') });
  });

  it('204 resolve como undefined e o id é codificado na URL', async () => {
    const fetchMock = mockFetch(() => new Response(null, { status: 204 }));
    await expect(api.deleteTransaction('a/b')).resolves.toBeUndefined();
    expect(String(fetchMock.mock.calls[0]![0])).toBe('http://localhost:3333/api/transactions/a%2Fb');
  });
});
