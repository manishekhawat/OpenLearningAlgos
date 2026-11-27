import { arr, mk, paint, randArr, range, ri, sortedUnique, step, tm } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';

const P = (lo: number, mid: number | null, hi: number) => [
  { at: lo, label: 'lo' },
  ...(mid === null ? [] : [{ at: mid, label: 'mid', color: 'c' as const }]),
  { at: hi, label: 'hi', color: 'b' as const },
];
const live = (items: Item[], lo: number, hi: number, extra: Record<number, 'compare' | 'found' | 'active' | undefined> = {}) =>
  paint(items, { ...Object.fromEntries(items.map((_, i) => [i, i < lo || i > hi ? 'muted' : undefined])), ...extra });

export const binarySearch: Chapter = {
  id: 'binary-search',
  title: 'Binary search',
  blurb: 'Halve the search space with every question, whenever the data has an order to lean on.',
  lessons: [
    {
      id: 'classic-binary-search',
      title: 'Classic binary search',
      summary: 'Check the middle, keep the half that can still hold the target',
      points: [
        'In a sorted list, the middle value tells you which half the target must be in. The other half can be thrown away without looking at it.',
        'Keep two bounds, lo and hi. Each round, look at the middle. Equal: done. Too small: the target is to the right, so lo jumps past mid. Too big: hi jumps before mid.',
        'If lo passes hi, nothing is left to search and the target is not there. A million items take at most 20 rounds.',
      ],
      code: `function search(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = sortedUnique(rng, 11, 60);
        const target = rng() < 0.8 ? v[ri(rng, 0, 10)] : 61;
        const items = mk(v);
        let lo = 0;
        let hi = v.length - 1;
        let checks = 0;
        const s: Step[] = [step(`Is ${target} in this sorted list?`, arr(paint(items), { ptrs: P(lo, null, hi) }), { target })];
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          checks++;
          if (v[mid] === target) {
            s.push(step(`The middle value is ${v[mid]}. Found it in ${checks} check${checks > 1 ? 's' : ''}.`, arr(live(items, lo, hi, { [mid]: 'found' }), { ptrs: P(lo, mid, hi) }), { target, checks }));
            return s;
          }
          const right = v[mid] < target;
          s.push(step(`The middle value is ${v[mid]}, ${right ? 'smaller' : 'bigger'} than ${target}. Throw away the ${right ? 'left' : 'right'} half, mid included.`, arr(live(items, lo, hi, { [mid]: 'compare' }), { ptrs: P(lo, mid, hi) }), { target, checks }));
          if (right) lo = mid + 1;
          else hi = mid - 1;
        }
        s.push(step(`lo passed hi, so there is nowhere left to look. ${target} is not in the list.`, arr(paint(items, {}, 'muted')), { target, checks }));
        return s;
      },
    },
    {
      id: 'first-occurrence',
      title: 'First occurrence',
      summary: 'When you find a match, keep searching to the left',
      points: [
        'With repeated values, plain binary search may land on any copy. Often you need the first one.',
        'When the middle matches, write it down as the best answer so far, then keep searching the left half in case an earlier copy exists.',
        'The same idea, mirrored, finds the last occurrence. Together they count how many times a value appears in O(log n).',
      ],
      code: `function firstIndex(a, target) {
  let lo = 0, hi = a.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] >= target) {
      if (a[mid] === target) ans = mid;
      hi = mid - 1;
    } else lo = mid + 1;
  }
  return ans;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const target = ri(rng, 4, 6);
        const v = [...randArr(rng, 3, 1, target - 1), ...Array(ri(rng, 3, 4)).fill(target), ...randArr(rng, 3, target + 1, 9)].sort((a, b) => a - b);
        const items = mk(v);
        let lo = 0;
        let hi = v.length - 1;
        let ans = -1;
        const s: Step[] = [step(`${target} appears several times. Find the first one.`, arr(paint(items), { ptrs: P(lo, null, hi) }), { target, ans })];
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (v[mid] >= target) {
            const hit = v[mid] === target;
            if (hit) ans = mid;
            s.push(step(hit ? `Match at ${mid}. Remember it, but an earlier copy could exist, so keep looking left.` : `${v[mid]} is bigger than ${target}. Search left.`, arr(live(items, lo, hi, { [mid]: hit ? 'found' : 'compare' }), { ptrs: P(lo, mid, hi) }), { target, ans }));
            hi = mid - 1;
          } else {
            s.push(step(`${v[mid]} is smaller than ${target}. The first ${target} must be to the right.`, arr(live(items, lo, hi, { [mid]: 'compare' }), { ptrs: P(lo, mid, hi) }), { target, ans }));
            lo = mid + 1;
          }
        }
        s.push(step(`Search space is empty. The first ${target} is at index ${ans}.`, arr(paint(items, tm([ans, 'found']), 'muted')), { ans }));
        return s;
      },
    },
    {
      id: 'insert-position',
      title: 'Where would it go',
      summary: 'Binary search can return the slot a missing value belongs in',
      points: [
        'Sometimes the value is not there, and the useful answer is where it would be inserted to keep the list sorted.',
        'Run the usual search. When it ends, lo has stopped exactly at the first position whose value is larger than the target.',
        'This "lower bound" is the building block for inserting into sorted lists, counting values in a range, and many search-on-answer problems.',
      ],
      code: `function insertAt(a, target) {
  let lo = 0, hi = a.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = sortedUnique(rng, 8, 40).map((x) => x * 2);
        const target = v[ri(rng, 1, 6)] - 1;
        const items = mk(v);
        let lo = 0;
        let hi = v.length;
        const s: Step[] = [step(`Where should ${target} go to keep the list sorted? hi starts one past the end.`, arr(paint(items), { slots: v.length + 1, ptrs: P(lo, null, hi) }), { target })];
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          const less = v[mid] < target;
          s.push(step(less ? `${v[mid]} < ${target}: the slot is to the right of ${mid}.` : `${v[mid]} ≥ ${target}: the slot is at ${mid} or to its left.`, arr(live(items, lo, hi - 1, { [mid]: 'compare' }), { slots: v.length + 1, ptrs: P(lo, mid, hi) }), { target }));
          if (less) lo = mid + 1;
          else hi = mid;
        }
        const placed = [...items.slice(0, lo), { id: 'new', v: target, tone: 'found' as const }, ...items.slice(lo)];
        s.push(step(`lo and hi meet at ${lo}. ${target} belongs there.`, arr(paint(placed, tm([lo, 'found']), 'done'), { slots: v.length + 1 }), { at: lo }));
        return s;
      },
    },
    {
      id: 'rotated-array',
      title: 'Search a rotated list',
      summary: 'One half is always properly sorted; use it to decide where to go',
      points: [
        'A sorted list rotated at some point, like 15 18 22 3 6 9 12, is no longer sorted, but it is two sorted runs.',
        'Split at the middle. At least one half is in order, which you can tell by comparing its ends. If the target fits inside that ordered half, go there. Otherwise go to the other half.',
        'Every round still discards half, so it stays O(log n).',
      ],
      code: `function searchRotated(a, t) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === t) return mid;
    if (a[lo] <= a[mid]) {          // left half sorted
      if (a[lo] <= t && t < a[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {                         // right half sorted
      if (a[mid] < t && t <= a[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const base = sortedUnique(rng, 9, 50);
        const k = ri(rng, 2, 6);
        const v = [...base.slice(k), ...base.slice(0, k)];
        const target = v[ri(rng, 0, 8)];
        const items = mk(v);
        let lo = 0;
        let hi = v.length - 1;
        const s: Step[] = [step(`A sorted list that was rotated. Find ${target}.`, arr(paint(items), { ptrs: P(lo, null, hi) }), { target })];
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (v[mid] === target) {
            s.push(step(`The middle is ${target}. Found.`, arr(live(items, lo, hi, { [mid]: 'found' }), { ptrs: P(lo, mid, hi) }), { target }));
            return s;
          }
          const leftSorted = v[lo] <= v[mid];
          const ordered = leftSorted ? range(lo, mid) : range(mid, hi);
          const extra: Record<number, 'active' | 'compare'> = Object.fromEntries(ordered.map((i) => [i, 'active']));
          extra[mid] = 'compare';
          let goLeft: boolean;
          let why: string;
          if (leftSorted) {
            goLeft = v[lo] <= target && target < v[mid];
            why = `The left half ${v[lo]}…${v[mid]} is in order. ${target} ${goLeft ? 'fits inside it, so go left' : 'is not inside it, so go right'}.`;
          } else {
            goLeft = !(v[mid] < target && target <= v[hi]);
            why = `The right half ${v[mid]}…${v[hi]} is in order. ${target} ${goLeft ? 'is not inside it, so go left' : 'fits inside it, so go right'}.`;
          }
          s.push(step(why, arr(live(items, lo, hi, extra), { ptrs: P(lo, mid, hi) }), { target }));
          if (goLeft) hi = mid - 1;
          else lo = mid + 1;
        }
        return s;
      },
    },
    {
      id: 'search-the-answer',
      title: 'Binary search on the answer',
      summary: 'Find an integer square root by guessing and halving the range',
      points: [
        'Binary search does not need a list. It works on any yes/no question whose answer flips once, like "is x × x ≤ n?"',
        'Small guesses answer yes and big guesses answer no. Search the range of possible answers for the last yes.',
        'This pattern solves many optimisation puzzles: the smallest capacity that works, the largest distance that fits, the fastest speed that finishes in time.',
      ],
      code: `function isqrt(n) {
  let lo = 0, hi = n, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (mid * mid <= n) { ans = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  return ans;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const n = ri(rng, 40, 140);
        const vals = range(0, 13);
        const items = mk(vals);
        let lo = 0;
        let hi = 13;
        let ans = 0;
        const yes = (x: number) => x * x <= n;
        const shade = () => paint(items, Object.fromEntries(vals.map((x) => [x, x < lo || x > hi ? 'muted' : undefined])));
        const s: Step[] = [step(`What is the integer square root of ${n}? Candidates 0 to 13; we want the largest x with x × x ≤ ${n}.`, arr(paint(items), { ptrs: P(lo, null, hi), noIndex: true }), { n })];
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const ok = yes(mid);
          if (ok) ans = mid;
          s.push(step(`${mid} × ${mid} = ${mid * mid}, which is ${ok ? `at most ${n}. ${mid} works, so try bigger` : `more than ${n}. Too big, try smaller`}.`, arr(paint(shade(), { [mid]: ok ? 'found' : 'compare' }), { ptrs: P(lo, mid, hi), noIndex: true }), { n, best: ans }));
          if (ok) lo = mid + 1;
          else hi = mid - 1;
        }
        s.push(step(`The largest x that works is ${ans}: ${ans}² = ${ans * ans} ≤ ${n} < ${(ans + 1) ** 2}.`, arr(paint(items, tm([ans, 'found']), 'muted'), { noIndex: true }), { answer: ans }));
        return s;
      },
    },
    {
      id: 'peak-element',
      title: 'Find a peak',
      summary: 'Walk uphill: a rising slope always leads to a peak',
      points: [
        'A peak is a value bigger than its neighbours. The list is not sorted, yet binary search still works.',
        'Look at mid and its right neighbour. If the right side is higher, the slope is going up, so a peak must exist to the right. Otherwise one exists at mid or to the left.',
        'Each step keeps the half that is guaranteed to contain a peak, so the search takes O(log n).',
      ],
      code: `function peak(a) {
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] < a[mid + 1]) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = randArr(rng, 9, 1, 9);
        const items = mk(v);
        let lo = 0;
        let hi = v.length - 1;
        const s: Step[] = [step('Find any value that is bigger than its neighbours.', arr(paint(items), { bars: true, ptrs: P(lo, null, hi) }))];
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          const up = v[mid] < v[mid + 1];
          s.push(step(up ? `${v[mid]} < ${v[mid + 1]}: the slope rises to the right, so a peak lies that way.` : `${v[mid]} ≥ ${v[mid + 1]}: the slope falls, so a peak is at mid or to its left.`, arr(live(items, lo, hi, { [mid]: 'compare', [mid + 1]: 'compare' }), { bars: true, ptrs: P(lo, mid, hi) })));
          if (up) lo = mid + 1;
          else hi = mid;
        }
        s.push(step(`lo and hi meet at ${lo}. ${v[lo]} is a peak.`, arr(paint(items, tm([lo, 'found'])), { bars: true })));
        return s;
      },
    },
  ],
};
