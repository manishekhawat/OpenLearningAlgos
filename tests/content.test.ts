import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import nacl from 'tweetnacl';
import { CONTENT_PUBLIC_KEY, signedByPublisher, versionOf } from '../src/content/trust';
import type { ContentIndex, ModuleDoc } from '../src/content/schema';
import { RESERVED_SLUGS, courseOf, lessonHref, slugOf } from '../src/nav';

const dir = join(__dirname, '..', 'content');
const indexText = readFileSync(join(dir, 'index.json'), 'utf8');
const index = JSON.parse(indexText) as ContentIndex;
const mods = index.modules.map((r) => ({ ref: r, text: readFileSync(join(dir, r.file), 'utf8') }));

describe('content trust', () => {
  it('the published index carries a valid signature', () => {
    expect(signedByPublisher(indexText, readFileSync(join(dir, 'index.sig'), 'utf8'))).toBe(true);
  });
  it('a changed index is rejected', () => {
    expect(signedByPublisher(indexText.replace('"schema"', '"schemA"'), readFileSync(join(dir, 'index.sig'), 'utf8'))).toBe(false);
  });
  it('a signature by another key is rejected', () => {
    const k = nacl.sign.keyPair();
    const sig = Buffer.from(nacl.sign.detached(new TextEncoder().encode(indexText), k.secretKey)).toString('base64');
    expect(Buffer.from(k.publicKey).toString('base64')).not.toBe(CONTENT_PUBLIC_KEY);
    expect(signedByPublisher(indexText, sig)).toBe(false);
  });
  it('every module matches the hash the index names', () => {
    for (const m of mods) expect(versionOf(m.text)).toBe(m.ref.version);
  });
  it('every module file is listed', () => {
    expect(readdirSync(join(dir, 'modules')).sort()).toEqual(index.modules.map((r) => r.file.replace('modules/', '')).sort());
  });
});

describe('lessons', () => {
  const all = mods.flatMap((m) => (JSON.parse(m.text) as ModuleDoc).chapters.flatMap((c) => c.lessons));
  it('ids are unique, namespaced and not reserved', () => {
    const ids = all.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z-]+~[a-z0-9-]+$/);
      expect(RESERVED_SLUGS).not.toContain(slugOf(id));
      expect(lessonHref(id)).toBe(`/${courseOf(id)}/${slugOf(id)}`);
    }
  });
  it('titles are unique', () => {
    const t = all.map((l) => l.title.toLowerCase());
    expect(new Set(t).size).toBe(t.length);
  });
  it('every lesson has a question, objectives and a quiz', () => {
    for (const l of all) {
      expect(l.question, l.id).toBeTruthy();
      expect(l.objectives?.length, l.id).toBeGreaterThan(0);
      expect(l.quiz?.length, l.id).toBeGreaterThan(0);
    }
  });
  it('quiz answers are valid', () => {
    for (const l of all)
      for (const q of l.quiz ?? []) {
        if (q.kind === 'number') expect(Number.isFinite(q.value), `${l.id}: ${q.q}`).toBe(true);
        else expect(q.options[q.answer], `${l.id}: ${q.q}`).toBeDefined();
      }
  });
  it('links point at real lessons', () => {
    const ids = new Set(all.map((l) => l.id));
    for (const l of all) for (const r of [...(l.related ?? []), ...(l.requires ?? [])]) expect(ids.has(r), `${l.id} → ${r}`).toBe(true);
  });
});
