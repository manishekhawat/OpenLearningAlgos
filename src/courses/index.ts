import type { Chapter, Lesson } from '../engine/types';
import type { CourseId } from '../theme';
import { chapters as algoChapters } from './algorithms/chapters';
import { chapters as elChapters } from './electronics/chapters';
import { chapters as makerChapters } from './makers/chapters';
import { chapters as sdChapters } from './system-design/chapters';

export type Course = {
  id: CourseId;
  title: string;
  /** One line under the title. */
  tagline: string;
  blurb: string;
  chapters: Chapter[];
  /** Heading for the lesson’s formula or code tab. */
  codeLabel: string;
  hasComponents?: boolean;
};

const ns = (course: CourseId, chs: Chapter[]): Chapter[] =>
  chs.map((c) => ({ ...c, id: `${course}~${c.id}`, lessons: c.lessons.map((l) => ({ ...l, id: `${course}~${l.id}` })) }));

export const courses: Course[] = [
  {
    id: 'algorithms',
    title: 'Algorithms',
    tagline: 'Data structures and algorithms, one step at a time',
    blurb: 'Arrays, sorting, trees, graphs and dynamic programming, each as a diagram you step through.',
    chapters: ns('algorithms', algoChapters),
    codeLabel: 'Code',
  },
  {
    id: 'system-design',
    title: 'System design',
    tagline: 'How large systems work, one request at a time',
    blurb: 'Watch requests move through load balancers, caches, queues and databases, and see why each piece is there.',
    chapters: ns('system-design', sdChapters),
    codeLabel: 'Code',
  },
  {
    id: 'electronics',
    title: 'Electronics',
    tagline: 'From the first circuit to logic chips',
    blurb: 'Build circuits you can switch on and change, and watch the current flow.',
    chapters: ns('electronics', elChapters),
    codeLabel: 'Maths',
    hasComponents: true,
  },
  {
    id: 'makers',
    title: 'Arduino and Raspberry Pi',
    tagline: 'Make real hardware do things, from blinking an LED to a Wi-Fi rover',
    blurb: 'Program an Arduino Uno in C++ and a Raspberry Pi 4 or 5 in Python, wire up sensors and motors, and make the two boards work together.',
    chapters: ns('makers', makerChapters),
    codeLabel: 'Code',
  },
];

export type Located = {
  course: Course;
  chapter: Chapter;
  chapterIndex: number;
  lesson: Lesson;
  index: number;
  prev?: Lesson;
  next?: Lesson;
};

const flat = courses.flatMap((course) => course.chapters.flatMap((chapter, ci) => chapter.lessons.map((lesson, index) => ({ course, chapter, chapterIndex: ci, lesson, index }))));

export const lessonCount = flat.length;
export const getCourse = (id: string) => courses.find((c) => c.id === id);
export const courseLessons = (c: Course) => c.chapters.flatMap((ch) => ch.lessons);

export function locate(id: string): Located | undefined {
  const k = flat.findIndex((f) => f.lesson.id === id);
  if (k < 0) return undefined;
  const sameCourse = (j: number) => (flat[j] && flat[j].course.id === flat[k].course.id ? flat[j].lesson : undefined);
  return { ...flat[k], prev: sameCourse(k - 1), next: sameCourse(k + 1) };
}

export function findChapter(id: string) {
  for (const course of courses) {
    const i = course.chapters.findIndex((c) => c.id === id);
    if (i >= 0) return { course, chapter: course.chapters[i], index: i };
  }
  return undefined;
}
