import { arr, mk, paint, pick, randArr, range, ri, shuffle, sortedUnique, step, Tape, tm } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';

const outside = (n: number, l: number, r: number) => range(0, n - 1).filter((i) => i < l || i > r);

export const twoPointers: Chapter = {
  id: 'two-pointers',
  title: 'Two pointers',
  blurb: 'Two markers walking through the same data, so one pass does the work of a nested loop.',
  lessons: [
    {
      id: 'pair-sum',
      title: 'Pair with a target sum',
      summary: 'In a sorted list, squeeze in from both ends to find two numbers that add up',
      points: [
        'Put one pointer on the smallest value and one on the largest. Their sum tells you which pointer to move.',
        'Too small: the left value is too small to pair with anything, because the right one is already the biggest possible partner. Move left inward. Too big: by the same logic, move right inward.',
        'Every move rules out one value for good, so the search ends within n steps instead of checking all n²/2 pairs.',
      ],
      code: `function pairSum(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l < r) {
    const sum = nums[l] + nums[r];
    if (sum === target) return [l, r];
    if (sum < target) l++;
    else r--;
  }
  return null;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const v = sortedUnique(rng, 8, 30);
        const a = ri(rng, 0, 5);
        const b = ri(rng, a + 1, 7);
        const target = v[a] + v[b];
        const items = mk(v);
        const s: Step[] = [step(`Sorted numbers, target ${target}. Left starts at the smallest, right at the largest.`, arr(paint(items), { ptrs: [{ at: 0, label: 'L' }, { at: 7, label: 'R', color: 'b' }] }), { target })];
        let l = 0;
        let r = v.length - 1;
        while (l < r) {
          const sum = v[l] + v[r];
          const base = { ...tm([outside(v.length, l, r), 'muted']) };
          const ptrs = [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' as const }];
          if (sum === target) {
            s.push(step(`${v[l]} + ${v[r]} = ${target}. Found the pair.`, arr(paint(items, { ...base, [l]: 'found', [r]: 'found' }), { ptrs }), { target, sum }));
            break;
          }
          if (sum < target) {
            s.push(step(`${v[l]} + ${v[r]} = ${sum}, too small. ${v[l]} can't reach the target even with the largest partner. Move L right.`, arr(paint(items, { ...base, [l]: 'compare', [r]: 'compare' }), { ptrs }), { target, sum }));
            l++;
          } else {
            s.push(step(`${v[l]} + ${v[r]} = ${sum}, too big. ${v[r]} is too large even with the smallest partner. Move R left.`, arr(paint(items, { ...base, [l]: 'compare', [r]: 'compare' }), { ptrs }), { target, sum }));
            r--;
          }
        }
        return s;
      },
    },
    {
      id: 'reverse-in-place',
      title: 'Reverse in place',
      summary: 'Swap the ends and walk inwards until the pointers meet',
      points: [
        'Reversing means the first item trades places with the last, the second with the second to last, and so on.',
        'Two pointers start at the ends. Swap what they point at, then step both inward. When they meet or cross, every pair has been swapped.',
        'No second list is needed, so the extra space is constant.',
      ],
      code: `function reverse(a) {
  let l = 0, r = a.length - 1;
  while (l < r) {
    [a[l], a[r]] = [a[r], a[l]];
    l++; r--;
  }
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const t = new Tape(randArr(rng, 7, 1, 9));
        const n = t.length;
        const s: Step[] = [step('Reverse the list without making a copy.', arr(t.snap(), { ptrs: [{ at: 0, label: 'L' }, { at: n - 1, label: 'R', color: 'b' }] }))];
        let l = 0;
        let r = n - 1;
        const done: number[] = [];
        while (l < r) {
          s.push(step(`Swap ${t.v(l)} and ${t.v(r)}.`, arr(t.snap({ ...tm([done, 'done']), [l]: 'swap', [r]: 'swap' }), { ptrs: [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] })));
          t.swap(l, r);
          done.push(l, r);
          s.push(step('Both are now in their final places. Step inward.', arr(t.snap(tm([done, 'done'])), { ptrs: [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] })));
          l++;
          r--;
        }
        s.push(step(l === r ? 'The pointers meet in the middle. The middle item stays put, and the list is reversed.' : 'The pointers crossed. The list is reversed.', arr(t.snap({}, 'done'))));
        return s;
      },
    },
    {
      id: 'palindrome',
      title: 'Palindrome check',
      summary: 'Compare characters from both ends; one mismatch settles it',
      points: [
        'A palindrome reads the same forwards and backwards, like "racecar" or "level".',
        'Compare the first and last character, then the second and second to last, moving inward. If any pair differs, the answer is no.',
        'If the pointers meet without a mismatch, every mirrored pair agreed, so the word is a palindrome.',
      ],
      code: `function isPalindrome(s) {
  let l = 0, r = s.length - 1;
  while (l < r) {
    if (s[l] !== s[r]) return false;
    l++; r--;
  }
  return true;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const word = pick(rng, ['racecar', 'rotator', 'reviver', 'radar', 'refer', 'kayak', 'stats', 'rocket', 'robot', 'lever', 'repaper', 'redder', 'rowing']);
        const ch = word.split('');
        const items = mk(ch);
        const n = ch.length;
        const s: Step[] = [step(`Is "${word}" a palindrome? Check it from both ends.`, arr(paint(items), { ptrs: [{ at: 0, label: 'L' }, { at: n - 1, label: 'R', color: 'b' }] }))];
        let l = 0;
        let r = n - 1;
        const ok: number[] = [];
        while (l < r) {
          const same = ch[l] === ch[r];
          const ptrs = [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' as const }];
          if (!same) {
            s.push(step(`"${ch[l]}" and "${ch[r]}" differ, so "${word}" is not a palindrome.`, arr(paint(items, { ...tm([ok, 'done']), [l]: 'swap', [r]: 'swap' }), { ptrs })));
            return s;
          }
          s.push(step(`"${ch[l]}" matches "${ch[r]}". Move both inward.`, arr(paint(items, { ...tm([ok, 'done']), [l]: 'compare', [r]: 'compare' }), { ptrs })));
          ok.push(l, r);
          l++;
          r--;
        }
        s.push(step(`Every mirrored pair matched. "${word}" is a palindrome.`, arr(paint(items, {}, 'found'))));
        return s;
      },
    },
    {
      id: 'merge-sorted',
      title: 'Merge two sorted lists',
      summary: 'Take the smaller front item each time and the result comes out sorted',
      points: [
        'Each list is already sorted, so the smallest remaining item overall is always at the front of one of them.',
        'Keep a pointer into each list. Compare the two front items, move the smaller one to the output, and advance that pointer.',
        'When one list runs out, the rest of the other is already in order and is copied over as is. Merge sort is built on exactly this step.',
      ],
      code: `function merge(a, b) {
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length)
    out.push(a[i] <= b[j] ? a[i++] : b[j++]);
  return out.concat(a.slice(i), b.slice(j));
}`,
      time: 'O(n + m)',
      space: 'O(n + m)',
      random: true,
      steps: (rng) => {
        const A = sortedUnique(rng, 4, 20);
        const B = sortedUnique(rng, 4, 20);
        const ia = mk(A, 'a');
        const ib = mk(B, 'b');
        const total = A.length + B.length;
        const out: typeof ia = [];
        const panels = (ta: Record<number, 'compare' | 'found' | 'muted' | undefined>, tb: typeof ta, i: number, j: number) => [
          arr(paint(ia, { ...tm([range(0, i - 1), 'muted']), ...ta }), { title: 'List A', ptrs: i < A.length ? [{ at: i, label: 'i' }] : [], noIndex: true, slots: total }),
          arr(paint(ib, { ...tm([range(0, j - 1), 'muted']), ...tb }), { title: 'List B', ptrs: j < B.length ? [{ at: j, label: 'j', color: 'b' }] : [], noIndex: true, slots: total }),
          arr(paint(out.map((o, k) => ({ ...o, id: 'o' + k })), tm([out.length - 1, 'active']), 'done'), { title: 'Merged', noIndex: true, slots: total }),
        ];
        const s: Step[] = [step('Two sorted lists. Merge them into one sorted list.', panels({}, {}, 0, 0))];
        let i = 0;
        let j = 0;
        while (i < A.length && j < B.length) {
          const takeA = A[i] <= B[j];
          s.push(step(`Compare ${A[i]} and ${B[j]}. The smaller is ${takeA ? A[i] : B[j]}.`, panels({ [i]: takeA ? 'found' : 'compare' }, { [j]: takeA ? 'compare' : 'found' }, i, j)));
          if (takeA) out.push(ia[i++]);
          else out.push(ib[j++]);
          s.push(step(`Move ${out[out.length - 1].v} to the output and advance ${takeA ? 'i' : 'j'}.`, panels({}, {}, i, j)));
        }
        while (i < A.length) out.push(ia[i++]);
        while (j < B.length) out.push(ib[j++]);
        s.push(step('One list ran out. Everything left in the other is already sorted, so copy it straight across.', panels({}, {}, i, j)));
        return s;
      },
    },
    {
      id: 'move-zeros',
      title: 'Move zeros to the end',
      summary: 'A slow writer and a fast reader keep order while pushing zeros back',
      points: [
        'The fast pointer reads every item. The slow pointer marks where the next non-zero item should go.',
        'Whenever fast finds a non-zero, swap it into the slow position and advance slow. Zeros are simply skipped, so they drift towards the end.',
        'The non-zero values keep their original order, and everything happens in place in a single pass.',
      ],
      code: `function moveZeros(a) {
  let slow = 0;
  for (let fast = 0; fast < a.length; fast++) {
    if (a[fast] !== 0) {
      [a[slow], a[fast]] = [a[fast], a[slow]];
      slow++;
    }
  }
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = shuffle(rng, [0, 0, 0, ...randArr(rng, 5, 1, 9)]);
        const t = new Tape(vals);
        const n = t.length;
        const s: Step[] = [step('Push every zero to the end while keeping the other numbers in order.', arr(t.snap(), { ptrs: [{ at: 0, label: 'slow' }, { at: 0, label: 'fast', color: 'b' }] }))];
        let slow = 0;
        for (let fast = 0; fast < n; fast++) {
          const ptrs = [{ at: slow, label: 'slow' }, { at: fast, label: 'fast', color: 'b' as const }];
          if (t.v(fast) !== 0) {
            const same = slow === fast;
            s.push(step(same ? `${t.v(fast)} is not zero and is already in place.` : `${t.v(fast)} is not zero. Swap it into the slow position.`, arr(t.snap({ ...tm([range(0, slow - 1), 'done']), [slow]: 'swap', [fast]: 'swap' }), { ptrs })));
            t.swap(slow, fast);
            slow++;
          } else {
            s.push(step('A zero. Skip it; slow stays where it is.', arr(t.snap({ ...tm([range(0, slow - 1), 'done']), [fast]: 'muted' }), { ptrs })));
          }
        }
        s.push(step('Done. Non-zero values in their original order, zeros at the back.', arr(t.snap(tm([range(0, slow - 1), 'done']), 'muted'))));
        return s;
      },
    },
    {
      id: 'container-water',
      title: 'Container with most water',
      summary: 'Move the shorter wall inward, because it is the one limiting the area',
      points: [
        'Each bar is a wall. Two walls hold water up to the shorter one, so the area is width × the shorter height.',
        'Start with the widest pair. Moving the taller wall inward can only shrink the width without raising the limit, so always move the shorter wall.',
        'That single rule lets us skip almost every pair and still be sure we saw the best one.',
      ],
      code: `function maxArea(h) {
  let l = 0, r = h.length - 1, best = 0;
  while (l < r) {
    best = Math.max(best, (r - l) * Math.min(h[l], h[r]));
    if (h[l] < h[r]) l++;
    else r--;
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const h = randArr(rng, 8, 1, 9);
        const items = mk(h);
        const n = h.length;
        let l = 0;
        let r = n - 1;
        let best = 0;
        let bl = 0;
        let br = n - 1;
        const s: Step[] = [step('Pick two walls that hold the most water between them.', arr(paint(items), { bars: true, ptrs: [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] }))];
        while (l < r) {
          const area = (r - l) * Math.min(h[l], h[r]);
          const better = area > best;
          if (better) {
            best = area;
            bl = l;
            br = r;
          }
          const shorterLeft = h[l] < h[r];
          s.push(
            step(
              `Width ${r - l} × height ${Math.min(h[l], h[r])} = ${area}.${better ? ' New best.' : ''} The ${shorterLeft ? 'left' : 'right'} wall is shorter, so move it.`,
              arr(paint(items, { ...tm([outside(n, l, r), 'muted']), [l]: shorterLeft ? 'compare' : 'active', [r]: shorterLeft ? 'active' : 'compare' }), { bars: true, window: [l, r], ptrs: [{ at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] }),
              { area, best },
            ),
          );
          if (shorterLeft) l++;
          else r--;
        }
        s.push(step(`The best container uses walls ${bl} and ${br} and holds ${best}.`, arr(paint(items, tm([[bl, br], 'found'])), { bars: true, window: [bl, br] }), { best }));
        return s;
      },
    },
    {
      id: 'three-sum',
      title: 'Three numbers that sum to zero',
      summary: 'Fix one number, then run the pair-sum squeeze on the rest',
      points: [
        'Sort the list first. Then fix each number in turn and look for two more numbers to its right that cancel it out.',
        'That inner search is the pair-sum squeeze from the first lesson, with a target of minus the fixed number.',
        'Sorting costs O(n log n) and each fixed number costs O(n), giving O(n²) overall, far better than checking every triple.',
      ],
      code: `function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let l = i + 1, r = nums.length - 1;
    while (l < r) {
      const s = nums[i] + nums[l] + nums[r];
      if (s === 0) { out.push([nums[i], nums[l], nums[r]]); l++; r--; }
      else if (s < 0) l++;
      else r--;
    }
  }
  return out;
}`,
      time: 'O(n²)',
      space: 'O(1) besides the output',
      steps: () => {
        const v = [-4, -1, -1, 0, 1, 2, 3];
        const items = mk(v);
        const n = v.length;
        const s: Step[] = [step('Find all triples that add up to 0. The list is already sorted.', arr(paint(items)))];
        const found: string[] = [];
        for (let i = 0; i < n - 2; i++) {
          if (i > 0 && v[i] === v[i - 1]) {
            s.push(step(`${v[i]} is the same as the previous fixed number. Skip it to avoid repeating triples.`, arr(paint(items, tm([i, 'muted'])), { ptrs: [{ at: i, label: 'i', color: 'c' }] }), { found: found.length }));
            continue;
          }
          let l = i + 1;
          let r = n - 1;
          s.push(step(`Fix ${v[i]}. Now look for a pair to its right that sums to ${-v[i]}.`, arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: 'active' }), { ptrs: [{ at: i, label: 'i', color: 'c' }, { at: l, label: 'L' }, { at: r, label: 'R', color: 'b' }] }), { need: -v[i] }));
          while (l < r) {
            const sum = v[i] + v[l] + v[r];
            const ptrs = [{ at: i, label: 'i', color: 'c' as const }, { at: l, label: 'L' }, { at: r, label: 'R', color: 'b' as const }];
            const base = { ...tm([range(0, i - 1), 'muted']), [i]: 'active' as const };
            if (sum === 0) {
              found.push(`${v[i]},${v[l]},${v[r]}`);
              s.push(step(`${v[i]} + ${v[l]} + ${v[r]} = 0. Record [${v[i]}, ${v[l]}, ${v[r]}] and move both pointers.`, arr(paint(items, { ...base, [l]: 'found', [r]: 'found', [i]: 'found' }), { ptrs }), { found: found.length }));
              l++;
              r--;
              while (l < r && v[l] === v[l - 1]) l++;
            } else if (sum < 0) {
              s.push(step(`Sum is ${sum}, too small. Move L right.`, arr(paint(items, { ...base, [l]: 'compare', [r]: 'compare' }), { ptrs }), { found: found.length }));
              l++;
            } else {
              s.push(step(`Sum is ${sum}, too big. Move R left.`, arr(paint(items, { ...base, [l]: 'compare', [r]: 'compare' }), { ptrs }), { found: found.length }));
              r--;
            }
          }
        }
        s.push(step(`Done. Triples found: ${found.map((f) => `[${f.replace(/,/g, ', ')}]`).join(' and ')}.`, arr(paint(items, {}, 'done')), { found: found.length }));
        return s;
      },
    },
  ],
};
