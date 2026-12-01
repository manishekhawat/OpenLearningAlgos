/**
 * Builds the content packs in content/ from:
 *   - the built-in courses in src/courses (exported as data),
 *   - content-src/quizzes/<module>.json (chapter and lesson quizzes and exercises),
 *   - content-src/additions/<module>.json (lessons written as JSON, merged into a module),
 *   - content-src/modules/<module>.json (whole modules written as JSON),
 *   - content-src/lessons/<module>.json (per-lesson question, objectives, quiz and search-friendly titles),
 *   - content-src/links.json (subject areas, learning paths, renamed ids and curated lesson links).
 * Then validates everything the app will read, writes content/index.json, and writes the
 * search-engine files in public/ (sitemap, robots, llms.txt).
 *
 *   npx tsx scripts/build-content.ts
 */
import { createHash, createPublicKey, sign as cryptoSign, verify as cryptoVerify } from 'crypto';
import { CONTENT_PUBLIC_KEY as PUBLIC_KEY } from '../src/content/trust';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { ChapterDoc, ContentIndex, Exercise, LessonDoc, ModuleDoc, Question, SceneSpec } from '../src/content/schema';
import { SCHEMA } from '../src/content/schema';
import { breadboardScene } from '../src/content/breadboard';
import { labFrom, tableKey } from '../src/content/sim';
import { courses } from '../src/courses/builtin';
import { rngFrom } from '../src/engine/rng';
import type { CircuitPanel, Lab, Lesson, Step } from '../src/engine/types';
import { componentModel, modelFor } from '../src/three/catalog';
import { buildScene } from '../src/three/scene';
import { courseThemes } from '../src/theme';
import { SITE_NAME, SITE_URL } from '../src/site';
import { RESERVED_SLUGS } from '../src/nav';

const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'content-src');
const OUT = join(ROOT, 'content');
const read = <T,>(p: string): T | undefined => (existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as T) : undefined);

type Extras = { chapters?: Record<string, { quiz?: Question[]; exercises?: Exercise[] }>; lessons?: Record<string, { quiz?: Question[]; exercises?: Exercise[] }> };
type Additions = { chapters: (Partial<ChapterDoc> & { id: string; lessons: LessonDoc[] })[] };

const AREA: Record<string, ModuleDoc['area']> = { algorithms: 'Computer science', 'system-design': 'Software engineering', networking: 'Computer science', electronics: 'Electronics', makers: 'Embedded systems' };
type LessonExtra = { title?: string; question?: string; objectives?: string[]; quiz?: Question[]; level?: LessonDoc['level'] };
type Links = { areas: NonNullable<ContentIndex['areas']>; paths: NonNullable<ContentIndex['paths']>; redirects: Record<string, string>; requires: Record<string, string[]>; related: Record<string, string[]> };
const LEVELS: NonNullable<LessonDoc['level']>[] = ['Beginner', 'Intermediate', 'Advanced'];
const today = new Date().toISOString().slice(0, 10);
const short = (id: string) => id.slice(id.indexOf('~') + 1);
const ns = (mod: string, id: string) => (id.includes('~') ? id : `${mod}~${id}`);

function labTable(lab: Lab) {
  let combos: number[][] = [[]];
  for (const c of lab.controls) combos = combos.flatMap((cb) => c.options.map((_, i) => [...cb, i]));
  const table: Record<string, ReturnType<Lab['run']>> = {};
  for (const cb of combos)
    for (const power of [true, false]) {
      const v = Object.fromEntries(lab.controls.map((c, i) => [c.id, cb[i]]));
      table[tableKey(cb, power)] = lab.run(v, power);
    }
  return table;
}

function arFor(models: string[]): LessonDoc['views']['ar'] {
  const key = models[0];
  const def = modelFor(key);
  if (!def) return undefined;
  const big = def.kind === 'Boards' || def.kind === 'Circuits' || key === 'breadboard';
  return {
    target: key,
    surface: 'table',
    size: big ? 'large' : 'medium',
    hint: big ? `Point the camera at a clear patch of desk. The ${def.name.toLowerCase()} appears at about real size when the phone is 30 cm away.` : `Point the camera at your desk to see the ${def.name.toLowerCase()} next to your own parts.`,
  };
}

const coverage = { tried: 0, built: 0, reasons: new Map<string, number>() };

/** Lay the lesson's circuit out on a breadboard, if it has one. */
function sceneFor(steps: Step[], lab?: Lab): SceneSpec | undefined {
  const panels: CircuitPanel[] = [];
  if (lab) {
    const v = Object.fromEntries(lab.controls.map((c) => [c.id, c.initial ?? 0]));
    panels.push(lab.run(v, true).panel);
  }
  for (const s of steps) for (const p of s.panels) if (p.type === 'circuit') panels.push(p);
  if (!panels.length) return undefined;
  const lit = new Set<string>();
  const closes = new Set<string>();
  const readings: Record<string, string> = {};
  for (const p of panels)
    for (const q of p.parts) {
      const r = q as { id: string; glow?: number; on?: boolean; reading?: string; kind: string };
      if ((r.glow ?? 0) > 0) lit.add(r.id);
      if (r.on && (r.kind === 'switch' || r.kind === 'button' || r.kind === 'reed')) closes.add(r.id);
      if (r.kind === 'meter' && r.reading) readings[r.id] = r.reading;
    }
  const main = lab ? panels[0] : panels[panels.length - 1];
  coverage.tried++;
  const sc = breadboardScene(main, { lit, closes, readings });
  if (typeof sc === 'string') {
    coverage.reasons.set(sc.replace(/ [A-Z0-9~]+$/, ''), (coverage.reasons.get(sc.replace(/ [A-Z0-9~]+$/, '')) ?? 0) + 1);
    return undefined;
  }
  coverage.built++;
  return sc;
}

function lessonDoc(mod: string, l: Lesson, extras?: Extras): LessonDoc {
  const models = [...new Set(l.models ?? (l.parts ?? []).map((k) => componentModel[k]).filter((k): k is string => !!k))];
  const ex = extras?.lessons?.[short(l.id)];
  const steps = l.steps(rngFrom(1));
  const scene = mod === 'electronics' || mod === 'makers' ? sceneFor(steps, l.lab) : undefined;
  return {
    id: l.id,
    title: l.title,
    summary: l.summary,
    points: l.points,
    code: l.code,
    time: l.time,
    space: l.space,
    parts: l.parts,
    views: {
      diagram: { steps, generator: l.random ? l.id : undefined },
      model: scene || models.length ? { models, scene, caption: scene ? 'The circuit from the diagram, built on a breadboard. Use the steps below to build it yourself.' : undefined } : undefined,
      lab: l.lab ? { intro: l.lab.intro, controls: l.lab.controls, table: labTable(l.lab) } : undefined,
      ar: scene ? { target: 'scene', surface: 'table', size: 'large', hint: 'Point the camera at a clear patch of desk and build the real circuit beside it, hole for hole.' } : models.length ? arFor(models) : undefined,
    },
    quiz: ex?.quiz,
    exercises: ex?.exercises,
  };
}

function fromCourse(c: (typeof courses)[number]): ModuleDoc {
  const extras = read<Extras>(join(SRC, 'quizzes', `${c.id}.json`));
  const t = courseThemes[c.id];
  return {
    schema: SCHEMA,
    id: c.id,
    title: c.title,
    tagline: c.tagline,
    blurb: c.blurb,
    area: AREA[c.id],
    codeLabel: c.codeLabel,
    codeStyle: c.id === 'electronics' ? 'maths' : 'code',
    hasComponents: c.hasComponents,
    theme: { accent: t.accent, accentSoft: t.accentSoft, paper: t.paper, paperDot: t.paperDot, sheet: t.sheet, tones: t.tones, legend: t.legend, pointers: t.pointers },
    chapters: c.chapters.map((ch) => {
      const ex = extras?.chapters?.[short(ch.id)];
      return { id: ch.id, title: ch.title, blurb: ch.blurb, lessons: ch.lessons.map((l) => lessonDoc(c.id, l, extras)), quiz: ex?.quiz, exercises: ex?.exercises };
    }),
  };
}

function namespace(m: ModuleDoc): ModuleDoc {
  return { ...m, chapters: m.chapters.map((ch) => ({ ...ch, id: ns(m.id, ch.id), lessons: ch.lessons.map((l) => ({ ...l, id: ns(m.id, l.id) })) })) };
}

function merge(m: ModuleDoc, add: Additions): ModuleDoc {
  const chapters = [...m.chapters];
  for (const a of add.chapters) {
    const id = ns(m.id, a.id);
    const at = chapters.findIndex((c) => c.id === id);
    const lessons = a.lessons.map((l) => ({ ...l, id: ns(m.id, l.id) }));
    if (at >= 0) chapters[at] = { ...chapters[at], lessons: [...chapters[at].lessons, ...lessons] };
    else chapters.push({ id, title: a.title ?? id, blurb: a.blurb ?? '', lessons, quiz: a.quiz, exercises: a.exercises });
  }
  return { ...m, chapters };
}

/* ---------------- validation ---------------- */

const problems: string[] = [];
const fail = (where: string, msg: string) => problems.push(`${where}: ${msg}`);

const warnings: string[] = [];
const warn = (where: string, msg: string) => warnings.push(`${where}: ${msg}`);

function checkQuiz(where: string, qs?: Question[]) {
  for (const q of qs ?? []) {
    if (!q.explain) fail(where, `question “${q.q}” has no explanation`);
    if (q.kind === 'number') {
      if (typeof q.value !== 'number' || !isFinite(q.value) || !(q.tolerance! >= 0)) fail(where, `number question “${q.q}” needs a value and tolerance`);
    } else if (!(q.answer >= 0 && q.answer < q.options.length) || q.options.length < 2 || new Set(q.options).size !== q.options.length) fail(where, `bad question “${q.q}”`);
  }
}

/** Phrases that talk about how the course is built rather than the subject. Learners should never see them. */
const BACKSTAGE = /content pack|the app['’]s|this app|lorem ipsum|TODO|TBD/i;
/** Forward references that break when chapters move. */
const FORWARD = /\b(\d+|two|three|four|five) chapters? (from now|later)\b/i;

function textOf(l: LessonDoc): string {
  return [l.title, l.summary, l.question, ...(l.objectives ?? []), ...l.points, ...l.views.diagram.steps.map((s) => s.note), l.views.lab?.intro ?? ''].join('\n');
}

function validate(m: ModuleDoc, seen: Set<string>) {
  if (!m.theme?.tones?.active) fail(m.id, 'theme is missing tones');
  for (const ch of m.chapters) {
    if (seen.has(ch.id)) fail(ch.id, 'duplicate chapter id');
    seen.add(ch.id);
    checkQuiz(ch.id, ch.quiz);
    for (const l of ch.lessons) {
      const w = l.id;
      if (seen.has(w)) fail(w, 'duplicate lesson id');
      seen.add(w);
      if (RESERVED_SLUGS.includes(short(w))) fail(w, `“${short(w)}” is reserved for page addresses`);
      const t = l.title.toLowerCase();
      if (titles.has(t)) fail(w, `title “${l.title}” is also used by ${titles.get(t)}; titles must be unique for search`);
      titles.set(t, w);
      const text = textOf(l);
      if (BACKSTAGE.test(text)) fail(w, `mentions “${text.match(BACKSTAGE)![0]}”; write about the subject, not the app`);
      if (FORWARD.test(text)) fail(w, `says “${text.match(FORWARD)![0]}”; link the lesson instead`);
      if (!l.question) warn(w, 'no question');
      if (!l.quiz?.length) warn(w, 'no quiz');
      if (l.views.diagram.steps.length < 2) warn(w, `only ${l.views.diagram.steps.length} step`);
      for (const r of [...(l.requires ?? []), ...(l.related ?? [])]) if (!allIds.has(r)) fail(w, `links to unknown lesson ${r}`);
      if (!l.views?.diagram?.steps?.length) fail(w, 'no diagram steps');
      for (const s of l.views.diagram.steps) if (!s.note || /undefined|NaN/.test(JSON.stringify(s))) fail(w, `bad step “${s.note}”`);
      checkQuiz(w, l.quiz);
      const mv = l.views.model;
      for (const k of mv?.models ?? []) if (!modelFor(k)) fail(w, `unknown 3D model ${k}`);
      if (mv?.scene)
        try {
          buildScene(mv.scene, true);
          buildScene(mv.scene, false);
        } catch (e) {
          fail(w, `scene: ${(e as Error).message}`);
        }
      const ar = l.views.ar;
      if (ar && ar.target !== 'scene' && !modelFor(ar.target)) fail(w, `AR target ${ar.target} unknown`);
      if (ar?.target === 'scene' && !mv?.scene) fail(w, 'AR targets a scene but the lesson has none');
      const lab = l.views.lab;
      if (lab) {
        const run = labFrom(lab).run;
        let combos: number[][] = [[]];
        for (const c of lab.controls) combos = combos.flatMap((cb) => c.options.map((_, i) => [...cb, i]));
        for (const cb of combos)
          for (const power of [true, false])
            try {
              const r = run(Object.fromEntries(lab.controls.map((c, i) => [c.id, cb[i]])), power);
              if (/undefined|NaN/.test(r.note + JSON.stringify(r.readouts))) fail(w, `lab output has undefined/NaN at ${cb}`);
            } catch (e) {
              fail(w, `lab ${cb}: ${(e as Error).message}`);
            }
        if (lab.sim) for (const c of lab.controls) if (lab.sim.values[c.id] && lab.sim.values[c.id].length !== c.options.length) fail(w, `sim values for ${c.id} do not match its options`);
      }
    }
  }
}

/* ---------------- build ---------------- */

const modules: ModuleDoc[] = courses.map(fromCourse);
for (const f of existsSync(join(SRC, 'additions')) ? readdirSync(join(SRC, 'additions')) : []) {
  const id = f.replace(/\.json$/, '');
  const at = modules.findIndex((m) => m.id === id);
  if (at < 0) fail(f, 'addition for unknown module');
  else modules[at] = merge(modules[at], read<Additions>(join(SRC, 'additions', f))!);
}
for (const f of existsSync(join(SRC, 'modules')) ? readdirSync(join(SRC, 'modules')) : []) modules.push(namespace(read<ModuleDoc>(join(SRC, 'modules', f))!));

/* ---------------- lesson details, links and metadata ---------------- */

const links = read<Links>(join(SRC, 'links.json')) ?? { areas: [], paths: [], redirects: {}, requires: {}, related: {} };
const allIds = new Set(modules.flatMap((m) => m.chapters.flatMap((c) => [c.id, ...c.lessons.map((l) => l.id)])));
const titles = new Map<string, string>();
const prevModules = new Map<string, ModuleDoc>();
for (const m of modules) {
  const old = read<ModuleDoc>(join(OUT, 'modules', `${m.id}.json`));
  if (old) prevModules.set(m.id, old);
}

for (const m of modules) {
  const extras = read<Record<string, LessonExtra>>(join(SRC, 'lessons', `${m.id}.json`)) ?? {};
  const used = new Set<string>();
  const n = m.chapters.length;
  m.chapters = m.chapters.map((ch, ci) => ({
    ...ch,
    lessons: ch.lessons.map((l) => {
      const ex = extras[short(l.id)];
      if (ex) used.add(short(l.id));
      const quiz = [...(l.quiz ?? []), ...(ex?.quiz ?? [])];
      const steps = l.views.diagram.steps.length;
      const minutes = Math.min(15, Math.max(2, Math.round(steps * 0.35 + l.points.length * 0.6 + quiz.length * 0.5 + (l.views.lab ? 2 : 0) + (l.code ? 1 : 0))));
      return {
        ...l,
        title: ex?.title ?? l.title,
        question: ex?.question ?? l.question,
        objectives: ex?.objectives ?? l.objectives,
        quiz: quiz.length ? quiz : undefined,
        minutes: l.minutes ?? minutes,
        level: ex?.level ?? l.level ?? LEVELS[Math.min(2, Math.floor((ci / Math.max(1, n)) * 3))],
        requires: links.requires[l.id] ?? l.requires,
      };
    }),
  }));
  for (const k of Object.keys(extras)) if (!used.has(k)) fail(`content-src/lessons/${m.id}.json`, `“${k}” matches no lesson`);
}

// Related lessons: curated links first, then lessons elsewhere that use the same parts or 3D models.
const everyLesson = modules.flatMap((m) => m.chapters.flatMap((ch) => ch.lessons.map((l) => ({ l, ch: ch.id }))));
for (const { l, ch } of everyLesson) {
  const mine = new Set([...(l.parts ?? []), ...(l.views.model?.models ?? [])]);
  const scored = mine.size
    ? everyLesson
        .filter((o) => o.l.id !== l.id && o.ch !== ch)
        .map((o) => ({ id: o.l.id, score: [...(o.l.parts ?? []), ...(o.l.views.model?.models ?? [])].filter((k) => mine.has(k)).length }))
        .filter((o) => o.score >= Math.min(2, mine.size))
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
        .map((o) => o.id)
    : [];
  const skip = new Set([l.id, ...(l.requires ?? [])]);
  const related = [...new Set([...(links.related[l.id] ?? []), ...(l.related ?? []), ...scored])].filter((id) => !skip.has(id)).slice(0, 4);
  l.related = related.length ? related : undefined;
}
for (const [from, ids] of [...Object.entries(links.requires), ...Object.entries(links.related)]) {
  if (!allIds.has(from)) fail('content-src/links.json', `unknown lesson ${from}`);
  for (const id of ids) if (!allIds.has(id)) fail('content-src/links.json', `unknown lesson ${id}`);
}
for (const p of links.paths) for (const st of p.steps) if (!allIds.has(st.lesson)) fail(`path ${p.id}`, `unknown lesson ${st.lesson}`);
for (const [from, to] of Object.entries(links.redirects)) {
  if (allIds.has(from)) fail('redirects', `${from} still exists, so it cannot redirect`);
  if (!allIds.has(to)) fail('redirects', `${from} points at unknown ${to}`);
}
for (const m of modules) if (!links.areas.some((a) => a.id === m.area)) warn(m.id, `area “${m.area}” is not listed in links.json`);

// A lesson's date only moves when its text does, so rebuilding is a no-op.
for (const m of modules) {
  const old = new Map(prevModules.get(m.id)?.chapters.flatMap((c) => c.lessons.map((l) => [l.id, l] as const)) ?? []);
  for (const ch of m.chapters)
    for (const l of ch.lessons) {
      const o = old.get(l.id);
      const same = o && JSON.stringify({ ...o, updated: undefined }) === JSON.stringify({ ...l, updated: undefined });
      l.updated = same && o?.updated ? o.updated : today;
    }
}

const seen = new Set<string>();
for (const m of modules) validate(m, seen);
if (warnings.length) {
  const kinds = new Map<string, number>();
  for (const w of warnings) kinds.set(w.slice(w.indexOf(': ') + 2).replace(/\d+/g, 'N'), (kinds.get(w.slice(w.indexOf(': ') + 2).replace(/\d+/g, 'N')) ?? 0) + 1);
  console.warn(`Warnings: ${[...kinds].map(([k, v]) => `${k} ×${v}`).join(', ')}`);
  if (process.env.VERBOSE) console.warn(warnings.join('\n'));
}
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problems; nothing written.`);
  process.exit(1);
}

mkdirSync(join(OUT, 'modules'), { recursive: true });
const index: ContentIndex = {
  schema: SCHEMA,
  updated: new Date().toISOString(),
  modules: [],
  license: 'CC-BY-4.0',
  attribution: `${SITE_NAME} contributors, ${SITE_URL}`,
  areas: links.areas,
  paths: links.paths,
  redirects: links.redirects,
};
for (const m of modules) {
  const body = JSON.stringify(m);
  writeFileSync(join(OUT, 'modules', `${m.id}.json`), body);
  index.modules.push({ id: m.id, title: m.title, file: `modules/${m.id}.json`, version: createHash('sha512').update(body).digest('hex').slice(0, 16), schema: m.schema });
}
// Keep the old timestamp when nothing changed, so re-running the build is a no-op (CI checks this).
const prev = read<ContentIndex>(join(OUT, 'index.json'));
const sameButDate = (a: ContentIndex) => JSON.stringify({ ...a, updated: '' });
if (prev && sameButDate(prev) === sameButDate(index)) index.updated = prev.updated;
const indexText = JSON.stringify(index, null, 1);
writeFileSync(join(OUT, 'index.json'), indexText);

// Sign the index so phones accept it. The private key never lives in the repo: it comes from
// CONTENT_SIGNING_KEY (PEM, e.g. a CI secret) or ~/.stepwise/content-signing.pem.
const keyPath = join(process.env.HOME ?? '', '.stepwise', 'content-signing.pem');
const pem = process.env.CONTENT_SIGNING_KEY ?? (existsSync(keyPath) ? readFileSync(keyPath, 'utf8') : undefined);
const sigPath = join(OUT, 'index.sig');
if (pem) {
  writeFileSync(sigPath, cryptoSign(null, Buffer.from(indexText, 'utf8'), pem).toString('base64') + '\n');
} else {
  const old = existsSync(sigPath) ? readFileSync(sigPath, 'utf8').trim() : '';
  const pub = createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(PUBLIC_KEY, 'base64')]), format: 'der', type: 'spki' });
  if (!old || !cryptoVerify(null, Buffer.from(indexText, 'utf8'), pub, Buffer.from(old, 'base64'))) {
    console.warn('content/index.json is NOT signed: phones will ignore this update until it is signed (set CONTENT_SIGNING_KEY).');
    if (process.env.REQUIRE_SIGNED) process.exit(1);
  }
}

// Static requires so the app bundles a copy of every pack.
writeFileSync(
  join(ROOT, 'src', 'content', 'bundled.ts'),
  `// Generated by scripts/build-content.ts. Do not edit.\nimport type { ContentIndex, ModuleDoc } from './schema';\n\nexport const bundledIndex = require('../../content/index.json') as ContentIndex;\nexport const bundledModules: Record<string, () => ModuleDoc> = {\n${modules.map((m) => `  '${m.id}': () => require('../../content/modules/${m.id}.json') as ModuleDoc,`).join('\n')}\n};\n`,
);

const lessons = modules.reduce((a, m) => a + m.chapters.reduce((b, c) => b + c.lessons.length, 0), 0);
const quizzes = modules.reduce((a, m) => a + m.chapters.reduce((b, c) => b + (c.quiz?.length ?? 0) + c.lessons.reduce((d, l) => d + (l.quiz?.length ?? 0), 0), 0), 0);
const sims = modules.reduce((a, m) => a + m.chapters.reduce((b, c) => b + c.lessons.filter((l) => l.views.lab?.sim).length, 0), 0);
console.log(`Breadboard layouts: ${coverage.built} of ${coverage.tried} circuits.`, [...coverage.reasons].map(([k, v]) => `${k} ×${v}`).join(', '));
console.log(`${modules.length} modules, ${lessons} lessons, ${quizzes} quiz questions, ${sims} live simulations. Written to content/.`);

/* ---------------- files for search engines and AI assistants ---------------- */

const PUB = join(ROOT, 'public');
mkdirSync(PUB, { recursive: true });
const url = (path: string) => SITE_URL + path;
const lessonPath = (id: string) => `/${id.slice(0, id.indexOf('~'))}/${short(id)}`;
const chapterPath = (id: string) => `/${id.slice(0, id.indexOf('~'))}/chapter/${short(id)}`;
const newest = (m: ModuleDoc) => m.chapters.flatMap((c) => c.lessons.map((l) => l.updated ?? today)).sort().pop() ?? today;
const siteDate = modules.map(newest).sort().pop() ?? today;

const entries: { loc: string; lastmod: string }[] = [
  { loc: url('/'), lastmod: siteDate },
  { loc: url('/components'), lastmod: siteDate },
  { loc: url('/workbench'), lastmod: siteDate },
  { loc: url('/about'), lastmod: siteDate },
  { loc: url('/privacy'), lastmod: siteDate },
];
for (const m of modules) {
  entries.push({ loc: url(`/${m.id}`), lastmod: newest(m) }, { loc: url(`/${m.id}/cheatsheet`), lastmod: newest(m) });
  for (const ch of m.chapters) {
    const d = ch.lessons.map((l) => l.updated ?? today).sort().pop()!;
    entries.push({ loc: url(chapterPath(ch.id)), lastmod: d });
    if (ch.quiz?.length) entries.push({ loc: url(`/${m.id}/practice/${short(ch.id)}`), lastmod: d });
    for (const l of ch.lessons) entries.push({ loc: url(lessonPath(l.id)), lastmod: l.updated ?? today });
  }
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
writeFileSync(join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map((e) => `  <url><loc>${esc(e.loc)}</loc><lastmod>${e.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(PUB, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /settings\n\nSitemap: ${url('/sitemap.xml')}\n`);

const intro = `# ${SITE_NAME}\n\n> Free, interactive lessons that show how things work one step at a time: electronics, Arduino and Raspberry Pi, robotics, algorithms, networking and system design. Every lesson has a step-through diagram, and many have a live circuit simulator, a 3D model or a quiz.\n\nLesson text is licensed CC BY 4.0 (credit "${SITE_NAME}" with a link). Code is MIT. No account, ads or tracking.\n`;
const short1 = (l: LessonDoc) => `- [${l.title}](${url(lessonPath(l.id))}): ${l.question ? `${l.question} ` : ''}${l.summary}.`;
writeFileSync(
  join(PUB, 'llms.txt'),
  `${intro}\n${modules.map((m) => `## ${m.title}\n\n${m.blurb}\n\n${m.chapters.map((ch) => `### ${ch.title}\n\n${ch.lessons.map(short1).join('\n')}`).join('\n\n')}`).join('\n\n')}\n\n## Optional\n\n- [Full lesson text](${url('/llms-full.txt')}): every lesson's explanation and steps as plain text.\n- [Components](${url('/components')}): electronic parts and their circuit symbols.\n`,
);
const full = (l: LessonDoc) =>
  [
    `### ${l.title}`,
    `URL: ${url(lessonPath(l.id))}`,
    l.question ? `Question: ${l.question}` : '',
    `Summary: ${l.summary}.`,
    l.objectives?.length ? `After this lesson you can:\n${l.objectives.map((o) => `- ${o}`).join('\n')}` : '',
    l.points.join('\n\n'),
    `Steps:\n${l.views.diagram.steps.map((s, i) => `${i + 1}. ${s.note}`).join('\n')}`,
    l.code ? `Code:\n\`\`\`\n${l.code}\n\`\`\`` : '',
    l.time || l.space ? `Cost: ${[l.time && `time ${l.time}`, l.space && `space ${l.space}`].filter(Boolean).join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
writeFileSync(join(PUB, 'llms-full.txt'), `${intro}\n${modules.map((m) => `## ${m.title}\n\n${m.chapters.map((ch) => `## ${m.title}: ${ch.title}\n\n${ch.lessons.map(full).join('\n\n')}`).join('\n\n')}`).join('\n\n')}\n`);
console.log(`Wrote public/sitemap.xml (${entries.length} pages), robots.txt, llms.txt and llms-full.txt.`);
