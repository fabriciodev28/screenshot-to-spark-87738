import { type FormEvent } from 'react';
import { Save, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useManagerMutation } from './store';
import { useSuspenseQuery } from '@tanstack/react-query';
import { managerQueries } from '@/lib/manager/queries';
import { PageHeading } from './shared';
import { toast } from 'sonner';
export function SettingsPage() {
 const { data: settings } = useSuspenseQuery(managerQueries.settings());
 const data = { settings };
 const mutation = useManagerMutation();
 async function save(patch: Partial<typeof settings>) { try { await mutation.mutateAsync({ kind: 'settings', data: patch }); toast.success('Configurações salvas.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.'); } }
 function submit(e:FormEvent<HTMLFormElement>) { e.preventDefault(); if (mutation.isPending) return; const f=new FormData(e.currentTarget); void save({ name:String(f.get('name')).trim(), email:String(f.get('email')).trim(), phone:String(f.get('phone')).trim(), city:String(f.get('city')).trim() }); }
 return <><PageHeading title="Configurações" description="Seu espaço de trabalho, do seu jeito."/><form className="settings-form" onSubmit={submit}><fieldset disabled={mutation.isPending} className="border-0 p-0 min-w-0"><section className="settings-section"><h2>Informações da loja</h2><div className="form-grid">{[{label:'Nome da loja',name:'name',value:data.settings.name,type:'text'},{label:'E-mail de contato',name:'email',value:data.settings.email,type:'email'},{label:'Telefone',name:'phone',value:data.settings.phone,type:'tel'},{label:'Cidade',name:'city',value:data.settings.city,type:'text'}].map(f=><label className="form-field" key={f.name}>{f.label}<input className="field-input" name={f.name} type={f.type} defaultValue={f.value} required={f.name==='name'} placeholder={f.name==='email'?'contato@su aloja.com.br'.replace(' ',''):f.name==='phone'?'(00) 00000-0000':f.name==='city'?'Sua cidade':''}/></label>)}</div></section><section className="settings-section"><h2>Aparência</h2><div className="setting-row"><div><strong className="text-xs">Tema da interface</strong><p>Preferência visual do espaço de trabalho</p></div><div className="flex gap-2"><Button type="button" variant={data.settings.theme==='dark'?'secondary':'outline'} onClick={()=>save({ theme: 'dark' })}><Moon/>Escuro</Button><Button type="button" variant={data.settings.theme==='light'?'secondary':'outline'} onClick={()=>save({ theme: 'light' })}><Sun/>Claro</Button></div></div></section><section className="settings-section"><h2>Configurações gerais</h2><div className="setting-row"><div><strong className="text-xs">Alertas de estoque baixo</strong><p>Exibir filamentos abaixo do peso mínimo no Dashboard</p></div><Switch aria-label="Alertas de estoque baixo" checked={data.settings.alerts} disabled={mutation.isPending} onCheckedChange={checked=>save({ alerts: checked })}/></div><div className="setting-row mt-6"><div><strong className="text-xs">Moeda e formato de data</strong><p>Real brasileiro (R$) · DD/MM/AAAA</p></div><span className="badge">Português (Brasil)</span></div></section><div className="form-actions"><Button type="submit"><Save/>{mutation.isPending ? 'Salvando…' : 'Salvar configurações'}</Button></div></fieldset></form></>;
}
