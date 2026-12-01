/**
 * Crash reporting without collecting anything: errors are kept on the phone (last 20),
 * and learners can choose to share a plain-text report with us. No personal data is included.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import pkg from '../../package.json';

const KEY = 'stepwise.errors.v1';
type Entry = { at: string; where: string; message: string; stack?: string };
let entries: Entry[] = [];
let contentVersion = '';

AsyncStorage.getItem(KEY)
  .then((v) => {
    if (v) entries = [...(JSON.parse(v) as Entry[]), ...entries].slice(-20);
  })
  .catch(() => {});

export const setContentVersion = (v: string) => (contentVersion = v);

export function reportError(e: unknown, where: string) {
  const err = e instanceof Error ? e : new Error(String(e));
  entries = [...entries, { at: new Date().toISOString(), where, message: err.message, stack: err.stack?.split('\n').slice(0, 6).join('\n') }].slice(-20);
  AsyncStorage.setItem(KEY, JSON.stringify(entries)).catch(() => {});
}

export function errorReport(): string {
  const head = `Stepwise Lab ${pkg.version} on ${Platform.OS} ${String(Platform.Version)}, lessons ${contentVersion || 'built-in'}`;
  if (!entries.length) return `${head}\nNo errors recorded.`;
  return [head, ...entries.map((x) => `\n[${x.at}] ${x.where}: ${x.message}\n${x.stack ?? ''}`)].join('\n');
}

export const errorCount = () => entries.length;

// Catch errors that escape React (JS engine global handler on phones).
const g = globalThis as unknown as { ErrorUtils?: { getGlobalHandler: () => (e: Error, fatal?: boolean) => void; setGlobalHandler: (h: (e: Error, fatal?: boolean) => void) => void } };
if (g.ErrorUtils) {
  const prev = g.ErrorUtils.getGlobalHandler();
  g.ErrorUtils.setGlobalHandler((e, fatal) => {
    reportError(e, fatal ? 'fatal' : 'uncaught');
    prev(e, fatal);
  });
}
