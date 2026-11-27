import type { Chapter } from '../../engine/types';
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
