import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setReduced } from '../engine/motion';

const KEY = 'openlearning.progress.v1';

export type Settings = { showCurrent: boolean; reduceMotion: boolean; labels: boolean };
const DEFAULTS: Settings = { showCurrent: true, reduceMotion: false, labels: true };

type Saved = { done: string[]; last?: string; settings?: Partial<Settings> };
type Progress = {
  done: Set<string>;
  last?: string;
  settings: Settings;
  markDone: (id: string) => void;
  visit: (id: string) => void;
  reset: () => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
};

const Ctx = createContext<Progress>({
  done: new Set(),
  settings: DEFAULTS,
  markDone: () => {},
  visit: () => {},
  reset: () => {},
  setSetting: () => {},
});

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | undefined>();
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const s = JSON.parse(raw) as Saved;
        setDone(new Set(s.done ?? []));
        setLast(s.last);
        setSettings({ ...DEFAULTS, ...(s.settings ?? {}) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    setReduced(settings.reduceMotion);
  }, [settings.reduceMotion]);

  useEffect(() => {
    if (!loaded) return;
    const s: Saved = { done: [...done], last, settings };
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [done, last, settings, loaded]);

  const markDone = useCallback((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id))), []);
  const visit = useCallback((id: string) => setLast(id), []);
  const reset = useCallback(() => {
    setDone(new Set());
    setLast(undefined);
  }, []);
  const setSetting = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v })), []);

  const value = useMemo(() => ({ done, last, settings, markDone, visit, reset, setSetting }), [done, last, settings, markDone, visit, reset, setSetting]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);
export const useSettings = () => useContext(Ctx).settings;
