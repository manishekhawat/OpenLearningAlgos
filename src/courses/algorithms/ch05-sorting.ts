import { arr, buckets, heapTree, meter, mk, paint, randArr, range, ri, step, Tape, tm } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';

export const sorting: Chapter = {
  id: 'sorting',
  title: 'Sorting',
  blurb: 'Eight ways to put things in order, from the simple quadratic sorts to the ones that power real libraries.',
  lessons: [
    {
      id: 'bubble-sort',
      title: 'Bubble sort',
      summary: 'Swap neighbours that are out of order until a full pass changes nothing',
      points: [
        'Walk along the list comparing each pair of neighbours, and swap them if they are in the wrong order.',
        'After the first pass the largest value has bubbled all the way to the end. After the second, the second largest is in place, and so on.',
        'If a whole pass makes no swaps, the list is sorted and we can stop early. It is easy to understand, but O(n²) makes it slow for big inputs.',
      ],
      code: `function bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++)
      if (a[i] > a[i + 1]) {
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
        swapped = true;
      }
    if (!swapped) break;
  }
}`,
      time: 'O(n²)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 7, 1, 9));
        const n = t.length;
        const s: Step[] = [step('Compare neighbours and swap them when they are out of order.', arr(t.snap(), { bars: true }))];
        for (let end = n - 1; end > 0; end--) {
          let swapped = false;
          const settled = range(end + 1, n - 1);
          for (let i = 0; i < end; i++) {
            const out = t.v(i) > t.v(i + 1);
            s.push(step(out ? `${t.v(i)} > ${t.v(i + 1)}: swap them.` : `${t.v(i)} ≤ ${t.v(i + 1)}: already in order.`, arr(t.snap({ ...tm([settled, 'done']), [i]: out ? 'swap' : 'compare', [i + 1]: out ? 'swap' : 'compare' }), { bars: true, ptrs: [{ at: i, label: 'i' }] })));
            if (out) {
              t.swap(i, i + 1);
              swapped = true;
            }
          }
          s.push(step(swapped ? `End of the pass. ${t.v(end)} has bubbled to its final place.` : 'A full pass with no swaps, so the list is already sorted.', arr(t.snap(tm([swapped ? range(end, n - 1) : range(0, n - 1), 'done'])), { bars: true })));
          if (!swapped) return s;
        }
        s.push(step('Sorted.', arr(t.snap({}, 'done'), { bars: true })));
        return s;
      },
    },
    {
      id: 'selection-sort',
      title: 'Selection sort',
      summary: 'Find the smallest remaining value and put it next in line',
      points: [
        'Split the list into a sorted front and an unsorted back. At the start the front is empty.',
        'Scan the unsorted part for its smallest value, then swap it to the first unsorted position. The sorted front grows by one.',
        'It always makes exactly n − 1 swaps, which is handy when writes are expensive, but it still compares O(n²) times.',
      ],
      code: `function selectionSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++)
      if (a[j] < a[min]) min = j;
    [a[i], a[min]] = [a[min], a[i]];
  }
}`,
      time: 'O(n²)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 7, 1, 9));
        const n = t.length;
        const s: Step[] = [step('Repeatedly pick the smallest remaining value and move it to the front.', arr(t.snap(), { bars: true }))];
        for (let i = 0; i < n - 1; i++) {
          let min = i;
          for (let j = i + 1; j < n; j++) {
            const smaller = t.v(j) < t.v(min);
            if (smaller) min = j;
            s.push(step(smaller ? `${t.v(j)} is the smallest so far.` : `${t.v(j)} is not smaller than ${t.v(min)}.`, arr(t.snap({ ...tm([range(0, i - 1), 'done']), [j]: 'compare', [min]: 'active' }), { bars: true, ptrs: [{ at: i, label: 'i' }, { at: j, label: 'j', color: 'b' }] })));
          }
          s.push(step(min === i ? `${t.v(i)} is already the smallest. It stays.` : `Swap the smallest, ${t.v(min)}, into position ${i}.`, arr(t.snap({ ...tm([range(0, i - 1), 'done']), [i]: 'swap', [min]: 'swap' }), { bars: true })));
          t.swap(i, min);
        }
        s.push(step('Sorted.', arr(t.snap({}, 'done'), { bars: true })));
        return s;
      },
    },
    {
      id: 'insertion-sort',
      title: 'Insertion sort',
      summary: 'Slide each new value left until it sits in the right place, like sorting cards in your hand',
      points: [
        'The front of the list is kept sorted. Take the next value and slide it left past every bigger value until it fits.',
        'On a list that is already nearly sorted, each value moves only a little, so insertion sort runs close to O(n). That is why real libraries use it for small or almost-sorted pieces.',
        'In the worst case, a reversed list, every value travels all the way to the front: O(n²).',
      ],
      code: `function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    let j = i;
    while (j > 0 && a[j - 1] > a[j]) {
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
      j--;
    }
  }
}`,
      time: 'O(n²), O(n) if nearly sorted',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 7, 1, 9));
        const n = t.length;
        const s: Step[] = [step('The first value on its own is a sorted list. Insert the others one at a time.', arr(t.snap(tm([0, 'done'])), { bars: true }))];
        for (let i = 1; i < n; i++) {
          let j = i;
          s.push(step(`Pick up ${t.v(i)}.`, arr(t.snap({ ...tm([range(0, i - 1), 'done']), [i]: 'active' }), { bars: true })));
          while (j > 0 && t.v(j - 1) > t.v(j)) {
            s.push(step(`${t.v(j - 1)} is bigger, so ${t.v(j)} slides left past it.`, arr(t.snap({ ...tm([range(0, i), 'done']), [j]: 'swap', [j - 1]: 'swap' }), { bars: true })));
            t.swap(j - 1, j);
            j--;
          }
          s.push(step(j > 0 ? `${t.v(j)} stops: ${t.v(j - 1)} is not bigger.` : `${t.v(j)} reached the front.`, arr(t.snap({ ...tm([range(0, i), 'done']), [j]: 'found' }), { bars: true })));
        }
        s.push(step('Sorted.', arr(t.snap({}, 'done'), { bars: true })));
        return s;
      },
    },
    {
      id: 'merge-sort',
      title: 'Merge sort',
      summary: 'Split in half, sort each half, then merge the two sorted halves',
      points: [
        'A list of one item is already sorted. So split the list in half again and again until every piece has one item.',
        'Then merge pieces back together in pairs, using the two-pointer merge: always take the smaller front item. Merged pieces are sorted, so the next merge works too.',
        'There are log n levels of splitting and each level does O(n) merging work, giving O(n log n) every time, even in the worst case.',
      ],
      code: `function mergeSort(a) {
  if (a.length <= 1) return a;
  const mid = a.length >> 1;
  const L = mergeSort(a.slice(0, mid));
  const R = mergeSort(a.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < L.length && j < R.length)
    out.push(L[i] <= R[j] ? L[i++] : R[j++]);
  return out.concat(L.slice(i), R.slice(j));
}`,
      time: 'O(n log n)',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 8, 1, 9));
        const s: Step[] = [step('Merge sort works bottom up: merge single items into pairs, pairs into fours, and so on.', arr(t.snap(), { bars: true }))];
        const rec = (lo: number, hi: number) => {
          if (hi - lo < 1) return;
          const mid = (lo + hi) >> 1;
          rec(lo, mid);
          rec(mid + 1, hi);
          s.push(step(`Merge ${t.vals.slice(lo, mid + 1).join(' ')} with ${t.vals.slice(mid + 1, hi + 1).join(' ')}.`, arr(t.snap({ ...tm([range(lo, mid), 'active']), ...tm([range(mid + 1, hi), 'compare']) }, 'muted'), { bars: true, window: [lo, hi] })));
          const L = t.items.slice(lo, mid + 1);
          const R = t.items.slice(mid + 1, hi + 1);
          const out: Item[] = [];
          let i = 0;
          let j = 0;
          while (i < L.length && j < R.length) out.push((L[i].v as number) <= (R[j].v as number) ? L[i++] : R[j++]);
          out.push(...L.slice(i), ...R.slice(j));
          t.items.splice(lo, out.length, ...out);
          s.push(step(`Merged: ${t.vals.slice(lo, hi + 1).join(' ')}.`, arr(t.snap(tm([range(lo, hi), 'done']), 'muted'), { bars: true, window: [lo, hi] })));
        };
        rec(0, t.length - 1);
        s.push(step('The last merge covered the whole list. Sorted.', arr(t.snap({}, 'done'), { bars: true })));
        return s;
      },
    },
    {
      id: 'quick-sort',
      title: 'Quick sort',
      summary: 'Pick a pivot, put smaller values left of it and larger ones right, then repeat on each side',
      points: [
        'Choose a pivot, here the last value. Walk through the rest, and every time a value is smaller than the pivot, swap it into the growing "smaller" zone at the front.',
        'Finally swap the pivot just after that zone. The pivot is now in its final sorted position, with everything smaller on its left and everything bigger on its right.',
        'Repeat on both sides. On average it is O(n log n) and very fast in practice. A bad pivot every time, like on an already sorted list, degrades it to O(n²), which is why real versions pick pivots randomly.',
      ],
      code: `function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  const pivot = a[hi];
  let i = lo;
  for (let j = lo; j < hi; j++)
    if (a[j] < pivot) { [a[i], a[j]] = [a[j], a[i]]; i++; }
  [a[i], a[hi]] = [a[hi], a[i]];
  quickSort(a, lo, i - 1);
  quickSort(a, i + 1, hi);
}`,
      time: 'O(n log n) average, O(n²) worst',
      space: 'O(log n) for recursion',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 7, 1, 9));
        const done = new Set<number>();
        const s: Step[] = [step('Quick sort places one pivot at a time, then sorts each side.', arr(t.snap(), { bars: true }))];
        const base = () => tm([[...done], 'done']);
        const rec = (lo: number, hi: number) => {
          if (lo > hi) return;
          if (lo === hi) {
            done.add(lo);
            return;
          }
          const pivot = t.v(hi);
          let i = lo;
          s.push(step(`Pivot is ${pivot}. Values smaller than it go into the zone left of i.`, arr(t.snap({ ...base(), [hi]: 'active' }), { bars: true, window: [lo, hi], ptrs: [{ at: i, label: 'i' }] }), { pivot }));
          for (let j = lo; j < hi; j++) {
            const less = t.v(j) < pivot;
            s.push(step(less ? `${t.v(j)} < ${pivot}: swap it into the zone and grow the zone.` : `${t.v(j)} ≥ ${pivot}: leave it.`, arr(t.snap({ ...base(), ...tm([range(lo, i - 1), 'visited']), [hi]: 'active', [j]: less ? 'swap' : 'compare', ...(less ? { [i]: 'swap' as const } : {}) }), { bars: true, window: [lo, hi], ptrs: [{ at: i, label: 'i' }, { at: j, label: 'j', color: 'b' }] }), { pivot }));
            if (less) {
              t.swap(i, j);
              i++;
            }
          }
          t.swap(i, hi);
          done.add(i);
          s.push(step(`Swap the pivot into position ${i}. It is now in its final place.`, arr(t.snap({ ...base(), ...tm([range(lo, i - 1), 'visited']), [i]: 'found' }), { bars: true, window: [lo, hi] }), { pivot }));
          rec(lo, i - 1);
          rec(i + 1, hi);
        };
        rec(0, t.length - 1);
        s.push(step('Every value has been a pivot or is alone in its range. Sorted.', arr(t.snap({}, 'done'), { bars: true })));
        return s;
      },
    },
    {
      id: 'heap-sort',
      title: 'Heap sort',
      summary: 'Build a max-heap, then keep moving its top to the end',
      points: [
        'A max-heap keeps the largest value at the top. Building one from the list takes O(n).',
        'Swap the top with the last unsorted position. That largest value is now in its final place. The new top may be too small, so sift it down to restore the heap.',
        'Repeat until the heap is empty. It is O(n log n) in every case and needs no extra memory. The tree on top shows the heap part of the list.',
      ],
      code: `function heapSort(a) {
  const down = (i, n) => {
    for (;;) {
      let big = i;
      const l = 2 * i + 1, r = l + 1;
      if (l < n && a[l] > a[big]) big = l;
      if (r < n && a[r] > a[big]) big = r;
      if (big === i) return;
      [a[i], a[big]] = [a[big], a[i]];
      i = big;
    }
  };
  for (let i = (a.length >> 1) - 1; i >= 0; i--) down(i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    down(0, end);
  }
}`,
      time: 'O(n log n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 7, 1, 20));
        const n = t.length;
        let size = n;
        const view = (map: Record<number, 'swap' | 'compare' | 'found' | 'active' | undefined>, note: string) =>
          step(note, [heapTree(t.snap(map).slice(0, size), { title: 'Heap' }), arr(t.snap({ ...tm([range(size, n - 1), 'done']), ...map }), { title: 'List' })]);
        const s: Step[] = [view({}, 'First, rearrange the list into a max-heap: every parent at least as big as its children.')];
        const down = (i: number) => {
          for (;;) {
            let big = i;
            const l = 2 * i + 1;
            const r = l + 1;
            if (l < size && t.v(l) > t.v(big)) big = l;
            if (r < size && t.v(r) > t.v(big)) big = r;
            if (big === i) return;
            s.push(view({ [i]: 'swap', [big]: 'swap' }, `${t.v(i)} is smaller than its child ${t.v(big)}. Swap them.`));
            t.swap(i, big);
            i = big;
          }
        };
        for (let i = (n >> 1) - 1; i >= 0; i--) down(i);
        s.push(view({ 0: 'active' }, `The heap is built. The largest value, ${t.v(0)}, is at the top.`));
        for (let end = n - 1; end > 0; end--) {
          s.push(view({ 0: 'swap', [end]: 'swap' }, `Move the top, ${t.v(0)}, to the end of the unsorted part.`));
          t.swap(0, end);
          size = end;
          s.push(view({}, `${t.v(end)} is in its final place. Sift the new top down to fix the heap.`));
          down(0);
        }
        size = 0;
        s.push(step('The heap is empty and the list is sorted.', [arr(t.snap({}, 'done'), { title: 'List' })]));
        return s;
      },
    },
    {
      id: 'counting-sort',
      title: 'Counting sort',
      summary: 'When values are small whole numbers, count them instead of comparing them',
      points: [
        'If every value is between 0 and k, you can sort without a single comparison. Count how many times each value appears.',
        'Then write the values back out in order: as many 0s as were counted, then 1s, and so on.',
        'That is O(n + k). It beats any comparison sort when k is small, like exam scores or ages, but needs memory for every possible value.',
      ],
      code: `function countingSort(a, k) {
  const count = new Array(k + 1).fill(0);
  for (const x of a) count[x]++;
  const out = [];
  for (let v = 0; v <= k; v++)
    for (let c = 0; c < count[v]; c++) out.push(v);
  return out;
}`,
      time: 'O(n + k)',
      space: 'O(k)',
      random: true,
      steps: (rng) => {
        const v = randArr(rng, 9, 0, 5);
        const items = mk(v);
        const count = Array(6).fill(0);
        const cmax = Math.max(4, ...range(0, 5).map((k) => v.filter((x) => x === k).length));
        const countPanel = (hl?: number) => meter(count.map((c, k) => ({ label: `${k}`, value: c, display: `× ${c}`, tone: k === hl ? ('compare' as const) : ('active' as const) })), { title: 'Counts per value', max: cmax });
        const s: Step[] = [step('Every value is between 0 and 5. Count each one.', [arr(paint(items)), countPanel()])];
        v.forEach((x, i) => {
          count[x]++;
          s.push(step(`Read ${x}. Its count goes up to ${count[x]}.`, [arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: 'active' })), countPanel(x)]));
        });
        const out: Item[] = [];
        for (let k = 0; k <= 5; k++) {
          if (!count[k]) continue;
          for (let c = 0; c < count[k]; c++) out.push({ id: 'o' + out.length, v: k, tone: 'done' });
          s.push(step(`Write ${k} out ${count[k]} time${count[k] > 1 ? 's' : ''}.`, [arr(out.map((o) => ({ ...o })), { title: 'Output', slots: v.length }), countPanel(k)]));
        }
        s.push(step('Sorted without comparing any two values.', [arr(out, { title: 'Output' })]));
        return s;
      },
    },
    {
      id: 'radix-sort',
      title: 'Radix sort',
      summary: 'Sort by the last digit, then the next, keeping order stable each time',
      points: [
        'Drop each number into one of ten buckets by its ones digit, then collect the buckets in order from 0 to 9.',
        'Do it again by the tens digit. Because each pass keeps the previous order inside a bucket, numbers with the same tens digit stay sorted by their ones digit.',
        'After one pass per digit the list is sorted. For d-digit numbers that is O(d · n), with no comparisons at all.',
      ],
      code: `function radixSort(a) {
  for (let exp = 1; exp <= 100; exp *= 10) {
    const b = Array.from({ length: 10 }, () => []);
    for (const x of a) b[Math.floor(x / exp) % 10].push(x);
    a = b.flat();
  }
  return a;
}`,
      time: 'O(d · n)',
      space: 'O(n + 10)',
      random: true,
      steps: (rng) => {
        let list: Item[] = Array.from({ length: 8 }, (_, i) => ({ id: 'r' + i, v: ri(rng, 10, 99) }));
        const s: Step[] = [step('Two-digit numbers. Sort by the ones digit first, then by the tens.', arr(list.map((x) => ({ ...x })), { noIndex: true }))];
        const digits = range(0, 9);
        for (const [exp, name] of [
          [1, 'ones'],
          [10, 'tens'],
        ] as const) {
          const b: Item[][] = digits.map(() => []);
          const show = (hl: number) =>
            buckets(
              digits.filter((d) => b[d].length || d === hl).map((d) => ({ key: String(d), items: b[d].map((x) => ({ ...x, tone: 'visited' as const })), tone: d === hl ? ('active' as const) : undefined })),
              { title: `Buckets by ${name} digit` },
            );
          for (let i = 0; i < list.length; i++) {
            const x = list[i];
            const d = Math.floor((x.v as number) / exp) % 10;
            b[d].push(x);
            s.push(step(`${x.v} has ${name} digit ${d}. Drop it into bucket ${d}.`, [arr(list.slice(i + 1).map((y) => ({ ...y })), { noIndex: true, slots: 8, title: 'Still to place' }), show(d)]));
          }
          list = b.flat();
          s.push(step(`Collect the buckets from 0 to 9. The list is now sorted by its ${name} digit${exp === 10 ? ', and therefore fully sorted' : ''}.`, arr(list.map((x) => ({ ...x, tone: exp === 10 ? ('done' as const) : ('active' as const) })), { noIndex: true })));
        }
        return s;
      },
    },
  ],
};
