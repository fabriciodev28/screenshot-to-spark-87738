import { createContext, useContext, useState, type ReactNode } from 'react';
import { managerService } from '@/lib/manager/service';
import { type ManagerData } from '@/lib/manager/domain';
interface Store { data: ManagerData; update: (fn: (data: ManagerData) => ManagerData) => void; period: string; setPeriod: (period: string) => void }
const Context = createContext<Store | null>(null);
export function ManagerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(managerService.load);
  const [period, setPeriod] = useState('2026-11');
  const update = (fn: (data: ManagerData) => ManagerData) => setData(previous => fn(previous));
  return <Context.Provider value={{ data, update, period, setPeriod }}>{children}</Context.Provider>;
}
export function useManager() { const context = useContext(Context); if (!context) throw new Error('ManagerProvider required'); return context; }
