/**
 * Where content comes from, in order of preference:
 *   1. packs downloaded earlier and cached on the device,
 *   2. the packs bundled into the app,
 * and, in the background, any newer packs on GitHub.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { setModules } from '../courses';
import { bundledIndex, bundledModules } from './bundled';
import { SCHEMA, type ContentIndex, type ModuleDoc } from './schema';

export const CONTENT_URL = 'https://raw.githubusercontent.com/manishekhawat/OpenLearningAlgos/main/content/';

type Status = 'bundled' | 'cached' | 'checking' | 'updated' | 'current' | 'offline';
type Ctx = { status: Status; index: ContentIndex; version: number; newLessons: number; refresh: () => Promise<void> };

const lessonsIn = (mods: ModuleDoc[]) => mods.reduce((a, m) => a + m.chapters.reduce((b, c) => b + c.lessons.length, 0), 0);

/* ---------- device cache (expo-file-system; skipped on web) ---------- */

type Cache = { read: (name: string) => string | undefined; write: (name: string, body: string) => void };
let cache: Cache | null = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Directory, File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
    const dir = new Directory(Paths.document, 'content');
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    cache = {
      read: (name) => {
        const f = new File(dir, name);
        return f.exists ? f.textSync() : undefined;
      },
      write: (name, body) => {
        const f = new File(dir, name);
        if (!f.exists) f.create();
        f.write(body);
      },
    };
  } catch {
    cache = null;
  }
}

function loadLocal(): { index: ContentIndex; mods: ModuleDoc[]; from: Status } {
  let index = bundledIndex;
  let from: Status = 'bundled';
  try {
    const raw = cache?.read('index.json');
    const cached = raw ? (JSON.parse(raw) as ContentIndex) : undefined;
    if (cached && cached.schema <= SCHEMA && cached.updated > bundledIndex.updated) {
      index = cached;
      from = 'cached';
    }
  } catch {
    // A damaged cache falls back to the bundled packs.
  }
  const mods: ModuleDoc[] = [];
  for (const ref of index.modules) {
    let m: ModuleDoc | undefined;
    if (from === 'cached') {
      try {
        const raw = cache?.read(`${ref.id}.json`);
        if (raw) m = JSON.parse(raw) as ModuleDoc;
      } catch {
        m = undefined;
      }
    }
    m = m ?? bundledModules[ref.id]?.();
    if (m) mods.push(m);
  }
  return { index, mods, from };
}

// Load synchronously at startup so every screen has content on first render.
const initial = loadLocal();
setModules(initial.mods);
let currentIndex = initial.index;
let currentMods = initial.mods;

async function fetchJson<T>(path: string, ms = 9000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(CONTENT_URL + path + `?t=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

/** Download modules that changed. Returns how many new lessons arrived, or -1 if nothing changed. */
async function update(): Promise<number> {
  const remote = await fetchJson<ContentIndex>('index.json');
  if (remote.schema > SCHEMA || remote.updated <= currentIndex.updated) return -1;
  const have = new Map(currentIndex.modules.map((m) => [m.id, m.version]));
  const byId = new Map(currentMods.map((m) => [m.id, m]));
  const next: ModuleDoc[] = [];
  for (const ref of remote.modules) {
    if (ref.schema > SCHEMA) {
      const old = byId.get(ref.id);
      if (old) next.push(old);
      continue;
    }
    if (have.get(ref.id) === ref.version && byId.get(ref.id)) {
      next.push(byId.get(ref.id)!);
      continue;
    }
    const m = await fetchJson<ModuleDoc>(ref.file, 20000);
    if (m.id !== ref.id || !Array.isArray(m.chapters)) throw new Error(`bad module ${ref.id}`);
    cache?.write(`${ref.id}.json`, JSON.stringify(m));
    next.push(m);
  }
  // Write the index last, so a half-finished download is never used.
  cache?.write('index.json', JSON.stringify(remote));
  const added = lessonsIn(next) - lessonsIn(currentMods);
  currentIndex = remote;
  currentMods = next;
  setModules(next);
  return Math.max(0, added);
}

const C = createContext<Ctx>({ status: initial.from, index: initial.index, version: 0, newLessons: 0, refresh: async () => {} });

export function ContentProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(initial.from);
  const [version, setVersion] = useState(0);
  const [newLessons, setNew] = useState(0);

  const refresh = useCallback(async () => {
    setStatus('checking');
    try {
      const n = await update();
      if (n >= 0) {
        setNew(n);
        setVersion((v) => v + 1);
        setStatus('updated');
      } else setStatus('current');
    } catch {
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ status, index: currentIndex, version, newLessons, refresh }), [status, version, newLessons, refresh]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

/** Re-renders the caller when new content arrives. */
export const useContent = () => useContext(C);
