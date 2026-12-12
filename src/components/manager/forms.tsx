import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { payments, expenseCategories, stockWeight, type Payment, type StockMovement } from '@/lib/manager/domain';
import { useManager, useManagerMutation } from './store';
import { useQuery } from '@tanstack/react-query';
import { managerQueries } from '@/lib/manager/queries';
import { toast } from 'sonner';
export type FormKind = 'transaction' | 'sale' | 'filament' | 'purchase' | 'consume' | 'adjust';
const titles: Record<FormKind, string> = { transaction: 'Nova movimentação', sale: 'Registrar venda', filament: 'Cadastrar filamento', purchase: 'Registrar compra', consume: 'Registrar consumo', adjust: 'Ajustar estoque' };
export function EntryDialog({ kind, close, filamentId }: { kind: FormKind | null; close: () => void; filamentId?: string }) {
  return <Dialog open={kind !== null} onOpenChange={open => { if (!open) close(); }}><DialogContent>{kind && <EntryForm key={`${kind}-${filamentId ?? ''}`} kind={kind} close={close} {...(filamentId ? { filamentId } : {})} />}</DialogContent></Dialog>;
}
function EntryForm({ kind, close, filamentId }: { kind: FormKind; close: () => void; filamentId?: string }) {
  const { period } = useManager();
  const mutation = useManagerMutation();
  const filaments = useQuery({ ...managerQueries.filaments(), enabled: ['purchase', 'consume', 'adjust'].includes(kind) });
  const data = { filaments: filaments.data ?? [] };
  const [type, setType] = useState('expense');
  const [error, setError] = useState('');
  const stock = ['purchase', 'consume', 'adjust'].includes(kind);
  const field = (label: string, name: string, inputType = 'text', options?: string[], full = false, defaultValue = '') => <label className={`form-field ${full ? 'full' : ''}`} key={name}>{label}{options ? <select className="field-input" name={name} defaultValue={defaultValue || options[0]}>{options.map(o => <option key={o}>{o}</option>)}</select> : inputType === 'textarea' ? <textarea className="field-input" name={name} required={kind === 'adjust'} /> : <input className="field-input" name={name} type={inputType} defaultValue={defaultValue} required={name !== 'notes'} {...(inputType === 'number' ? { min: kind === 'adjust' || name === 'minimum' || name === 'weight' ? 0 : 0.01, step: '0.01' } : {})} />}</label>;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (mutation.isPending) return; setError(''); const f = new FormData(e.currentTarget);
    const str = (key: string) => String(f.get(key) ?? '').trim();
    const num = (key: string) => Number(f.get(key));
    const date = str('date');
    const payment = str('payment') as Payment;
    const notes = str('notes');
    try {
      if (stock) {
        const selected = data.filaments.find(item => item.id === str('filamentId'));
        if (!selected) throw new Error('Selecione um filamento.');
        const moveType = kind as StockMovement['type'];
        const quantity = num('quantity');
        stockWeight(selected.weight, moveType, quantity, notes);
        const cost = kind === 'purchase' ? num('value') : 0;
        await mutation.mutateAsync({ kind: 'movement', data: { filamentId: selected.id, type: moveType, quantity, notes, date, cost } });
      } else if (kind === 'sale') {
        await mutation.mutateAsync({ kind: 'sale', data: { product: str('product'), value: num('value'), date, payment, notes } });
      } else if (kind === 'transaction') {
        await mutation.mutateAsync({ kind: 'transaction', data: { description: str('description'), value: num('value'), category: str('category'), type: type as 'income' | 'expense', date, payment, notes } });
      } else {
        await mutation.mutateAsync({ kind: 'filament', data: { name: str('name'), brand: str('brand'), material: str('material'), color: str('color'), weight: num('weight'), minimum: num('minimum'), cost: num('cost') } });
      }
      toast.success('Registro salvo com sucesso.'); close();
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar.'); }
  }
  return <><DialogTitle>{titles[kind]}</DialogTitle><DialogDescription>Preencha os dados do registro.</DialogDescription><form onSubmit={submit}><fieldset disabled={mutation.isPending} className="border-0 p-0 min-w-0"><div className="form-grid">
    {kind === 'transaction' && <><label className="form-field full">Tipo<select className="field-input" value={type} onChange={e => setType(e.target.value)}><option value="expense">Despesa</option><option value="income">Entrada</option></select></label>{field('Descrição', 'description', 'text', undefined, true)}{field('Categoria', 'category', 'text', type === 'expense' ? expenseCategories : ['Vendas', 'Outros recebimentos'])}</>}
    {kind === 'sale' && field('Nome do produto', 'product', 'text', undefined, true)}
    {(kind === 'sale' || kind === 'transaction') && <>{field('Valor (R$)', 'value', 'number')}{field('Data', 'date', 'date', undefined, false, `${period}-27`)}{field('Forma de pagamento', 'payment', 'text', payments)}{field('Observações', 'notes', 'textarea', undefined, true)}</>}
    {kind === 'filament' && <>{field('Nome', 'name')}{field('Marca', 'brand')}{field('Material', 'material', 'text', ['PLA', 'PLA+', 'PETG', 'ABS', 'TPU', 'Resina', 'Outros'])}{field('Cor', 'color')}{field('Peso atual (g)', 'weight', 'number')}{field('Peso mínimo para alerta (g)', 'minimum', 'number', undefined, false, '300')}{field('Custo por quilograma (R$)', 'cost', 'number')}</>}
    {stock && <><label className="form-field full">Filamento<select className="field-input" name="filamentId" defaultValue={filamentId || data.filaments[0]?.id}>{data.filaments.map(item => <option key={item.id} value={item.id}>{item.name} · {item.weight} g</option>)}</select></label>{field(kind === 'adjust' ? 'Novo peso disponível (g)' : 'Quantidade (g)', 'quantity', 'number')}{kind === 'purchase' && field('Valor total pago (R$)', 'value', 'number')}{field('Data', 'date', 'date', undefined, false, `${period}-27`)}{field(kind === 'adjust' ? 'Justificativa' : kind === 'consume' ? 'Descrição da utilização' : 'Observações', 'notes', 'textarea', undefined, true)}</>}
  </div>{stock && filaments.isPending && <p role="status">Carregando filamentos…</p>}{stock && filaments.error && <p role="alert" className="form-error">{filaments.error.message}</p>}{error && <p role="alert" className="form-error">{error}</p>}<div className="form-actions"><Button variant="outline" type="button" onClick={close}>Cancelar</Button><Button type="submit" disabled={stock && (!filaments.data?.length || filaments.isError)}>{mutation.isPending ? 'Salvando…' : 'Salvar registro'}</Button></div></fieldset></form></>;
}
