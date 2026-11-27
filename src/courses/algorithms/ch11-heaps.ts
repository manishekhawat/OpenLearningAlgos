import { arr, heapTree, randArr, range, ri, shuffle, step, Tape } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';
import type { Tone } from '../../theme';

type Map_ = Record<number, Tone | undefined>;
const both = (t: Tape, map: Map_ = {}, note: string, vars?: Record<string, string | number>) =>
  step(note, [heapTree(t.snap(map), { title: 'As a tree' }), arr(t.snap(map), { title: 'As an array' })], vars);

/** Sift up within a tape, recording steps. Min-heap. */
function siftUp(t: Tape, i: number, s: Step[]) {
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (t.v(p) <= t.v(i)) {
      s.push(both(t, { [i]: 'found', [p]: 'compare' }, `${t.v(i)} is not smaller than its parent ${t.v(p)}. It stops here.`));
      return;
    }
    s.push(both(t, { [i]: 'swap', [p]: 'swap' }, `${t.v(i)} is smaller than its parent ${t.v(p)}. Swap them.`));
    t.swap(i, p);
    i = p;
  }
  s.push(both(t, { 0: 'found' }, `${t.v(0)} reached the top. It is the new minimum.`));
}

function siftDown(t: Tape, i: number, size: number, s: Step[], mapBase: Map_ = {}) {
  for (;;) {
    const l = 2 * i + 1;
    const r = l + 1;
    let m = i;
    if (l < size && t.v(l) < t.v(m)) m = l;
    if (r < size && t.v(r) < t.v(m)) m = r;
    if (m === i) {
      s.push(both(t, { ...mapBase, [i]: 'found' }, l < size ? `${t.v(i)} is no bigger than its children. It stays.` : `${t.v(i)} has no children. It stays.`));
      return;
    }
    s.push(both(t, { ...mapBase, [i]: 'swap', [m]: 'swap' }, `${t.v(i)} is bigger than its smaller child ${t.v(m)}. Swap them.`));
    t.swap(i, m);
    i = m;
  }
}

export const heaps: Chapter = {
  id: 'heaps',
  title: 'Heaps and priority queues',
  blurb: 'A tree packed into an array that always knows its smallest item, ready in constant time.',
  lessons: [
    {
      id: 'heap-shape',
      title: 'A tree inside an array',
      summary: 'Parents are never bigger than their children, and the layout needs no pointers',
      points: [
        'A min-heap is a binary tree with two rules. Shape: every level is full except possibly the last, which fills left to right. Order: every parent is less than or equal to its children.',
        'Because the shape is so regular, the tree fits in an array with no pointers. The children of position i live at 2i + 1 and 2i + 2, and its parent at (i − 1) / 2, rounded down.',
        'The smallest value is always at the top, position 0. That is what makes heaps the standard way to build a priority queue.',
      ],
      code: `const parent = (i) => (i - 1) >> 1;
const left   = (i) => 2 * i + 1;
const right  = (i) => 2 * i + 2;
const peekMin = (heap) => heap[0];`,
      time: 'O(1) to read the minimum',
      space: 'O(n)',
      steps: () => {
        const t = new Tape([3, 5, 8, 9, 6, 12, 10]);
        return [
          both(t, {}, 'A min-heap, shown twice: as a tree and as the array that actually stores it.'),
          both(t, { 0: 'found' }, 'The root, position 0, holds the smallest value. Reading it is O(1).'),
          both(t, { 1: 'active', 3: 'compare', 4: 'compare' }, 'Position 1 has its children at 2·1 + 1 = 3 and 2·1 + 2 = 4.'),
          both(t, { 2: 'active', 5: 'compare', 6: 'compare' }, 'Position 2 has its children at 5 and 6. No pointers needed, just arithmetic.'),
          both(t, { 4: 'active', 1: 'visited' }, 'Going up works too: the parent of 4 is (4 − 1) / 2 = 1.'),
          both(t, { 1: 'compare', 2: 'compare' }, 'Note that siblings are not sorted, and 9 sits below 5 while 8 is higher up. A heap only promises that each parent beats its own children.'),
        ];
      },
    },
    {
      id: 'heap-insert',
      title: 'Insert and sift up',
      summary: 'Add at the end, then swap upward while the parent is bigger',
      points: [
        'To keep the shape rule, a new value goes into the next free spot: the end of the array, which is the next gap on the bottom level.',
        'That may break the order rule. Fix it by sifting up: while the value is smaller than its parent, swap the two.',
        'The path to the root is only log n levels long, so insertion is O(log n).',
      ],
      code: `function push(heap, x) {
  heap.push(x);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p] <= heap[i]) break;
    [heap[p], heap[i]] = [heap[i], heap[p]];
    i = p;
  }
}`,
      time: 'O(log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape([4, 7, 9, 12, 10, 15]);
        const x = ri(rng, 1, 8);
        const s: Step[] = [both(t, {}, `Insert ${x} into this min-heap.`)];
        t.items.push({ id: 'new', v: x });
        s.push(both(t, { [t.length - 1]: 'active' }, `${x} goes in the next free slot, at the end of the array.`));
        siftUp(t, t.length - 1, s);
        return s;
      },
    },
    {
      id: 'heap-extract',
      title: 'Remove the minimum',
      summary: 'Take the top, move the last item up, then sift it down',
      points: [
        'The minimum is at the root. Remove it, and fill the hole with the last item in the array so the shape stays complete.',
        'That item is probably too big for the top. Sift it down: swap it with its smaller child while that child is smaller than it.',
        'Swapping with the smaller child is what keeps the order rule. Like insertion, it is one path through the tree: O(log n).',
      ],
      code: `function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length) {
    heap[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < heap.length && heap[l] < heap[m]) m = l;
      if (r < heap.length && heap[r] < heap[m]) m = r;
      if (m === i) break;
      [heap[i], heap[m]] = [heap[m], heap[i]];
      i = m;
    }
  }
  return top;
}`,
      time: 'O(log n)',
      space: 'O(1)',
      steps: () => {
        const t = new Tape([2, 5, 3, 9, 6, 8, 7]);
        const s: Step[] = [both(t, { 0: 'found' }, 'Remove the minimum, 2, from the top.')];
        const lastI = t.length - 1;
        s.push(both(t, { 0: 'swap', [lastI]: 'swap' }, `Move the last item, ${t.v(lastI)}, into the root’s place.`));
        t.swap(0, lastI);
        t.items.pop();
        s.push(both(t, { 0: 'active' }, `2 is out. ${t.v(0)} is at the top now and probably too big.`, { removed: 2 }));
        siftDown(t, 0, t.length, s);
        s.push(both(t, { 0: 'found' }, `The heap is valid again, with ${t.v(0)} as the new minimum.`));
        return s;
      },
    },
    {
      id: 'heapify',
      title: 'Build a heap in linear time',
      summary: 'Sift down every parent, from the last one back to the root',
      points: [
        'Inserting n values one at a time costs O(n log n). There is a faster way to turn an existing array into a heap.',
        'Leaves are already valid one-item heaps. Starting from the last parent and moving back to the root, sift each one down.',
        'Most nodes are near the bottom and can only sift a level or two, so the total work adds up to O(n). It is the first phase of heap sort.',
      ],
      code: `function heapify(a) {
  for (let i = (a.length >> 1) - 1; i >= 0; i--)
    siftDown(a, i, a.length);
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape(shuffle(rng, randArr(rng, 7, 1, 30)));
        const n = t.length;
        const first = (n >> 1) - 1;
        const leaves = range(first + 1, n - 1);
        const s: Step[] = [both(t, {}, 'An unordered array. Turn it into a min-heap in place.')];
        s.push(both(t, Object.fromEntries(leaves.map((i) => [i, 'done' as Tone])), `Positions ${first + 1} to ${n - 1} are leaves. A single item is already a heap.`));
        const settled = new Set(leaves);
        for (let i = first; i >= 0; i--) {
          const base = Object.fromEntries([...settled].map((k) => [k, 'done' as Tone]));
          s.push(both(t, { ...base, [i]: 'active' }, `Sift down position ${i}, value ${t.v(i)}.`));
          siftDown(t, i, n, s, base);
          settled.add(i);
        }
        s.push(both(t, Object.fromEntries(range(0, n - 1).map((k) => [k, 'done' as Tone])), 'Every parent is now no bigger than its children. The array is a heap.'));
        return s;
      },
    },
    {
      id: 'top-k',
      title: 'Top k with a small heap',
      summary: 'Keep a min-heap of the k best so far; its top is the one to beat',
      points: [
        'To find the k largest values in a long stream, you do not need to sort everything.',
        'Keep a min-heap of size k. Its top is the smallest of your current top k, the weakest member. A new value only gets in if it beats that top, replacing it.',
        'Each step costs O(log k), so the whole stream costs O(n log k), and memory stays at k items no matter how long the stream is.',
      ],
      code: `function topK(stream, k) {
  const heap = new MinHeap();
  for (const x of stream) {
    if (heap.size < k) heap.push(x);
    else if (x > heap.peek()) { heap.pop(); heap.push(x); }
  }
  return heap.toArray();
}`,
      time: 'O(n log k)',
      space: 'O(k)',
      random: true,
      steps: (rng) => {
        const stream = randArr(rng, 9, 1, 50);
        const k = 3;
        const t = new Tape([]);
        const streamRow = (i: number) => arr(stream.map((v, j) => ({ id: 'x' + j, v, tone: j < i ? ('muted' as Tone) : j === i ? ('active' as Tone) : ('idle' as Tone) })), { title: 'Stream', noIndex: true });
        const view = (i: number, map: Map_, note: string) => step(note, [streamRow(i), heapTree(t.snap(map), { title: `Min-heap of the best ${k}` })], { k });
        const s: Step[] = [view(-1, {}, `Keep the ${k} largest values from the stream.`)];
        const push = (x: Item) => {
          t.items.push(x);
          let i = t.length - 1;
          while (i > 0 && t.v((i - 1) >> 1) > t.v(i)) {
            t.swap(i, (i - 1) >> 1);
            i = (i - 1) >> 1;
          }
        };
        const popTop = () => {
          t.swap(0, t.length - 1);
          t.items.pop();
          let i = 0;
          for (;;) {
            const l = 2 * i + 1;
            const r = l + 1;
            let m = i;
            if (l < t.length && t.v(l) < t.v(m)) m = l;
            if (r < t.length && t.v(r) < t.v(m)) m = r;
            if (m === i) break;
            t.swap(i, m);
            i = m;
          }
        };
        stream.forEach((x, i) => {
          const item = { id: 'h' + i, v: x };
          if (t.length < k) {
            push(item);
            s.push(view(i, { [t.vals.indexOf(x)]: 'found' }, `The heap has room. Add ${x}.`));
          } else if (x > t.v(0)) {
            const out = t.v(0);
            s.push(view(i, { 0: 'swap' }, `${x} beats the weakest of the top ${k}, ${out}. Replace it.`));
            popTop();
            push(item);
            s.push(view(i, { [t.vals.indexOf(x)]: 'found' }, `${out} is out, ${x} is in. The new weakest is ${t.v(0)}.`));
          } else {
            s.push(view(i, { 0: 'compare' }, `${x} does not beat ${t.v(0)}. Ignore it.`));
          }
        });
        s.push(view(stream.length, Object.fromEntries(range(0, k - 1).map((j) => [j, 'done' as Tone])), `The top ${k}: ${[...t.vals].sort((a, b) => (b as number) - (a as number)).join(', ')}.`));
        return s;
      },
    },
  ],
};
