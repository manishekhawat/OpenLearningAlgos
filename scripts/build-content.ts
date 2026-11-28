/**
 * Builds the content packs in content/ from:
 *   - the built-in courses in src/courses (exported as data),
 *   - content-src/quizzes/<module>.json (chapter and lesson quizzes and exercises),
 *   - content-src/additions/<module>.json (lessons written as JSON, merged into a module),
 *   - content-src/modules/<module>.json (whole modules written as JSON).
 * Then validates everything the app will read and writes content/index.json.
 *
 *   npx tsx scripts/build-content.ts
 */
import { createHash } from 'crypto';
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

const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'content-src');
const OUT = join(ROOT, 'content');
const read = <T,>(p: string): T | undefined => (existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as T) : undefined);

type Extras = { chapters?: Record<string, { quiz?: Question[]; exercises?: Exercise[] }>; lessons?: Record<string, { quiz?: Question[]; exercises?: Exercise[] }> };
type Additions = { chapters: (Partial<ChapterDoc> & { id: string; lessons: LessonDoc[] })[] };

const AREA: Record<string, ModuleDoc['area']> = { algorithms: 'Computer science', 'system-design': 'Software engineering', networking: 'Computer science', electronics: 'Electronics', makers: 'Embedded systems' };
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

function checkQuiz(where: string, qs?: Question[]) {
  for (const q of qs ?? []) if (!(q.answer >= 0 && q.answer < q.options.length) || q.options.length < 2 || !q.explain) fail(where, `bad question “${q.q}”`);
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

const seen = new Set<string>();
for (const m of modules) validate(m, seen);
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problems; nothing written.`);
  process.exit(1);
}

mkdirSync(join(OUT, 'modules'), { recursive: true });
const index: ContentIndex = { schema: SCHEMA, updated: new Date().toISOString(), modules: [] };
for (const m of modules) {
  const body = JSON.stringify(m);
  writeFileSync(join(OUT, 'modules', `${m.id}.json`), body);
  index.modules.push({ id: m.id, title: m.title, file: `modules/${m.id}.json`, version: createHash('sha1').update(body).digest('hex').slice(0, 12), schema: m.schema });
}
// Keep the old timestamp when nothing changed, so re-running the build is a no-op (CI checks this).
const prev = read<ContentIndex>(join(OUT, 'index.json'));
if (prev && JSON.stringify(prev.modules) === JSON.stringify(index.modules)) index.updated = prev.updated;
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));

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
