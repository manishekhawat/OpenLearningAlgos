import type { Chapter, Lesson } from '../engine/types';
import { foundations } from './ch01-foundations';
import { scaling } from './ch02-scaling';
import { data } from './ch03-data';
import { communication } from './ch04-communication';
import { reliability } from './ch05-reliability';
import { architecture } from './ch06-architecture';
import { security } from './ch07-security';
import { shipping } from './ch08-shipping';
import { caseStudies } from './ch09-case-studies';

export const chapters: Chapter[] = [foundations, scaling, data, communication, reliability, architecture, security, shipping, caseStudies];

export type Located = {
  chapter: Chapter;
  chapterIndex: number;
  lesson: Lesson;
  index: number;
  prev?: Lesson;
  next?: Lesson;
};

const flat = chapters.flatMap((chapter, ci) => chapter.lessons.map((lesson, index) => ({ chapter, chapterIndex: ci, lesson, index })));

export const allLessons = flat.map((f) => f.lesson);
export const lessonCount = flat.length;

export function locate(id: string): Located | undefined {
  const k = flat.findIndex((f) => f.lesson.id === id);
  if (k < 0) return undefined;
  return { ...flat[k], prev: flat[k - 1]?.lesson, next: flat[k + 1]?.lesson };
}

export const getChapter = (id: string) => chapters.find((c) => c.id === id);
