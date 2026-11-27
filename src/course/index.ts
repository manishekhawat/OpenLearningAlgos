import type { Chapter, Lesson } from '../engine/types';
import { foundations } from './ch01-foundations';
import { twoPointers } from './ch02-two-pointers';
import { slidingWindow } from './ch03-sliding-window';
import { binarySearch } from './ch04-binary-search';
import { sorting } from './ch05-sorting';
import { hashing } from './ch06-hashing';
import { linkedLists } from './ch07-linked-lists';
import { stacksQueues } from './ch08-stacks-queues';
import { recursion } from './ch09-recursion';
import { trees } from './ch10-trees';
import { heaps } from './ch11-heaps';
import { graphs } from './ch12-graphs';
import { dp } from './ch13-dp';
import { greedyStrings } from './ch14-greedy-strings';

export const chapters: Chapter[] = [
  foundations,
  twoPointers,
  slidingWindow,
  binarySearch,
  sorting,
  hashing,
  linkedLists,
  stacksQueues,
  recursion,
  trees,
  heaps,
  graphs,
  dp,
  greedyStrings,
];

export type Located = {
  chapter: Chapter;
  chapterIndex: number;
  lesson: Lesson;
  index: number;
  prev?: Lesson;
  next?: Lesson;
};

const flat: { chapter: Chapter; chapterIndex: number; lesson: Lesson; index: number }[] = chapters.flatMap((chapter, ci) =>
  chapter.lessons.map((lesson, index) => ({ chapter, chapterIndex: ci, lesson, index })),
);

export const allLessons = flat.map((f) => f.lesson);
export const lessonCount = flat.length;

export function locate(id: string): Located | undefined {
  const k = flat.findIndex((f) => f.lesson.id === id);
  if (k < 0) return undefined;
  return { ...flat[k], prev: flat[k - 1]?.lesson, next: flat[k + 1]?.lesson };
}

export const getChapter = (id: string) => chapters.find((c) => c.id === id);
