import { arr, buckets, mk, paint, pick, randArr, range, ri, shuffle, step, tm } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';

export const slidingWindow: Chapter = {
  id: 'sliding-window',
  title: 'Sliding window',
  blurb: 'A frame over a stretch of the data that grows, shrinks and slides, reusing work as it goes.',
  lessons: [
    {
      id: 'fixed-window',
      title: 'Fixed-size window',
      summary: 'Slide a frame of k items and update its sum with one add and one subtract',
      points: [
        'To find the best run of k neighbours, you could add up every run from scratch. That repeats almost all the work each time.',
        'When the window slides one step, only two things change: one item enters on the right and one leaves on the left.',
        'So add the newcomer and subtract the leaver. Every item is touched twice at most, which makes it O(n) whatever k is.',
      ],
      code: `function maxSum(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  let best = sum;
  for (let i = k; i < nums.length; i++) {
    sum += nums[i] - nums[i - k];
    best = Math.max(best, sum);
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = randArr(rng, 9, 1, 9);
        const k = 3;
        const items = mk(v);
        let sum = v[0] + v[1] + v[2];
        let best = sum;
        let bs = 0;
        const s: Step[] = [step(`Find the largest sum of ${k} neighbours. Start with the first window: ${v.slice(0, k).join(' + ')} = ${sum}.`, arr(paint(items, tm([range(0, k - 1), 'active'])), { window: [0, k - 1] }), { sum, best })];
        for (let i = k; i < v.length; i++) {
          const out = i - k;
          sum += v[i] - v[out];
          const better = sum > best;
          if (better) {
            best = sum;
            bs = i - k + 1;
          }
          s.push(step(`Slide: add ${v[i]}, drop ${v[out]}. Sum is ${sum}.${better ? ' New best.' : ''}`, arr(paint(items, { ...tm([range(i - k + 1, i), 'active']), [i]: 'compare', [out]: 'muted' }), { window: [i - k + 1, i] }), { sum, best }));
        }
        s.push(step(`The best window sums to ${best}. Each step cost one add and one subtract.`, arr(paint(items, tm([range(bs, bs + k - 1), 'found'])), { window: [bs, bs + k - 1] }), { best }));
        return s;
      },
    },
    {
      id: 'longest-unique',
      title: 'Longest run without repeats',
      summary: 'Grow on the right, shrink from the left whenever a letter repeats',
      points: [
        'The window holds a stretch of letters with no repeats, and a set remembers which letters are inside.',
        'Try to grow on the right. If the new letter is already in the set, shrink from the left until the old copy has left the window.',
        'The window never moves backwards, so both ends travel at most n steps in total.',
      ],
      code: `function longestUnique(s) {
  const seen = new Set();
  let l = 0, best = 0;
  for (let r = 0; r < s.length; r++) {
    while (seen.has(s[r])) seen.delete(s[l++]);
    seen.add(s[r]);
    best = Math.max(best, r - l + 1);
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(k) for k distinct letters',
      random: true,
      steps: (rng) => {
        const word = pick(rng, ['abcabcbb', 'pwwkewab', 'dvdfacda', 'abbacdea', 'tmmzuxta']);
        const ch = word.split('');
        const items = mk(ch);
        const set: string[] = [];
        let l = 0;
        let best = 0;
        let bl = 0;
        const setPanel = (hi?: string) => arr(mk(set.map((c) => c), 'z').map((it) => ({ ...it, id: 'z' + it.v, tone: it.v === hi ? ('swap' as const) : ('visited' as const) })), { title: 'Letters in the window', noIndex: true, slots: 8 });
        const s: Step[] = [step(`Find the longest stretch of "${word}" with no repeated letter.`, [arr(paint(items)), setPanel()])];
        for (let r = 0; r < ch.length; r++) {
          while (set.includes(ch[r])) {
            s.push(step(`"${ch[r]}" is already inside. Drop "${ch[l]}" from the left.`, [arr(paint(items, { ...tm([range(l, r - 1), 'active']), [r]: 'swap', [l]: 'muted' }), { window: [l, r - 1], ptrs: [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] }), setPanel(ch[r])], { best }));
            set.splice(set.indexOf(ch[l]), 1);
            l++;
          }
          set.push(ch[r]);
          const len = r - l + 1;
          const better = len > best;
          if (better) {
            best = len;
            bl = l;
          }
          s.push(step(`Add "${ch[r]}". The window "${ch.slice(l, r + 1).join('')}" has length ${len}.${better ? ' New best.' : ''}`, [arr(paint(items, tm([range(l, r), 'active'])), { window: [l, r], ptrs: [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] }), setPanel()], { best }));
        }
        s.push(step(`The longest stretch is "${ch.slice(bl, bl + best).join('')}", length ${best}.`, [arr(paint(items, tm([range(bl, bl + best - 1), 'found'])), { window: [bl, bl + best - 1] })], { best }));
        return s;
      },
    },
    {
      id: 'min-subarray',
      title: 'Shortest run reaching a sum',
      summary: 'Expand until the sum is big enough, then shrink while it still is',
      points: [
        'We want the shortest stretch of positive numbers whose sum is at least a target.',
        'Expand the right end until the sum reaches the target. Then shrink from the left as long as it still does, recording the length each time.',
        'Because the numbers are positive, shrinking always lowers the sum and growing always raises it, which is what makes the window valid.',
      ],
      code: `function minLength(nums, target) {
  let l = 0, sum = 0, best = Infinity;
  for (let r = 0; r < nums.length; r++) {
    sum += nums[r];
    while (sum >= target) {
      best = Math.min(best, r - l + 1);
      sum -= nums[l++];
    }
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = randArr(rng, 8, 1, 8);
        const target = ri(rng, 12, 16);
        const items = mk(v);
        let l = 0;
        let sum = 0;
        let best = Infinity;
        let bl = -1;
        const s: Step[] = [step(`Find the shortest stretch whose sum is at least ${target}.`, arr(paint(items)), { target })];
        for (let r = 0; r < v.length; r++) {
          sum += v[r];
          s.push(step(sum >= target ? `Add ${v[r]}: sum ${sum} reaches ${target}.` : `Add ${v[r]}: sum ${sum} is still below ${target}. Keep growing.`, arr(paint(items, { ...tm([range(l, r), 'active']), [r]: 'compare' }), { window: [l, r] }), { target, sum, best: best === Infinity ? '–' : best }));
          while (sum >= target) {
            const len = r - l + 1;
            if (len < best) {
              best = len;
              bl = l;
            }
            sum -= v[l];
            l++;
            s.push(step(`Length ${len} works. Drop ${v[l - 1]} from the left to try something shorter; sum is now ${sum}.`, arr(paint(items, { ...tm([range(l, r), 'active']), [l - 1]: 'muted' }), { window: [l, r] }), { target, sum, best }));
          }
        }
        if (bl < 0) s.push(step(`No stretch reaches ${target}.`, arr(paint(items, {}, 'muted'))));
        else s.push(step(`The shortest stretch has length ${best}.`, arr(paint(items, tm([range(bl, bl + best - 1), 'found'])), { window: [bl, bl + best - 1] }), { best }));
        return s;
      },
    },
    {
      id: 'max-ones',
      title: 'Longest run of ones with k flips',
      summary: 'Let the window hold at most k zeros and slide past the rest',
      points: [
        'You may flip up to k zeros into ones. What is the longest run of ones you can make?',
        'Rephrase it: find the longest window containing at most k zeros. Grow on the right and count zeros. When there are too many, shrink from the left until one zero leaves.',
        'This "at most k bad items" window solves a whole family of problems.',
      ],
      code: `function longestOnes(a, k) {
  let l = 0, zeros = 0, best = 0;
  for (let r = 0; r < a.length; r++) {
    if (a[r] === 0) zeros++;
    while (zeros > k) if (a[l++] === 0) zeros--;
    best = Math.max(best, r - l + 1);
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = shuffle(rng, [1, 1, 1, 1, 1, 0, 0, 0, 1, 0]);
        const k = 2;
        const items = mk(v);
        let l = 0;
        let zeros = 0;
        let best = 0;
        let bl = 0;
        const paintW = (r: number, extra: Record<number, 'muted' | 'swap'> = {}) =>
          paint(items, { ...Object.fromEntries(range(l, r).map((i) => [i, v[i] === 0 ? 'compare' : 'active'])), ...extra });
        const s: Step[] = [step(`You may flip at most ${k} zeros. Find the longest run of ones.`, arr(paint(items)), { k })];
        for (let r = 0; r < v.length; r++) {
          if (v[r] === 0) zeros++;
          while (zeros > k) {
            s.push(step(`That makes ${zeros} zeros, one too many. Shrink from the left.`, arr(paintW(r, { [l]: 'muted' }), { window: [l, r] }), { zeros, best }));
            if (v[l] === 0) zeros--;
            l++;
          }
          const len = r - l + 1;
          const better = len > best;
          if (better) {
            best = len;
            bl = l;
          }
          s.push(step(`${v[r] === 0 ? 'A zero joins; flip it.' : 'A one joins.'} Window length ${len} with ${zeros} flipped.${better ? ' New best.' : ''}`, arr(paintW(r), { window: [l, r] }), { zeros, best }));
        }
        s.push(step(`The longest run, after flipping, has length ${best}.`, arr(paint(items, tm([range(bl, bl + best - 1), 'found'])), { window: [bl, bl + best - 1] }), { best }));
        return s;
      },
    },
    {
      id: 'window-maximum',
      title: 'Maximum of every window',
      summary: 'A deque of candidates keeps the current maximum at its front',
      points: [
        'For each window of size k we want its maximum. Rescanning every window costs O(n·k).',
        'Keep a double-ended queue of positions whose values are decreasing. A new value pushes out every smaller value from the back: they can never be a maximum again while it is around.',
        'The front is always the maximum. If it has slid out of the window, drop it from the front. Each position enters and leaves once, so the whole thing is O(n).',
      ],
      code: `function windowMax(a, k) {
  const dq = [], out = [];
  for (let i = 0; i < a.length; i++) {
    while (dq.length && a[dq.at(-1)] <= a[i]) dq.pop();
    dq.push(i);
    if (dq[0] <= i - k) dq.shift();
    if (i >= k - 1) out.push(a[dq[0]]);
  }
  return out;
}`,
      time: 'O(n)',
      space: 'O(k)',
      random: true,
      steps: (rng) => {
        const v = randArr(rng, 8, 1, 9);
        const k = 3;
        const items = mk(v);
        const dq: number[] = [];
        const out: number[] = [];
        const dqPanel = (hl?: number) =>
          arr(
            dq.map((i) => ({ id: 'q' + i, v: v[i], tone: i === hl ? ('swap' as const) : i === dq[0] ? ('found' as const) : ('visited' as const) })),
            { title: 'Deque of candidates (front on the left)', noIndex: true, slots: 6 },
          );
        const outPanel = () => buckets([{ key: 'max', items: out.map((x, i) => ({ id: 'o' + i, v: x, tone: 'done' as const })) }], { title: 'Window maximums' });
        const s: Step[] = [step(`Find the maximum of every window of ${k}.`, [arr(paint(items)), dqPanel(), outPanel()])];
        for (let i = 0; i < v.length; i++) {
          const lo = Math.max(0, i - k + 1);
          while (dq.length && v[dq[dq.length - 1]] <= v[i]) {
            const gone = dq[dq.length - 1];
            s.push(step(`${v[i]} arrives. ${v[gone]} is not bigger, so it can never be a maximum again. Pop it from the back.`, [arr(paint(items, { ...tm([range(lo, i), 'active']), [i]: 'compare' }), { window: [lo, i] }), dqPanel(gone), outPanel()]));
            dq.pop();
          }
          dq.push(i);
          if (dq[0] <= i - k) {
            s.push(step(`Position ${dq[0]} has slid out of the window. Drop it from the front.`, [arr(paint(items, tm([range(lo, i), 'active'])), { window: [lo, i] }), dqPanel(dq[0]), outPanel()]));
            dq.shift();
          }
          if (i >= k - 1) out.push(v[dq[0]]);
          s.push(
            step(
              i >= k - 1 ? `Window ${lo}–${i}: the front of the deque, ${v[dq[0]]}, is the maximum.` : `Add ${v[i]} to the deque. The first window is not full yet.`,
              [arr(paint(items, tm([range(lo, i), 'active'])), { window: [lo, i] }), dqPanel(), outPanel()],
            ),
          );
        }
        s.push(step(`Maximums: ${out.join(', ')}. Every position entered and left the deque at most once.`, [arr(paint(items)), outPanel()]));
        return s;
      },
    },
  ],
};
