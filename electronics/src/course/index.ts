import type { Chapter, Lesson } from '../engine/types';
import { basics } from './ch01-basics';
import { resistors } from './ch02-resistors';
import { leds } from './ch03-leds';
import { capacitors } from './ch04-capacitors';
import { switches } from './ch05-switches';
import { transistors } from './ch06-transistors';
import { sensors } from './ch07-sensors';
import { opamps } from './ch08-opamps';
import { timer555 } from './ch09-555';
import { logic } from './ch10-logic';

export const chapters: Chapter[] = [basics, resistors, leds, capacitors, switches, transistors, sensors, opamps, timer555, logic];

export type Located = { chapter: Chapter; chapterIndex: number; lesson: Lesson; index: number; prev?: Lesson; next?: Lesson };

const flat = chapters.flatMap((chapter, ci) => chapter.lessons.map((lesson, index) => ({ chapter, chapterIndex: ci, lesson, index })));

export const allLessons = flat.map((f) => f.lesson);
export const lessonCount = flat.length;

export function locate(id: string): Located | undefined {
  const k = flat.findIndex((f) => f.lesson.id === id);
  if (k < 0) return undefined;
  return { ...flat[k], prev: flat[k - 1]?.lesson, next: flat[k + 1]?.lesson };
}

export const getChapter = (id: string) => chapters.find((c) => c.id === id);
