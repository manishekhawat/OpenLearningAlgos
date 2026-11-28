import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setReduced } from '../engine/motion';

const KEY = 'openlearning.progress.v1';

export type Settings = { showCurrent: boolean; reduceMotion: boolean; labels: boolean };
const DEFAULTS: Settings = { showCurrent: true, reduceMotion: false, labels: true };

export type QuizScore = { best: number; total: number };
type Saved = { done: string[]; last?: string; settings?: Partial<Settings>; quiz?: Record<string, QuizScore> };
type Progress = {
  done: Set<string>;
  last?: string;
  settings: Settings;
  markDone: (id: string) => void;
  visit: (id: string) => void;
  reset: () => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  /** Best quiz score by lesson or chapter id. */
  quiz: Record<string, QuizScore>;
  saveQuiz: (id: string, score: number, total: number) => void;
};

const Ctx = createContext<Progress>({
  done: new Set(),
  settings: DEFAULTS,
  markDone: () => {},
  visit: () => {},
  reset: () => {},
  setSetting: () => {},
  quiz: {},
  saveQuiz: () => {},
});

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | undefined>();
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [quiz, setQuiz] = useState<Record<string, QuizScore>>({});

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const s = JSON.parse(raw) as Saved;
        setDone(new Set(s.done ?? []));
        setLast(s.last);
        setSettings({ ...DEFAULTS, ...(s.settings ?? {}) });
        setQuiz(s.quiz ?? {});
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    setReduced(settings.reduceMotion);
  }, [settings.reduceMotion]);

  useEffect(() => {
    if (!loaded) return;
    const s: Saved = { done: [...done], last, settings, quiz };
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [done, last, settings, quiz, loaded]);

  const markDone = useCallback((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id))), []);
  const visit = useCallback((id: string) => setLast(id), []);
  const reset = useCallback(() => {
    setDone(new Set());
    setLast(undefined);
    setQuiz({});
  }, []);
  const saveQuiz = useCallback((id: string, score: number, total: number) => setQuiz((q) => (q[id] && q[id].best >= score ? q : { ...q, [id]: { best: score, total } })), []);
  const setSetting = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v })), []);

  const value = useMemo(() => ({ done, last, settings, markDone, visit, reset, setSetting, quiz, saveQuiz }), [done, last, settings, markDone, visit, reset, setSetting, quiz, saveQuiz]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);
export const useSettings = () => useContext(Ctx).settings;
