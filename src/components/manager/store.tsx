import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type NewFilament, type NewInstallmentPurchase, type NewMovement, type NewSale, type NewTransaction, type SettingsPatch } from '@/lib/manager/api';
import { type ManagerData } from '@/lib/manager/domain';

const queryKey = ['manager'] as const;
const emptyData: ManagerData = { sales: [], transactions: [], filaments: [], movements: [], settings: { name: 'Print Up', email: '', phone: '', city: '', theme: 'dark', alerts: true } };

/** Operações que gravam na API e, ao terminar, recarregam os dados. Rejeitam com `ApiError` (mensagem em português). */
interface Actions {
  addSale: (input: NewSale) => Promise<void>;
  removeSale: (id: string) => Promise<void>;
  addTransaction: (input: NewTransaction) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  addInstallmentPurchase: (input: NewInstallmentPurchase) => Promise<void>;
  /** Remove a compra parcelada e todas as suas parcelas. */
  removeInstallmentPurchase: (id: string) => Promise<void>;
  addFilament: (input: NewFilament) => Promise<void>;
  addMovement: (input: NewMovement) => Promise<void>;
  saveSettings: (patch: SettingsPatch) => Promise<void>;
}
interface Store {
  data: ManagerData;
  /** Primeira carga em andamento. */
  loading: boolean;
  /** Mensagem de erro quando os dados não puderam ser carregados. */
  error: string | null;
  reload: () => void;
  actions: Actions;
  period: string;
  setPeriod: (period: string) => void;
}
const Context = createContext<Store | null>(null);
const currentPeriod = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; };

export function ManagerProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey, queryFn: api.load });
  const [period, setPeriod] = useState(currentPeriod);

  const actions = useMemo<Actions>(() => {
    // Grava e só então recarrega do servidor (a fonte da verdade): assim efeitos colaterais, como excluir uma venda que tinha lançamento financeiro vinculado, também aparecem certos.
    const write = async (call: () => Promise<unknown>) => { await call(); await client.invalidateQueries({ queryKey }); };
    return {
      addSale: (input) => write(() => api.createSale(input)),
      removeSale: (id) => write(() => api.deleteSale(id)),
      addTransaction: (input) => write(() => api.createTransaction(input)),
      removeTransaction: (id) => write(() => api.deleteTransaction(id)),
      addInstallmentPurchase: (input) => write(() => api.createInstallmentPurchase(input)),
      removeInstallmentPurchase: (id) => write(() => api.deleteInstallmentPurchase(id)),
      addFilament: (input) => write(() => api.createFilament(input)),
      addMovement: (input) => write(() => api.createMovement(input)),
      // Tema e alertas são trocados com um clique: atualiza a tela na hora e desfaz se a API recusar.
      saveSettings: async (patch) => {
        await client.cancelQueries({ queryKey });
        const previous = client.getQueryData<ManagerData>(queryKey);
        if (previous) client.setQueryData<ManagerData>(queryKey, { ...previous, settings: { ...previous.settings, ...patch } });
        try {
          const settings = await api.updateSettings(patch);
          client.setQueryData<ManagerData>(queryKey, (current) => (current ? { ...current, settings } : current));
        } catch (error) {
          if (previous) client.setQueryData<ManagerData>(queryKey, previous);
          throw error;
        }
      },
    };
  }, [client]);

  const value: Store = {
    data: query.data ?? emptyData,
    loading: query.isPending,
    error: query.isError && !query.data ? query.error.message : null,
    reload: () => { void query.refetch(); },
    actions,
    period,
    setPeriod,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useManager() { const context = useContext(Context); if (!context) throw new Error('ManagerProvider required'); return context; }
