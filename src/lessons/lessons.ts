import { colors } from '../colors';
import type { Lesson, LessonInput, Step } from './types';

const A = colors.pointerA;
const B = colors.pointerB;
const C = colors.pointerC;

const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
const range = (from: number, to: number) => {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
};
const outside = (n: number, lo: number, hi: number) => range(0, n - 1).filter((i) => i < lo || i > hi);

function sortedUnique(n: number, max: number): number[] {
  const set = new Set<number>();
  while (set.size < n) set.add(rand(1, max));
  return [...set].sort((a, b) => a - b);
}

/* ------------------------------------------------------------------ */
/* 1. Two pointers: pair with a given sum in a sorted array            */
/* ------------------------------------------------------------------ */
const twoPointers: Lesson = {
  id: 'two-pointers',
  number: 1,
  title: 'Two Pointers',
  tagline: 'Squeeze in from both ends',
  color: '#5AA9FF',
  idea: [
    'Put one finger on the smallest value and one on the largest.',
    'If their sum is too small, the only way to grow it is to move the left finger right. Too big? Move the right finger left.',
    'Every move rules out a whole value for good, so you never check the same pair twice.',
  ],
  whenToUse: [
    'The array is sorted (or you can sort it).',
    'You are looking for a pair or triple that meets a condition.',
    'You want to reverse or partition something in place.',
  ],
  time: 'O(n)',
  space: 'O(1)',
  code: `function pairWithSum(arr, target) {
  let l = 0, r = arr.length - 1;
  while (l < r) {
    const sum = arr[l] + arr[r];
    if (sum === target) return [l, r];
    if (sum < target) l++;   // need bigger
    else r--;                // need smaller
  }
  return null;
}`,
  describeInput: (i) => `Find two numbers that add to ${i.target}`,
  makeInput: () => {
    const arr = sortedUnique(8, 30);
    const a = rand(0, 6);
    const b = rand(a + 1, 7);
    return { arr, target: arr[a] + arr[b] };
  },
  run: ({ arr, target = 0 }) => {
    const steps: Step[] = [];
    let l = 0;
    let r = arr.length - 1;
    steps.push({
      cells: arr,
      pointers: [
        { index: l, label: 'L', color: A },
        { index: r, label: 'R', color: B },
      ],
      vars: [{ label: 'target', value: target }],
      note: `Start with L on the smallest value and R on the largest. We want two numbers that add up to ${target}.`,
    });
    while (l < r) {
      const sum = arr[l] + arr[r];
      const base = {
        cells: arr,
        pointers: [
          { index: l, label: 'L', color: A },
          { index: r, label: 'R', color: B },
        ],
        dimmed: outside(arr.length, l, r),
        vars: [
          { label: 'target', value: target },
          { label: 'sum', value: sum },
        ],
      };
      if (sum === target) {
        steps.push({ ...base, found: [l, r], note: `${arr[l]} + ${arr[r]} = ${sum}. That's the pair!` });
        return steps;
      }
      if (sum < target) {
        steps.push({
          ...base,
          note: `${arr[l]} + ${arr[r]} = ${sum}, too small. ${arr[l]} can't be part of the answer, so L moves right.`,
        });
        l++;
      } else {
        steps.push({
          ...base,
          note: `${arr[l]} + ${arr[r]} = ${sum}, too big. ${arr[r]} can't be part of the answer, so R moves left.`,
        });
        r--;
      }
    }
    steps.push({ cells: arr, pointers: [], dimmed: range(0, arr.length - 1), note: 'The pointers met. No pair adds up to the target.' });
    return steps;
  },
};

/* ------------------------------------------------------------------ */
/* 2. Sliding window: max sum of k consecutive values                   */
/* ------------------------------------------------------------------ */
const slidingWindow: Lesson = {
  id: 'sliding-window',
  number: 2,
  title: 'Sliding Window',
  tagline: 'Reuse work as the frame slides',
  color: '#FF8A5B',
  idea: [
    'Look at k neighbours at a time through a "window".',
    'When the window slides one step, only two things change: one value enters on the right and one leaves on the left.',
    'So instead of re-adding all k values, add the newcomer and subtract the leaver.',
  ],
  whenToUse: [
    'The question is about contiguous subarrays or substrings.',
    'You see words like "consecutive", "window", "longest run" or "k in a row".',
    'A brute force would recompute overlapping ranges again and again.',
  ],
  time: 'O(n)',
  space: 'O(1)',
  code: `function maxWindowSum(arr, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += arr[i];
  let best = sum;
  for (let i = k; i < arr.length; i++) {
    sum += arr[i] - arr[i - k]; // in, out
    best = Math.max(best, sum);
  }
  return best;
}`,
  describeInput: (i) => `Largest sum of ${i.k} values in a row`,
  makeInput: () => ({ arr: Array.from({ length: 9 }, () => rand(1, 9)), k: 3 }),
  run: ({ arr, k = 3 }) => {
    const steps: Step[] = [];
    let sum = 0;
    for (let i = 0; i < k; i++) sum += arr[i];
    let best = sum;
    let bestStart = 0;
    steps.push({
      cells: arr,
      pointers: [
        { index: 0, label: 'L', color: A },
        { index: k - 1, label: 'R', color: B },
      ],
      window: [0, k - 1],
      vars: [
        { label: 'sum', value: sum },
        { label: 'best', value: best },
      ],
      note: `Add up the first ${k} values: ${arr.slice(0, k).join(' + ')} = ${sum}. That's our best so far.`,
    });
    for (let i = k; i < arr.length; i++) {
      const out = arr[i - k];
      sum += arr[i] - out;
      const start = i - k + 1;
      const improved = sum > best;
      if (improved) {
        best = sum;
        bestStart = start;
      }
      steps.push({
        cells: arr,
        pointers: [
          { index: start, label: 'L', color: A },
          { index: i, label: 'R', color: B },
        ],
        window: [start, i],
        vars: [
          { label: 'sum', value: sum },
          { label: 'best', value: best },
        ],
        note: `Slide right: add ${arr[i]}, drop ${out}. Sum is now ${sum}.${improved ? ' New best!' : ''}`,
      });
    }
    steps.push({
      cells: arr,
      pointers: [],
      found: range(bestStart, bestStart + k - 1),
      vars: [{ label: 'best', value: best }],
      note: `The best window adds up to ${best}. Each value entered once and left once, so it's one pass.`,
    });
    return steps;
  },
};

/* ------------------------------------------------------------------ */
/* 3. Binary search                                                     */
/* ------------------------------------------------------------------ */
const binarySearch: Lesson = {
  id: 'binary-search',
  number: 3,
  title: 'Binary Search',
  tagline: 'Halve the haystack every step',
  color: '#C792EA',
  idea: [
    'In a sorted list, the middle value tells you which half the target must be in.',
    'Throw the other half away and repeat on what is left.',
    '1,000,000 items take only about 20 checks, because each check halves the list.',
  ],
  whenToUse: [
    'The data is sorted.',
    'You can ask a yes/no question that flips once ("is it at least X?").',
    'You need the first or last position where something becomes true.',
  ],
  time: 'O(log n)',
  space: 'O(1)',
  code: `function binarySearch(arr, target) {
  let lo = 0, hi = arr.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
  describeInput: (i) => `Is ${i.target} in the list?`,
  makeInput: () => {
    const arr = sortedUnique(10, 50);
    if (Math.random() < 0.75) return { arr, target: arr[rand(0, 9)] };
    let t = rand(1, 50);
    while (arr.includes(t)) t = rand(1, 50);
    return { arr, target: t };
  },
  run: ({ arr, target = 0 }) => {
    const steps: Step[] = [];
    let lo = 0;
    let hi = arr.length - 1;
    steps.push({
      cells: arr,
      pointers: [
        { index: lo, label: 'lo', color: A },
        { index: hi, label: 'hi', color: B },
      ],
      vars: [{ label: 'target', value: target }],
      note: `The list is sorted. The target ${target} could be anywhere between lo and hi.`,
    });
    let checks = 0;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      checks++;
      const base = {
        cells: arr,
        pointers: [
          { index: lo, label: 'lo', color: A },
          { index: mid, label: 'mid', color: C },
          { index: hi, label: 'hi', color: B },
        ],
        dimmed: outside(arr.length, lo, hi),
        vars: [
          { label: 'target', value: target },
          { label: 'checks', value: checks },
        ],
      };
      if (arr[mid] === target) {
        steps.push({ ...base, found: [mid], note: `The middle value is ${arr[mid]}. Found it at index ${mid} in ${checks} check${checks > 1 ? 's' : ''}.` });
        return steps;
      }
      if (arr[mid] < target) {
        steps.push({ ...base, note: `The middle value is ${arr[mid]}, smaller than ${target}. Everything from lo to mid is too small, so lo jumps past mid.` });
        lo = mid + 1;
      } else {
        steps.push({ ...base, note: `The middle value is ${arr[mid]}, bigger than ${target}. Everything from mid to hi is too big, so hi jumps before mid.` });
        hi = mid - 1;
      }
    }
    steps.push({
      cells: arr,
      pointers: [],
      dimmed: range(0, arr.length - 1),
      vars: [{ label: 'checks', value: checks }],
      note: `lo moved past hi, so there's nowhere left to look. ${target} isn't in the list (${checks} checks).`,
    });
    return steps;
  },
};

/* ------------------------------------------------------------------ */
/* 4. Fast & slow pointers: remove duplicates in place                  */
/* ------------------------------------------------------------------ */
const fastSlow: Lesson = {
  id: 'fast-slow',
  number: 4,
  title: 'Fast & Slow',
  tagline: 'A scout and a writer',
  color: '#3DDC97',
  idea: [
    'Two pointers move in the same direction at different speeds.',
    'The fast one scouts every element. The slow one only moves when there is something worth keeping.',
    'Everything up to the slow pointer is the finished answer, built in place with no extra array.',
  ],
  whenToUse: [
    'Removing or compacting items in place.',
    'Detecting a cycle in a linked list (the fast pointer laps the slow one).',
    'Finding the middle of a linked list in one pass.',
  ],
  time: 'O(n)',
  space: 'O(1)',
  code: `function dedupe(arr) {        // arr is sorted
  let slow = 0;
  for (let fast = 1; fast < arr.length; fast++) {
    if (arr[fast] !== arr[slow]) {
      slow++;
      arr[slow] = arr[fast];   // keep it
    }
  }
  return slow + 1;             // new length
}`,
  describeInput: () => 'Remove duplicates in place',
  makeInput: () => ({ arr: Array.from({ length: 9 }, () => rand(1, 6)).sort((a, b) => a - b) }),
  run: ({ arr }) => {
    const a = [...arr];
    const steps: Step[] = [];
    let slow = 0;
    steps.push({
      cells: [...a],
      pointers: [
        { index: 0, label: 'slow', color: A },
        { index: Math.min(1, a.length - 1), label: 'fast', color: B },
      ],
      window: [0, 0],
      note: 'The first value is always kept. slow marks the end of the unique part; fast scouts ahead.',
    });
    for (let fast = 1; fast < a.length; fast++) {
      if (a[fast] !== a[slow]) {
        slow++;
        a[slow] = a[fast];
        steps.push({
          cells: [...a],
          pointers: [
            { index: slow, label: 'slow', color: A },
            { index: fast, label: 'fast', color: B },
          ],
          window: [0, slow],
          vars: [{ label: 'kept', value: slow + 1 }],
          note: `${a[fast]} is new. slow steps forward and writes ${a[fast]} there.`,
        });
      } else {
        steps.push({
          cells: [...a],
          pointers: [
            { index: slow, label: 'slow', color: A },
            { index: fast, label: 'fast', color: B },
          ],
          window: [0, slow],
          vars: [{ label: 'kept', value: slow + 1 }],
          note: `${a[fast]} is the same as the last kept value. A duplicate, so fast just moves on.`,
        });
      }
    }
    steps.push({
      cells: [...a],
      pointers: [],
      found: range(0, slow),
      dimmed: range(slow + 1, a.length - 1),
      vars: [{ label: 'new length', value: slow + 1 }],
      note: `Done. The first ${slow + 1} slots hold every unique value; whatever is after them is leftover.`,
    });
    return steps;
  },
};

/* ------------------------------------------------------------------ */
/* 5. Prefix sums                                                        */
/* ------------------------------------------------------------------ */
const prefixSums: Lesson = {
  id: 'prefix-sums',
  number: 5,
  title: 'Prefix Sums',
  tagline: 'Pay once, answer instantly',
  color: '#FFD166',
  idea: [
    'Walk the list once, writing down the running total at each position.',
    'The sum of any stretch from i to j is then just total-up-to-j minus total-up-to-(i−1).',
    'One pass of setup turns every range question into a single subtraction.',
  ],
  whenToUse: [
    'You will be asked for many range sums on the same data.',
    'Counting subarrays with a given sum (pair it with a hash map).',
    'The 2-D version answers rectangle sums in a grid.',
  ],
  time: 'O(n) setup, O(1) per query',
  space: 'O(n)',
  code: `function buildPrefix(arr) {
  const total = [];
  let run = 0;
  for (const x of arr) total.push(run += x);
  return total;
}
// sum of arr[i..j]
const rangeSum = (total, i, j) =>
  total[j] - (i > 0 ? total[i - 1] : 0);`,
  describeInput: (i) => (i.query ? `Sum from index ${i.query[0]} to ${i.query[1]}` : ''),
  makeInput: () => {
    const arr = Array.from({ length: 7 }, () => rand(1, 9));
    const i = rand(0, 4);
    const j = rand(i + 1, 6);
    return { arr, query: [i, j] };
  },
  run: ({ arr, query = [0, 1] }) => {
    const steps: Step[] = [];
    const total: (number | null)[] = arr.map(() => null);
    let run = 0;
    steps.push({
      cells: arr,
      pointers: [],
      row2: { label: 'total', values: [...total] },
      note: 'Step 1: walk the list once and write the running total under each value.',
    });
    arr.forEach((x, i) => {
      const prev = run;
      run += x;
      total[i] = run;
      steps.push({
        cells: arr,
        pointers: [{ index: i, label: 'i', color: A }],
        row2: { label: 'total', values: [...total], highlight: [i] },
        note: i === 0 ? `The total up to index 0 is just ${x}.` : `${prev} + ${x} = ${run}.`,
      });
    });
    const [qi, qj] = query;
    const S = total as number[];
    steps.push({
      cells: arr,
      pointers: [
        { index: qi, label: 'i', color: A },
        { index: qj, label: 'j', color: B },
      ],
      window: [qi, qj],
      row2: { label: 'total', values: [...total] },
      note: `Step 2: someone asks for the sum from index ${qi} to ${qj}. No need to add those up one by one.`,
    });
    const ans = S[qj] - (qi > 0 ? S[qi - 1] : 0);
    steps.push({
      cells: arr,
      pointers: [
        { index: qi, label: 'i', color: A },
        { index: qj, label: 'j', color: B },
      ],
      found: range(qi, qj),
      row2: { label: 'total', values: [...total], highlight: qi > 0 ? [qi - 1, qj] : [qj] },
      vars: [{ label: 'answer', value: ans }],
      note:
        qi > 0
          ? `Total up to ${qj} is ${S[qj]}. Take away the total before the range (index ${qi - 1}: ${S[qi - 1]}). ${S[qj]} − ${S[qi - 1]} = ${ans}.`
          : `The range starts at 0, so the answer is just the total up to ${qj}: ${ans}.`,
    });
    return steps;
  },
};

/* ------------------------------------------------------------------ */
/* 6. Kadane's algorithm: max subarray                                   */
/* ------------------------------------------------------------------ */
const kadane: Lesson = {
  id: 'kadane',
  number: 6,
  title: "Kadane's Max Run",
  tagline: 'Keep the streak or start fresh',
  color: '#FF6B9A',
  idea: [
    'Walk left to right, carrying the best sum of a run that ends right here.',
    'At each value, ask: is it better to add this to my current run, or to start a new run from this value alone?',
    'A run that has gone negative only drags the future down, so drop it.',
  ],
  whenToUse: [
    'Largest sum (or product, with a tweak) of a contiguous subarray.',
    'Best time to buy and sell once, framed as daily price changes.',
    'Any "best streak" question with gains and losses.',
  ],
  time: 'O(n)',
  space: 'O(1)',
  code: `function maxSubarray(arr) {
  let cur = arr[0], best = arr[0];
  for (let i = 1; i < arr.length; i++) {
    cur = Math.max(arr[i], cur + arr[i]);
    best = Math.max(best, cur);
  }
  return best;
}`,
  describeInput: () => 'Largest sum of any run in a row',
  makeInput: () => {
    let arr: number[];
    do arr = Array.from({ length: 9 }, () => rand(-8, 8));
    while (arr.filter((x) => x > 0).length < 3);
    return { arr };
  },
  run: ({ arr }) => {
    const steps: Step[] = [];
    let cur = arr[0];
    let best = arr[0];
    let start = 0;
    let bs = 0;
    let be = 0;
    steps.push({
      cells: arr,
      pointers: [{ index: 0, label: 'i', color: A }],
      window: [0, 0],
      vars: [
        { label: 'cur', value: cur },
        { label: 'best', value: best },
      ],
      note: `Start with the first value, ${arr[0]}, as both the current run and the best.`,
    });
    for (let i = 1; i < arr.length; i++) {
      const prev = cur;
      let note: string;
      if (arr[i] > prev + arr[i]) {
        cur = arr[i];
        start = i;
        note = `Carrying ${prev} would only hurt. Start a fresh run at ${arr[i]}.`;
      } else {
        cur = prev + arr[i];
        note = `Extend the run: ${prev} + ${arr[i]} = ${cur}.`;
      }
      if (cur > best) {
        best = cur;
        bs = start;
        be = i;
        note += ' New best!';
      }
      steps.push({
        cells: arr,
        pointers: [{ index: i, label: 'i', color: A }],
        window: [start, i],
        vars: [
          { label: 'cur', value: cur },
          { label: 'best', value: best },
        ],
        note,
      });
    }
    steps.push({
      cells: arr,
      pointers: [],
      found: range(bs, be),
      vars: [{ label: 'best', value: best }],
      note: `The best run is from index ${bs} to ${be}, adding up to ${best}.`,
    });
    return steps;
  },
};

export const lessons: Lesson[] = [twoPointers, slidingWindow, binarySearch, fastSlow, prefixSums, kadane];

export const getLesson = (id: string) => lessons.find((l) => l.id === id);

export type { Lesson, LessonInput, Step };
