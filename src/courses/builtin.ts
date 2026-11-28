import type { Chapter, Lesson } from '../engine/types';
import type { CourseId } from '../theme';
import { chapters as algoChapters } from './algorithms/chapters';
import { chapters as elChapters } from './electronics/chapters';
import { chapters as makerChapters } from './makers/chapters';
import { chapters as netChapters } from './networking/chapters';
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

/** The courses written in TypeScript. scripts/build-content.ts exports them as content packs; the app only uses them as generators for lessons with random examples. */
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
    id: 'networking',
    title: 'Networking',
    tagline: 'How data crosses the internet, packet by packet',
    blurb: 'Addresses, routers, TCP and UDP, DNS, HTTP and TLS: follow real packets and see what each layer adds.',
    chapters: ns('networking', netChapters),
    codeLabel: 'Example',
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

