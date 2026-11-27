import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type ProgressValue = { done: Set<string>; markDone: (id: string) => void };

const ProgressContext = createContext<ProgressValue>({ done: new Set(), markDone: () => {} });

/** Remembers which lessons were watched to the end during this session. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const markDone = useCallback((id: string) => {
    setDone((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);
  const value = useMemo(() => ({ done, markDone }), [done, markDone]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export const useProgress = () => useContext(ProgressContext);
