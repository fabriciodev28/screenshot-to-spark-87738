import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { expenseCategories, money, dateLabel } from '@/lib/manager/domain';
import { MAX_INSTALLMENTS, addMonths, installmentSchedule, monthLabel } from '@/lib/manager/installments';
import { useManager } from './store';
import { toast } from 'sonner';

const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const pad = (n: number) => String(n).padStart(2, '0');
const today = () => { const now = new Date(); return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`; };

export function InstallmentDialog({ open, close }: { open: boolean; close: () => void }) {
  return <Dialog open={open} onOpenChange={o => { if (!o) close(); }}><DialogContent>{open && <InstallmentForm close={close} />}</DialogContent></Dialog>;
}

function InstallmentForm({ close }: { close: () => void }) {
  const { actions } = useManager();
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(expenseCategories[0] ?? 'Outros');
  const [total, setTotal] = useState('');
  const [count, setCount] = useState('3');
  const [purchaseDate, setPurchaseDate] = useState(today);
  const [closed, setClosed] = useState(false);
  const [override, setOverride] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Mês da 1ª parcela: o escolhido à mão; senão o mês da compra, ou o seguinte quando a fatura já fechou.
  const purchaseMonth = purchaseDate.slice(0, 7);
  const firstMonth = override ?? (closed ? addMonths(purchaseMonth, 1) : purchaseMonth);
  const [firstYear = '', firstMonthNumber = ''] = firstMonth.split('-');
  const baseYear = Number(purchaseMonth.slice(0, 4)) || new Date().getFullYear();
  const years = [...new Set([baseYear, baseYear + 1, baseYear + 2, baseYear + 3, Number(firstYear)])].filter(Boolean).sort();

  const totalValue = Number(total);
  const installments = Number(count);
  const schedule = installmentSchedule({ totalValue, installments, purchaseDate, firstMonth });
  const before = purchaseMonth.length === 7 && firstMonth < purchaseMonth;
  const first = schedule[0];
  const last = schedule[schedule.length - 1];
  const firstCount = first ? schedule.filter(s => s.value === first.value).length : 0;
  const summary = !first || !last ? '' : firstCount === schedule.length
    ? `${schedule.length}x de ${money(first.value)}`
    : `${firstCount}x de ${money(first.value)} e ${schedule.length - firstCount}x de ${money(last.value)}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (saving) return; setError('');
    if (before) return setError('A primeira parcela não pode ser anterior ao mês da compra.');
    if (!schedule.length) return setError(`Confira o valor total e a quantidade de parcelas (de 1 a ${MAX_INSTALLMENTS}).`);
    setSaving(true);
    try {
      await actions.addInstallmentPurchase({ description: description.trim(), category, totalValue, installments, purchaseDate, firstMonth, notes: notes.trim() });
      toast.success(`Compra parcelada registrada: ${installments}x a partir de ${monthLabel(firstMonth)}.`); close();
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar.'); }
    finally { setSaving(false); }
  }

  return <><DialogTitle>Compra parcelada no crédito</DialogTitle><DialogDescription>Cada parcela entra como despesa no mês em que cai na fatura do cartão.</DialogDescription>
    <form onSubmit={submit}><div className="form-grid">
      <label className="form-field full">Descrição<input className="field-input" required value={description} onChange={e => setDescription(e.target.value)} /></label>
      <label className="form-field">Tipo de compra<select className="field-input" value={category} onChange={e => setCategory(e.target.value)}>{expenseCategories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="form-field">Valor total (R$)<input className="field-input" type="number" required min="0.01" step="0.01" value={total} onChange={e => setTotal(e.target.value)} /></label>
      <label className="form-field">Quantidade de parcelas<input className="field-input" type="number" required min="1" max={MAX_INSTALLMENTS} step="1" value={count} onChange={e => setCount(e.target.value)} /></label>
      <label className="form-field">Data da compra<input className="field-input" type="date" required value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} /></label>
      <div className="form-field full">
        <span id="first-installment">Primeira parcela em</span>
        <div className="flex gap-2" role="group" aria-labelledby="first-installment">
          <select className="field-input flex-1" aria-label="Mês da primeira parcela" value={firstMonthNumber} onChange={e => { setClosed(false); setOverride(`${firstYear}-${e.target.value}`); }}>{MONTH_NAMES.map((m, i) => <option key={m} value={pad(i + 1)}>{m}</option>)}</select>
          <select className="field-input" aria-label="Ano da primeira parcela" value={firstYear} onChange={e => { setClosed(false); setOverride(`${e.target.value}-${firstMonthNumber}`); }}>{years.map(y => <option key={y}>{y}</option>)}</select>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={closed && override === null} onChange={e => { setOverride(null); setClosed(e.target.checked); }} />A fatura deste mês já fechou: começar a cobrar no mês seguinte</label>
      </div>
      <div className="form-field full" aria-live="polite">
        {schedule.length ? <>
          <p className="text-sm font-medium">{summary} · {monthLabel(schedule[0]!.month)} a {monthLabel(last!.month)}</p>
          <ol className="max-h-40 divide-y divide-border overflow-y-auto rounded-md border border-border text-sm" aria-label="Prévia das parcelas">
            {schedule.map(s => <li key={s.number} className="flex justify-between px-3 py-1.5"><span>{s.number}/{schedule.length} · {monthLabel(s.month)} <span className="text-muted-foreground">(dia {dateLabel(s.date).slice(0, 2)})</span></span><span className="font-medium">{money(s.value)}</span></li>)}
          </ol>
        </> : <p className="text-xs text-muted-foreground">Informe o valor total e a quantidade de parcelas para ver a prévia.</p>}
      </div>
      <label className="form-field full">Observações<textarea className="field-input" value={notes} onChange={e => setNotes(e.target.value)} /></label>
    </div>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="form-actions"><Button variant="outline" type="button" onClick={close}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Registrar compra parcelada'}</Button></div></form></>;
}
