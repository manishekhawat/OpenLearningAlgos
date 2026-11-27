import { arr, grid, meter, mk, paint, randArr, range, ri, step, tm } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';

const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : String(Math.round(n)));

export const foundations: Chapter = {
  id: 'foundations',
  title: 'Foundations',
  blurb: 'What an algorithm is, and how to tell a fast one from a slow one before you run it.',
  lessons: [
    {
      id: 'what-is-an-algorithm',
      title: 'What an algorithm is',
      summary: 'A precise list of steps that turns an input into an answer',
      points: [
        'An algorithm is a recipe exact enough for a machine: given the same input, it always takes the same steps and gives the same answer.',
        'Here the input is a list of numbers and the answer is the largest one. We keep a running best and compare every number against it.',
        'Notice that the algorithm never looks back. One pass, one comparison per number, and the best so far is always correct for the part we have seen.',
      ],
      code: `function largest(nums) {
  let best = nums[0];
  for (const x of nums) {
    if (x > best) best = x;
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = randArr(rng, 8, 1, 40);
        const items = mk(vals);
        const s: Step[] = [];
        let best = 0;
        s.push(step('We want the largest number. Start by assuming the first one is the largest.', arr(paint(items, tm([0, 'found'])), { ptrs: [{ at: 0, label: 'i' }] }), { best: vals[0] }));
        for (let i = 1; i < vals.length; i++) {
          const bigger = vals[i] > vals[best];
          const prev = best;
          if (bigger) best = i;
          s.push(
            step(
              bigger ? `${vals[i]} beats ${vals[prev]}, so it becomes the best so far.` : `${vals[i]} is not bigger than ${vals[best]}. Keep the current best.`,
              arr(paint(items, { ...tm([range(0, i - 1).filter((k) => k !== best), 'muted']), [i]: bigger ? 'found' : 'compare', [best]: 'found' }), {
                ptrs: [{ at: i, label: 'i' }],
              }),
              { best: vals[best] },
            ),
          );
        }
        s.push(step(`Every number has been checked once. The largest is ${vals[best]}.`, arr(paint(items, tm([best, 'found']), 'muted')), { best: vals[best] }));
        return s;
      },
    },
    {
      id: 'big-o',
      title: 'Counting steps with Big O',
      summary: 'Describe how work grows as the input grows, not how long it takes on one machine',
      points: [
        'Seconds depend on the computer. Steps do not. Big O counts how the number of steps grows as the input size n grows.',
        'We keep only the fastest-growing part and drop constants: 3n + 7 steps is O(n), because doubling n roughly doubles the work either way.',
        'Watch the bars as n doubles. O(1) never moves, O(log n) creeps up by one, O(n) doubles, and O(n²) quadruples. That difference is what decides whether a program finishes.',
      ],
      time: 'Depends on the algorithm',
      steps: () => {
        const ns = [4, 8, 16, 32, 64, 1000];
        const rows = (n: number) => [
          { label: 'O(1)', value: 1, display: '1', tone: 'done' as const },
          { label: 'O(log n)', value: Math.log2(n), display: fmt(Math.log2(n)), tone: 'visited' as const },
          { label: 'O(n)', value: n, display: fmt(n), tone: 'active' as const },
          { label: 'O(n log n)', value: n * Math.log2(n), display: fmt(n * Math.log2(n)), tone: 'compare' as const },
          { label: 'O(n²)', value: n * n, display: fmt(n * n), tone: 'swap' as const },
        ];
        const notes = [
          'With 4 items every algorithm looks quick. The differences are hiding.',
          'Double n to 8. Linear work doubles, quadratic work goes from 16 to 64.',
          'At 16 items, O(n²) is already 16 times the linear cost.',
          'At 32, log n has only grown to 5. Halving algorithms barely notice the extra data.',
          'At 64, n² is 4,096 steps while n log n is 384.',
          'At 1,000 items, n² needs a million steps. This is why picking the right algorithm matters more than a faster computer.',
        ];
        return ns.map((n, i) => step(notes[i], meter(rows(n), { title: `Steps for n = ${fmt(n)}`, max: n * n }), { n }));
      },
    },
    {
      id: 'constant-vs-linear',
      title: 'Constant vs linear time',
      summary: 'Jumping straight to a position costs one step; searching for a value can cost n',
      points: [
        'An array stores its items side by side in memory, so the computer can work out where item 5 lives with one calculation. Reading by index is O(1).',
        'Finding a value is different. Without any order to rely on, the only way is to look at items one by one until it turns up. That is O(n) in the worst case.',
        'The same data structure can be fast for one question and slow for another. Choosing a structure means choosing which questions should be cheap.',
      ],
      code: `nums[5];               // one step, O(1)

nums.indexOf(target);  // up to n steps, O(n)`,
      time: 'O(1) to read, O(n) to search',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = randArr(rng, 9, 10, 99);
        const target = vals[ri(rng, 5, 8)];
        const items = mk(vals);
        const ti = vals.indexOf(target);
        const s: Step[] = [
          step('Reading by index: ask for position 5.', arr(paint(items), { ptrs: [{ at: 5, label: '[5]' }] })),
          step(`The address is known instantly, so the answer ${vals[5]} comes back in one step.`, arr(paint(items, tm([5, 'found'])), { ptrs: [{ at: 5, label: '[5]' }] }), { steps: 1 }),
          step(`Now search for the value ${target}. We do not know where it is, so start at the front.`, arr(paint(items), { ptrs: [{ at: 0, label: 'i' }] }), { target }),
        ];
        for (let i = 0; i <= ti; i++) {
          const hit = i === ti;
          s.push(
            step(
              hit ? `Found ${target} at position ${i}, after ${i + 1} checks.` : `${vals[i]} is not ${target}. Move on.`,
              arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: hit ? 'found' : 'compare' }), { ptrs: [{ at: i, label: 'i' }] }),
              { target, steps: i + 1 },
            ),
          );
        }
        s.push(step(`One step versus ${ti + 1}. With a million items, a search could take a million steps while a read still takes one.`, arr(paint(items, tm([ti, 'found'], [5, 'active']))), { read: 1, search: ti + 1 }));
        return s;
      },
    },
    {
      id: 'quadratic-time',
      title: 'Quadratic time',
      summary: 'Comparing every item with every other item grows with the square of n',
      points: [
        'A loop inside a loop is the classic sign of O(n²). For each of the n items, the inner loop walks over the others.',
        'Checking whether a list has a duplicate this way compares every pair. With 5 items that is 10 pairs, with 1,000 items it is about half a million.',
        'The table shows each pair once. As the pointer moves, you can see the triangle of work fill in, and it grows much faster than the list itself.',
      ],
      code: `function hasDuplicate(nums) {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      if (nums[i] === nums[j]) return true;
  return false;
}`,
      time: 'O(n²)',
      space: 'O(1)',
      steps: () => {
        const vals = [7, 3, 9, 4, 3];
        const n = vals.length;
        const items = mk(vals);
        const s: Step[] = [];
        let count = 0;
        const table = (ci: number, cj: number, hit: boolean, checked: Set<string>) =>
          grid(
            vals.map((_, r) =>
              vals.map((__, c) => {
                if (c <= r) return { v: '', tone: 'muted' as const };
                const key = `${r},${c}`;
                if (r === ci && c === cj) return { v: hit ? '=' : '≠', tone: hit ? ('found' as const) : ('compare' as const) };
                return checked.has(key) ? { v: '≠', tone: 'visited' as const } : { v: '' };
              }),
            ),
            { rowHead: vals.map(String), colHead: vals.map(String), square: true, title: 'Pairs compared' },
          );
        const checked = new Set<string>();
        s.push(step('Does this list contain a duplicate? Compare every pair: each row is the first item, each column the second.', [arr(paint(items)), table(-1, -1, false, checked)]));
        outer: for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            count++;
            const hit = vals[i] === vals[j];
            s.push(
              step(
                hit ? `${vals[i]} and ${vals[j]} match. Duplicate found after ${count} comparisons.` : `${vals[i]} vs ${vals[j]}: different.`,
                [arr(paint(items, tm([i, 'active'], [j, hit ? 'found' : 'compare'])), { ptrs: [{ at: i, label: 'i' }, { at: j, label: 'j', color: 'b' }] }), table(i, j, hit, checked)],
                { comparisons: count },
              ),
            );
            checked.add(`${i},${j}`);
            if (hit) break outer;
          }
        }
        s.push(step(`For n items there are n × (n − 1) / 2 pairs. Ten items means 45, a thousand means 499,500. That is O(n²).`, [arr(paint(items)), table(-1, -1, false, checked)], { comparisons: count }));
        return s;
      },
    },
    {
      id: 'logarithmic-time',
      title: 'Logarithmic time',
      summary: 'Throwing away half the work each step needs only log n steps',
      points: [
        'If every step cuts the problem in half, then 16 items take 4 steps: 16, 8, 4, 2, 1. That count is log₂ n.',
        'Doubling the input adds just one more step. A billion items need only about 30 halvings.',
        'Binary search, balanced trees and heaps all get their speed from this idea. You will see it again and again in later chapters.',
      ],
      code: `let steps = 0;
while (n > 1) {
  n = Math.floor(n / 2);
  steps++;
}
// steps ≈ log2(original n)`,
      time: 'O(log n)',
      space: 'O(1)',
      steps: () => {
        const vals = range(1, 16);
        const items = mk(vals);
        const s: Step[] = [step('16 candidates. Each step will rule out half of what is left.', arr(paint(items), { noIndex: true }), { left: 16, steps: 0 })];
        let lo = 0;
        let hi = 15;
        let k = 0;
        const keepRight = [true, false, true, false];
        while (hi > lo) {
          const mid = Math.floor((lo + hi) / 2);
          if (keepRight[k]) lo = mid + 1;
          else hi = mid;
          k++;
          const left = hi - lo + 1;
          s.push(
            step(
              left === 1 ? `One candidate left after ${k} halvings. log₂ 16 = 4.` : `Cut in half: ${left} candidates left.`,
              arr(paint(items, tm([range(lo, hi), left === 1 ? 'found' : 'active']), 'muted'), { noIndex: true, window: [lo, hi] }),
              { left, steps: k },
            ),
          );
        }
        s.push(step('Double the input to 32 and it takes 5 steps. To a million, about 20. The work barely grows.', meter([16, 32, 1024, 1e6].map((n) => ({ label: `n = ${fmt(n)}`, value: Math.log2(n), display: `${Math.ceil(Math.log2(n))} steps`, tone: 'visited' as const })), { max: 20, title: 'Halvings needed' })));
        return s;
      },
    },
    {
      id: 'space-complexity',
      title: 'Space complexity',
      summary: 'Extra memory counts too, and in-place algorithms need almost none',
      points: [
        'Space complexity measures the extra memory an algorithm needs beyond its input.',
        'Reversing a list by building a new copy needs n new slots: O(n) space. Reversing it in place by swapping the ends needs only one temporary variable: O(1) space.',
        'Often you can trade one for the other. Using more memory can make something faster, and saving memory can cost time. Knowing both costs lets you choose.',
      ],
      code: `// O(n) extra space
const copy = [];
for (let i = nums.length - 1; i >= 0; i--) copy.push(nums[i]);

// O(1) extra space
for (let l = 0, r = nums.length - 1; l < r; l++, r--)
  [nums[l], nums[r]] = [nums[r], nums[l]];`,
      time: 'O(n) both ways',
      space: 'O(n) copy vs O(1) in place',
      steps: () => {
        const vals = [3, 8, 1, 6, 4];
        const n = vals.length;
        const src = mk(vals, 's');
        const s: Step[] = [step('Reverse this list. First way: build a brand-new list.', [arr(paint(src), { title: 'Original' }), arr([], { title: 'New copy', slots: n })], { extra: 0 })];
        for (let k = 1; k <= n; k++) {
          const copy = mk(vals.slice(n - k).reverse(), 'c');
          s.push(step(`Copy ${vals[n - k]} into the new list. It now uses ${k} extra slot${k > 1 ? 's' : ''}.`, [arr(paint(src, tm([n - k, 'active']), 'idle'), { title: 'Original' }), arr(paint(copy, tm([k - 1, 'active'])), { title: 'New copy', slots: n })], { extra: k }));
        }
        const t = mk(vals, 'p');
        s.push(step('Second way: swap the two ends and walk inwards, using the same list.', arr(paint(t), { title: 'In place', ptrs: [{ at: 0, label: 'l' }, { at: n - 1, label: 'r', color: 'b' }] }), { extra: 1 }));
        let l = 0;
        let r = n - 1;
        while (l < r) {
          [t[l], t[r]] = [t[r], t[l]];
          s.push(step(`Swap positions ${l} and ${r}. Only one temporary value is ever needed.`, arr(paint(t, tm([[l, r], 'swap'])), { title: 'In place', ptrs: [{ at: l, label: 'l' }, { at: r, label: 'r', color: 'b' }] }), { extra: 1 }));
          l++;
          r--;
        }
        s.push(step('Same result, but n extra slots versus one. That is O(n) space versus O(1).', arr(paint(t, {}, 'done'), { title: 'In place' }), { extra: 1 }));
        return s;
      },
    },
  ],
};
