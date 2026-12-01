/**
 * The live catalogue: modules from the content packs, turned into the shapes
 * the screens and engines use. It is rebuilt whenever new packs arrive.
 */
import type { LessonDoc, ModuleDoc } from '../content/schema';
import { labFrom } from '../content/sim';
import type { Chapter, Lesson } from '../engine/types';
import { registerTheme } from '../theme';
import { courses as builtin } from './builtin';

export type Course = {
  id: string;
  title: string;
  tagline: string;
  blurb: string;
  area: ModuleDoc['area'];
  chapters: (Chapter & { doc: ModuleDoc['chapters'][number] })[];
  codeLabel: string;
  codeStyle: 'code' | 'maths';
  hasComponents?: boolean;
};

export type RichLesson = Lesson & { doc: LessonDoc };

/** Built-in generators that can make fresh random examples, by lesson id. */
const generators = new Map<string, Lesson['steps']>();
for (const c of builtin) for (const ch of c.chapters) for (const l of ch.lessons) if (l.random) generators.set(l.id, l.steps);

function toLesson(doc: LessonDoc): RichLesson {
  const gen = doc.views.diagram.generator ? generators.get(doc.views.diagram.generator) : undefined;
  const steps = doc.views.diagram.steps;
  return {
    id: doc.id,
    title: doc.title,
    summary: doc.summary,
    points: doc.points,
    code: doc.code,
    time: doc.time,
    space: doc.space,
    parts: doc.parts,
    random: !!gen,
    steps: gen ?? (() => steps),
    lab: doc.views.lab ? labFrom(doc.views.lab) : undefined,
    models: doc.views.model?.models,
    doc,
  };
}

function toCourse(m: ModuleDoc): Course {
  registerTheme(m.id, m.theme);
  return {
    id: m.id,
    title: m.title,
    tagline: m.tagline,
    blurb: m.blurb,
    area: m.area,
    codeLabel: m.codeLabel,
    codeStyle: m.codeStyle,
    hasComponents: m.hasComponents,
    chapters: m.chapters.map((ch) => ({ id: ch.id, title: ch.title, blurb: ch.blurb, lessons: ch.lessons.map(toLesson), doc: ch })),
  };
}

/** Live list; replaced in place by setModules so existing imports see updates. */
export const courses: Course[] = [];
type Flat = { course: Course; chapter: Course['chapters'][number]; chapterIndex: number; lesson: RichLesson; index: number };
let flat: Flat[] = [];
export let lessonCount = 0;

export function setModules(mods: ModuleDoc[]) {
  courses.splice(0, courses.length, ...mods.map(toCourse));
  flat = courses.flatMap((course) => course.chapters.flatMap((chapter, ci) => chapter.lessons.map((lesson, index) => ({ course, chapter, chapterIndex: ci, lesson: lesson as RichLesson, index }))));
  lessonCount = flat.length;
}

export type Located = Flat & { prev?: Lesson; next?: Lesson };

export const getCourse = (id: string) => courses.find((c) => c.id === id);
export const courseLessons = (c: Course) => c.chapters.flatMap((ch) => ch.lessons);

/** Old lesson and chapter ids that were renamed, mapped to their new ids. */
let redirects: Record<string, string> = {};
export const setRedirects = (r: Record<string, string>) => (redirects = r);
/** Follows renames (at most a few hops, so a loop cannot hang the app). */
export function resolveId(id: string): string {
  for (let i = 0; i < 5 && redirects[id]; i++) id = redirects[id];
  return id;
}

export function locate(id: string): Located | undefined {
  id = resolveId(id);
  const k = flat.findIndex((f) => f.lesson.id === id);
  if (k < 0) return undefined;
  const sameCourse = (j: number) => (flat[j] && flat[j].course.id === flat[k].course.id ? flat[j].lesson : undefined);
  return { ...flat[k], prev: sameCourse(k - 1), next: sameCourse(k + 1) };
}

export function findChapter(id: string) {
  id = resolveId(id);
  for (const course of courses) {
    const i = course.chapters.findIndex((c) => c.id === id);
    if (i >= 0) return { course, chapter: course.chapters[i], index: i };
  }
  return undefined;
}
