import { createContext, useContext, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { managerService } from '@/lib/manager/service';
import { initialPeriod, invalidateManager, managerQueries } from '@/lib/manager/queries';
import type { Settings } from '@/lib/manager/domain';

interface Store { settings: Settings; period: string; setPeriod: (period: string) => void }
const Context = createContext<Store | null>(null);
const shellSettings: Settings = { name: 'Print Up', email: '', phone: '', city: '', theme: 'dark', alerts: true };
export function ManagerProvider({ children }: { children: ReactNode }) {
  const [period, setPeriod] = useState(initialPeriod);
  const { data: settings } = useQuery({ ...managerQueries.settings(), enabled: typeof window !== 'undefined' });
  return <Context.Provider value={{ settings: settings ?? shellSettings, period, setPeriod }}>{children}</Context.Provider>;
}
export function useManager() { const context = useContext(Context); if (!context) throw new Error('ManagerProvider required'); return context; }
export function useManagerMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: managerService.execute, onSuccess: () => invalidateManager(client) });
}
