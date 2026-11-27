import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEY = 'algobytes.progress.v1';

type Saved = { done: string[]; last?: string };
type Progress = {
  done: Set<string>;
  last?: string;
  markDone: (id: string) => void;
  visit: (id: string) => void;
  reset: () => void;
};

const Ctx = createContext<Progress>({ done: new Set(), markDone: () => {}, visit: () => {}, reset: () => {} });

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | undefined>();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const s = JSON.parse(raw) as Saved;
        setDone(new Set(s.done ?? []));
        setLast(s.last);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const s: Saved = { done: [...done], last };
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [done, last, loaded]);

  const markDone = useCallback((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id))), []);
  const visit = useCallback((id: string) => setLast(id), []);
  const reset = useCallback(() => {
    setDone(new Set());
    setLast(undefined);
  }, []);

  const value = useMemo(() => ({ done, last, markDone, visit, reset }), [done, last, markDone, visit, reset]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);
