import { type ManagerData, type Payment } from './domain';
const recent = [
  ['Dragão articulado', 189.9, '2026-11-27', 'Pix'], ['Vaso espiral decorativo', 89.9, '2026-11-26', 'Crédito'], ['Suporte para headset', 59.9, '2026-11-26', 'Pix'], ['Luminária geométrica', 249.9, '2026-11-25', 'Débito'], ['Kit organizador de mesa', 129.9, '2026-11-24', 'Pix'], ['Miniatura personalizada', 159.9, '2026-11-23', 'Dinheiro'], ['Cachepô canelado', 79.9, '2026-11-21', 'Pix'], ['Peças técnicas sob medida', 450, '2026-11-20', 'Transferência'],
] as const;
export function createDemoData(): ManagerData {
  const sales = recent.map((s, i) => ({ id: `sale-${i}`, product: s[0], value: s[1], date: s[2], payment: s[3] as Payment, notes: '' }));
  const transactions: ManagerData['transactions'] = sales.map(s => ({ id: `tx-${s.id}`, description: s.product, value: s.value, date: s.date, payment: s.payment, category: 'Vendas', type: 'income', notes: '', saleId: s.id }));
  const expenses = [['Compra de filamentos', 1280, 'Filamentos', '2026-11-25'], ['Conta de energia', 485.7, 'Energia elétrica', '2026-11-22'], ['Embalagens para envio', 210, 'Embalagens', '2026-11-20'], ['Manutenção da impressora', 320, 'Manutenção', '2026-11-18'], ['Kit de ferramentas', 145, 'Ferramentas', '2026-11-15']] as const;
  expenses.forEach((e, i) => transactions.push({ id: `expense-${i}`, description: e[0], value: e[1], category: e[2], date: e[3], type: 'expense', payment: 'Pix', notes: '' }));
  for (let m = 6; m <= 11; m++) {
    const date = `2026-${String(m).padStart(2, '0')}-10`;
    const amounts = [5800, 7200, 6400, 9100, 10200, 11070.7];
    transactions.push({ id: `past-income-${m}`, description: 'Pedidos e encomendas', value: amounts[m - 6] ?? 0, category: 'Vendas', type: 'income', date, payment: 'Pix', notes: '' });
    if (m < 11) transactions.push({ id: `past-expense-${m}`, description: 'Custos operacionais', value: 2300 + (m - 6) * 330, category: 'Outros', type: 'expense', date, payment: 'Pix', notes: '' });
  }
  return { sales, transactions, filaments: [
    { id: 'f1', name: 'PLA Azul elétrico', brand: 'Bambu Lab', material: 'PLA', color: 'Azul', weight: 2850, minimum: 300, cost: 119.9 },
    { id: 'f2', name: 'PLA Branco', brand: 'Voolt3D', material: 'PLA', color: 'Branco', weight: 3200, minimum: 300, cost: 89.9 },
    { id: 'f3', name: 'PLA Preto', brand: 'Voolt3D', material: 'PLA', color: 'Preto', weight: 180, minimum: 300, cost: 89.9 },
    { id: 'f4', name: 'PETG Transparente', brand: 'eSUN', material: 'PETG', color: 'Transparente', weight: 220, minimum: 300, cost: 109.9 },
    { id: 'f5', name: 'PLA+ Verde', brand: 'eSUN', material: 'PLA+', color: 'Verde', weight: 2150, minimum: 300, cost: 99.9 },
    { id: 'f6', name: 'TPU Cinza', brand: 'Bambu Lab', material: 'TPU', color: 'Cinza', weight: 3800, minimum: 300, cost: 159.9 },
  ], movements: [], settings: { name: 'Print Up', email: '', phone: '', city: '', theme: 'dark', alerts: true } };
}
// Replace this adapter with HTTP calls when the external REST API is available.
export const managerService = { load: createDemoData, save: async (data: ManagerData) => data };
