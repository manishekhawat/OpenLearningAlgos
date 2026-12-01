/**
 * Where content comes from, in order of preference:
 *   1. packs downloaded earlier and cached on the device,
 *   2. the packs bundled into the app,
 * and, in the background, any newer packs on GitHub.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { setModules, setRedirects } from '../courses';
import { reportError, setContentVersion } from '../state/errors';
import { bundledIndex, bundledModules } from './bundled';
import { SCHEMA, type ContentIndex, type ModuleDoc } from './schema';
import { signedByPublisher, versionOf } from './trust';

/** Packs are published to the content-live branch only after CI has validated them. */
export const CONTENT_URL = 'https://raw.githubusercontent.com/manishekhawat/OpenLearningAlgos/content-live/content/';

type Status = 'bundled' | 'cached' | 'checking' | 'updated' | 'current' | 'offline';
type Ctx = { status: Status; index: ContentIndex; version: number; newLessons: number; refresh: () => Promise<void> };

const lessonsIn = (mods: ModuleDoc[]) => mods.reduce((a, m) => a + m.chapters.reduce((b, c) => b + c.lessons.length, 0), 0);

/* ---------- device cache (expo-file-system; skipped on web) ---------- */

type Cache = { read: (name: string) => string | undefined; write: (name: string, body: string) => void; clear: () => void; prune: (keep: Set<string>) => void };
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
      clear: () => {
        const f = new File(dir, 'index.json');
        if (f.exists) f.delete();
      },
      prune: (keep) => {
        for (const item of dir.list()) if (item instanceof File && !keep.has(item.name)) item.delete();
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
  } catch (e) {
    // A damaged cache falls back to the bundled packs.
    reportError(e, 'content: read cached index');
  }
  const mods: ModuleDoc[] = [];
  for (const ref of index.modules) {
    let m: ModuleDoc | undefined;
    if (from === 'cached') {
      try {
        const raw = cache?.read(`${ref.id}.${ref.version}.json`);
        if (raw && versionOf(raw) === ref.version) m = JSON.parse(raw) as ModuleDoc;
      } catch (e) {
        reportError(e, `content: read cached ${ref.id}`);
        m = undefined;
      }
    }
    m = m ?? bundledModules[ref.id]?.();
    if (m) mods.push(m);
  }
  return { index, mods, from };
}

/** Quick structural check of a module before it is shown. */
function sane(m: ModuleDoc): boolean {
  return !!m && typeof m.id === 'string' && Array.isArray(m.chapters) && !!m.theme?.tones && m.chapters.every((c) => Array.isArray(c.lessons) && c.lessons.every((l) => typeof l.id === 'string' && Array.isArray(l.views?.diagram?.steps) && l.views.diagram.steps.length > 0));
}

const bundledMods = () => bundledIndex.modules.map((r) => bundledModules[r.id]?.()).filter((m): m is ModuleDoc => !!m);

// Load synchronously at startup so every screen has content on first render.
// If cached packs are damaged or fail to load, fall back to the bundled ones and forget the cache.
let initial = loadLocal();
try {
  if (!initial.mods.every(sane)) throw new Error('bad cached pack');
  setModules(initial.mods);
} catch (e) {
  reportError(e, 'content: start-up');
  cache?.clear();
  initial = { index: bundledIndex, mods: bundledMods(), from: 'bundled' };
  setModules(initial.mods);
}
let currentIndex = initial.index;
let currentMods = initial.mods;
const noteIndex = (i: ContentIndex) => {
  setRedirects(i.redirects ?? {});
  setContentVersion(`${i.updated} (${i.modules.length} courses)`);
};
noteIndex(currentIndex);

async function fetchText(path: string, ms = 9000): Promise<string> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(CONTENT_URL + path + `?t=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(t);
  }
}

/** Download modules that changed. Returns how many new lessons arrived, or -1 if nothing changed. */
async function update(): Promise<number> {
  const [indexText, sig] = await Promise.all([fetchText('index.json'), fetchText('index.sig')]);
  // Only the publisher's signed index is trusted; it names the exact hash of every module.
  if (!signedByPublisher(indexText, sig)) throw new Error('index signature does not match');
  const remote = JSON.parse(indexText) as ContentIndex;
  // Any different index at least as new as the app's own bundled copy is taken, so reverting a bad
  // commit on GitHub also reverts phones, but an app never goes back to older lessons than it shipped with.
  if (remote.schema > SCHEMA || remote.updated === currentIndex.updated || remote.updated < bundledIndex.updated) return -1;
  const have = new Map(currentIndex.modules.map((m) => [m.id, m.version]));
  const byId = new Map(currentMods.map((m) => [m.id, m]));
  const next: ModuleDoc[] = [];
  const fresh: { m: ModuleDoc; text: string; version: string }[] = [];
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
    const text = await fetchText(ref.file, 20000);
    if (versionOf(text) !== ref.version) throw new Error(`module ${ref.id} does not match its hash`);
    const m = JSON.parse(text) as ModuleDoc;
    if (m.id !== ref.id || !sane(m)) throw new Error(`bad module ${ref.id}`);
    fresh.push({ m, text, version: ref.version });
    next.push(m);
  }
  // Try the new set before keeping it; on any error the current lessons stay.
  try {
    setModules(next);
  } catch (e) {
    setModules(currentMods);
    throw e;
  }
  // Content-addressed files: a new version never overwrites the one the current index points at.
  for (const f of fresh) cache?.write(`${f.m.id}.${f.version}.json`, f.text);
  // Write the index last, so a half-finished download is never used, then drop files nothing points at.
  cache?.write('index.json', indexText);
  try {
    cache?.prune(new Set(['index.json', ...remote.modules.map((r) => `${r.id}.${r.version}.json`)]));
  } catch {
    // Leftovers are harmless.
  }
  const added = lessonsIn(next) - lessonsIn(currentMods);
  currentIndex = remote;
  currentMods = next;
  noteIndex(remote);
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
    } catch (e) {
      // Being offline is normal; anything else is worth recording for an error report.
      if (!/HTTP|Network|abort|fetch/i.test(String(e))) reportError(e, 'content: update');
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ status, index: currentIndex, version, newLessons, refresh }), [status, version, newLessons, refresh]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

/** Forget downloaded lessons; the bundled copy is used from the next launch. */
export function resetContentCache() {
  try {
    cache?.clear();
  } catch {
    // nothing cached
  }
  currentIndex = bundledIndex;
  currentMods = bundledMods();
  setModules(currentMods);
  noteIndex(currentIndex);
}

/** Re-renders the caller when new content arrives. */
export const useContent = () => useContext(C);
