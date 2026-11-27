import { arr, grid, mk, paint, pick, randArr, range, ri, step, tm } from '../../engine/build';
import type { Cell, Chapter, Step } from '../../engine/types';
import type { Tone } from '../../theme';

const row = (vals: (number | string | null)[], title: string, map: Record<number, Tone | undefined> = {}, labels?: string[]) =>
  grid([vals.map((v, i) => (v === null ? { v: '·', tone: 'muted' as Tone } : { v, tone: map[i] ?? ('done' as Tone) }))], { title, colHead: labels ?? vals.map((_, i) => String(i)) });

export const dp: Chapter = {
  id: 'dynamic-programming',
  title: 'Dynamic programming',
  blurb: 'Solve each small subproblem once, write the answer down, and build bigger answers from it.',
  lessons: [
    {
      id: 'memoization',
      title: 'Memoization',
      summary: 'Cache each answer the first time, and the exponential tree collapses to a line',
      points: [
        'Naive Fibonacci recomputes the same values over and over. The fix is a memo: a table of answers already worked out.',
        'Before computing fib(n), check the memo. If the answer is there, return it immediately. Otherwise compute it once and store it.',
        'Now each fib(k) is computed only once, so the cost drops from about 2ⁿ calls to n. That is dynamic programming in its simplest form: overlapping subproblems, solved once.',
      ],
      code: `const memo = new Map();
function fib(n) {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const r = fib(n - 1) + fib(n - 2);
  memo.set(n, r);
  return r;
}`,
      time: 'O(n)',
      space: 'O(n)',
      steps: () => {
        const N = 7;
        const memo: (number | null)[] = Array(N + 1).fill(null);
        memo[0] = 0;
        memo[1] = 1;
        const s: Step[] = [step(`Compute fib(${N}) with a memo table. fib(0) and fib(1) are known.`, row(memo, 'Memo'), { calls: 0 })];
        let calls = 0;
        const go = (n: number): number => {
          calls++;
          if (n < 2) return n;
          if (memo[n] !== null) {
            s.push(step(`fib(${n}) is already in the memo: ${memo[n]}. No work needed.`, row(memo, 'Memo', { [n]: 'found' }), { calls }));
            return memo[n]!;
          }
          const a = go(n - 1);
          const b = go(n - 2);
          memo[n] = a + b;
          s.push(step(`fib(${n}) = fib(${n - 1}) + fib(${n - 2}) = ${a} + ${b} = ${memo[n]}. Store it.`, row(memo, 'Memo', { [n]: 'active', [n - 1]: 'compare', [n - 2]: 'compare' }), { calls }));
          return memo[n]!;
        };
        const r = go(N);
        s.push(step(`fib(${N}) = ${r} after ${calls} calls. Without the memo it takes 41.`, row(memo, 'Memo', { [N]: 'found' }), { calls }));
        return s;
      },
    },
    {
      id: 'climbing-stairs',
      title: 'Climbing stairs',
      summary: 'Ways to reach a step = ways to reach the step below + ways to reach two below',
      points: [
        'You climb n stairs taking 1 or 2 steps at a time. How many different ways are there to reach the top?',
        'Your last move onto step i was either a single step from i − 1 or a double from i − 2. So ways(i) = ways(i − 1) + ways(i − 2).',
        'Fill a table from the bottom up: each entry needs only the two before it. This bottom-up style is called tabulation, and here it uses O(n) time with no recursion at all.',
      ],
      code: `function climb(n) {
  const ways = [1, 1];
  for (let i = 2; i <= n; i++)
    ways[i] = ways[i - 1] + ways[i - 2];
  return ways[n];
}`,
      time: 'O(n)',
      space: 'O(n), or O(1) keeping two values',
      random: true,
      steps: (rng) => {
        const n = ri(rng, 6, 8);
        const ways: (number | null)[] = Array(n + 1).fill(null);
        ways[0] = 1;
        ways[1] = 1;
        const s: Step[] = [step(`How many ways to climb ${n} stairs, 1 or 2 at a time? One way to stand at step 0, and one way to reach step 1.`, row(ways, 'Ways to reach step', { 0: 'active', 1: 'active' }))];
        for (let i = 2; i <= n; i++) {
          ways[i] = ways[i - 1]! + ways[i - 2]!;
          s.push(step(`Step ${i}: arrive from ${i - 1} (${ways[i - 1]} ways) or from ${i - 2} (${ways[i - 2]} ways). Total ${ways[i]}.`, row(ways, 'Ways to reach step', { [i]: 'active', [i - 1]: 'compare', [i - 2]: 'compare' })));
        }
        s.push(step(`There are ${ways[n]} ways to climb ${n} stairs.`, row(ways, 'Ways to reach step', { [n]: 'found' })));
        return s;
      },
    },
    {
      id: 'house-robber',
      title: 'House robber',
      summary: 'At each house, choose the better of skipping it or taking it plus the best from two back',
      points: [
        'Houses in a row hold some cash, and you cannot take from two neighbours. What is the most you can collect?',
        'For house i there are two options: skip it and keep best(i − 1), or take it and add best(i − 2). The answer is the bigger of the two.',
        'This "take it or leave it" choice is the heart of many DP problems. Writing the choice down as a formula is most of the work.',
      ],
      code: `function rob(cash) {
  let prev2 = 0, prev1 = 0;
  for (const c of cash) {
    const best = Math.max(prev1, prev2 + c);
    prev2 = prev1;
    prev1 = best;
  }
  return prev1;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const cash = randArr(rng, 7, 1, 9);
        const items = mk(cash);
        const best: (number | null)[] = cash.map(() => null);
        const take: boolean[] = [];
        const s: Step[] = [step('No two neighbouring houses. Find the most cash you can collect.', [arr(paint(items), { bars: true }), row(best, 'Best up to here')])];
        for (let i = 0; i < cash.length; i++) {
          const skip = i > 0 ? best[i - 1]! : 0;
          const with_ = cash[i] + (i > 1 ? best[i - 2]! : 0);
          best[i] = Math.max(skip, with_);
          take[i] = with_ > skip;
          s.push(
            step(
              `House ${i} has ${cash[i]}. Skip it: ${skip}. Take it: ${cash[i]} + ${with_ - cash[i]} = ${with_}. Best is ${best[i]}.`,
              [arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: take[i] ? 'found' : 'compare' }), { bars: true }), row(best, 'Best up to here', { [i]: 'active', ...(i > 0 ? { [i - 1]: 'compare' } : {}), ...(i > 1 ? { [i - 2]: 'compare' } : {}) })],
            ),
          );
        }
        const chosen: number[] = [];
        for (let i = cash.length - 1; i >= 0; ) {
          if (i === 0 || best[i] !== best[i - 1]) {
            chosen.push(i);
            i -= 2;
          } else i--;
        }
        s.push(step(`The best total is ${best[cash.length - 1]}, from houses ${chosen.reverse().join(', ')}.`, [arr(paint(items, tm([chosen, 'found']), 'muted'), { bars: true }), row(best, 'Best up to here', { [cash.length - 1]: 'found' })]));
        return s;
      },
    },
    {
      id: 'coin-change',
      title: 'Coin change',
      summary: 'The fewest coins for an amount, built from the fewest coins for smaller amounts',
      points: [
        'Given coin values and a target amount, find the fewest coins that add up to it. Grabbing the biggest coin first does not always work: with coins 1, 3 and 4, greedy pays 6 as 4 + 1 + 1, but 3 + 3 is better.',
        'Let best[a] be the fewest coins for amount a. For each coin c, you could pay a by paying a − c and adding one coin: best[a] = 1 + the smallest best[a − c].',
        'Fill the table from 0 upwards. Each entry tries every coin, so the cost is O(amount × number of coins).',
      ],
      code: `function minCoins(coins, amount) {
  const best = [0, ...Array(amount).fill(Infinity)];
  for (let a = 1; a <= amount; a++)
    for (const c of coins)
      if (c <= a) best[a] = Math.min(best[a], best[a - c] + 1);
  return best[amount];
}`,
      time: 'O(amount × coins)',
      space: 'O(amount)',
      steps: () => {
        const coins = [1, 3, 4];
        const amount = 6;
        const best: (number | string | null)[] = [0, ...Array(amount).fill(null)];
        const s: Step[] = [step(`Coins ${coins.join(', ')}. Fewest coins for every amount up to ${amount}. Amount 0 needs none.`, row(best, 'Fewest coins for amount', { 0: 'active' }))];
        for (let a = 1; a <= amount; a++) {
          let b = Infinity;
          let from = -1;
          for (const c of coins)
            if (c <= a && (best[a - c] as number) + 1 < b) {
              b = (best[a - c] as number) + 1;
              from = a - c;
            }
          best[a] = b;
          const tried = coins.filter((c) => c <= a).map((c) => `${c}: 1 + ${best[a - c]}`);
          s.push(step(`Amount ${a}. Try each coin, ${tried.join('; ')}. Best is ${b}.`, row(best, 'Fewest coins for amount', { [a]: 'active', ...Object.fromEntries(coins.filter((c) => c <= a).map((c) => [a - c, a - c === from ? ('found' as Tone) : ('compare' as Tone)])) })));
        }
        s.push(step(`${amount} needs ${best[amount]} coins: 3 + 3. Greedy would have used three.`, row(best, 'Fewest coins for amount', { [amount]: 'found' })));
        return s;
      },
    },
    {
      id: 'lcs',
      title: 'Longest common subsequence',
      summary: 'A grid comparing two words, where each cell builds on its neighbours',
      points: [
        'A subsequence keeps letters in order but may skip some. The longest common subsequence of "ABCBD" and "BDCB" is "BCB", length 3.',
        'Make a grid with one word down the side and the other across the top. Cell (i, j) holds the answer for the first i letters of one and the first j of the other.',
        'If the two letters match, take the diagonal cell plus one. If not, take the larger of the cell above and the cell to the left. Diff tools use this to compare files line by line.',
      ],
      code: `function lcs(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length];
}`,
      time: 'O(n × m)',
      space: 'O(n × m)',
      random: true,
      steps: (rng) => {
        const [A, B] = pick(rng, [
          ['ABCBD', 'BDCB'],
          ['DATA', 'ATAD'],
          ['LOGIC', 'GOAL'],
        ]);
        const dp: number[][] = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(0));
        const filled = new Set<string>();
        const view = (ci: number, cj: number, refs: [number, number][], match: boolean): Cell[][] =>
          dp.map((r, i) =>
            r.map((v, j) => {
              if (i === ci && j === cj) return { v, tone: match ? ('found' as Tone) : ('active' as Tone) };
              if (refs.some(([a, b]) => a === i && b === j)) return { v, tone: 'compare' as Tone };
              if (i === 0 || j === 0 || filled.has(`${i},${j}`)) return { v, tone: i === 0 || j === 0 ? ('muted' as Tone) : ('done' as Tone) };
              return { v: '' };
            }),
          );
        const heads = { rowHead: ['', ...A.split('')], colHead: ['', ...B.split('')] };
        const s: Step[] = [step(`Longest common subsequence of "${A}" and "${B}". Row 0 and column 0 are empty prefixes, so they hold 0.`, grid(view(-1, -1, [], false), heads))];
        for (let i = 1; i <= A.length; i++)
          for (let j = 1; j <= B.length; j++) {
            const match = A[i - 1] === B[j - 1];
            dp[i][j] = match ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
            filled.add(`${i},${j}`);
            s.push(step(match ? `"${A[i - 1]}" matches "${B[j - 1]}": diagonal ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}.` : `"${A[i - 1]}" ≠ "${B[j - 1]}": larger of above (${dp[i - 1][j]}) and left (${dp[i][j - 1]}) is ${dp[i][j]}.`, grid(view(i, j, match ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]], match), heads), { lcs: dp[i][j] }));
          }
        s.push(step(`The bottom-right cell holds the answer: ${dp[A.length][B.length]}.`, grid(view(A.length, B.length, [], true), heads), { lcs: dp[A.length][B.length] }));
        return s;
      },
    },
    {
      id: 'knapsack',
      title: '0/1 knapsack',
      summary: 'For each item and each capacity, decide whether including it pays off',
      points: [
        'A bag holds a limited weight. Each item has a weight and a value, and can be packed at most once. Maximise the value.',
        'Row i of the table considers only the first i items; column w is the capacity. For each cell: leave the item out (the value above) or, if it fits, put it in (its value plus the best for the leftover capacity in the row above).',
        'The bottom-right cell is the answer. Many real allocation problems, from budgets to cargo, are variations of this table.',
      ],
      code: `function knapsack(items, cap) {
  const dp = Array(cap + 1).fill(0);
  for (const { w, v } of items)
    for (let c = cap; c >= w; c--)
      dp[c] = Math.max(dp[c], dp[c - w] + v);
  return dp[cap];
}`,
      time: 'O(n × capacity)',
      space: 'O(capacity)',
      steps: () => {
        const items = [
          { name: 'w1 $1', w: 1, v: 1 },
          { name: 'w3 $4', w: 3, v: 4 },
          { name: 'w4 $5', w: 4, v: 5 },
          { name: 'w5 $7', w: 5, v: 7 },
        ];
        const cap = 7;
        const dp: number[][] = Array.from({ length: items.length + 1 }, () => Array(cap + 1).fill(0));
        const filled = new Set<string>();
        const view = (ci: number, cj: number, refs: [number, number][], took: boolean): Cell[][] =>
          dp.map((r, i) =>
            r.map((v, j) => {
              if (i === ci && j === cj) return { v, tone: took ? ('found' as Tone) : ('active' as Tone) };
              if (refs.some(([a, b]) => a === i && b === j)) return { v, tone: 'compare' as Tone };
              if (i === 0) return { v, tone: 'muted' as Tone };
              return filled.has(`${i},${j}`) ? { v, tone: 'done' as Tone } : { v: '' };
            }),
          );
        const heads = { rowHead: ['none', ...items.map((x) => x.name.split(' ')[0])], colHead: range(0, cap).map(String) };
        const s: Step[] = [step(`Items (weight, value): ${items.map((x) => `${x.w} kg for $${x.v}`).join(', ')}. Bag capacity ${cap} kg.`, grid(view(-1, -1, [], false), heads))];
        for (let i = 1; i <= items.length; i++) {
          const { w, v } = items[i - 1];
          for (let c = 0; c <= cap; c++) {
            const leave = dp[i - 1][c];
            const take = c >= w ? dp[i - 1][c - w] + v : -1;
            dp[i][c] = Math.max(leave, take);
            filled.add(`${i},${c}`);
            if (c >= w && c % 2 === 1) {
              s.push(step(`Item ${w} kg/$${v}, capacity ${c}. Leave it: ${leave}. Take it: $${v} + best for ${c - w} kg (${dp[i - 1][c - w]}) = ${take}. Keep ${dp[i][c]}.`, grid(view(i, c, [[i - 1, c], [i - 1, c - w]], take > leave), heads)));
            }
          }
          s.push(step(`Row for the ${w} kg item is complete.`, grid(view(-1, -1, [], false), heads)));
        }
        s.push(step(`The best value for a ${cap} kg bag is $${dp[items.length][cap]} (the 3 kg and 4 kg items).`, grid(view(items.length, cap, [], true), heads), { best: dp[items.length][cap] }));
        return s;
      },
    },
    {
      id: 'lis',
      title: 'Longest increasing subsequence',
      summary: 'For each value, extend the best run ending at any smaller value before it',
      points: [
        'Pick values from left to right, skipping as you like, so that each one is bigger than the last. How long can the run be?',
        'Let len[i] be the longest run that ends exactly at position i. Look at every earlier position j with a smaller value: the run ending at j can be extended by i. Take the best and add one.',
        'The answer is the largest len anywhere. This version is O(n²); a clever binary-search variant brings it down to O(n log n).',
      ],
      code: `function lis(a) {
  const len = a.map(() => 1);
  for (let i = 1; i < a.length; i++)
    for (let j = 0; j < i; j++)
      if (a[j] < a[i]) len[i] = Math.max(len[i], len[j] + 1);
  return Math.max(...len);
}`,
      time: 'O(n²)',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const a = randArr(rng, 8, 1, 20);
        const items = mk(a);
        const len: (number | null)[] = a.map(() => null);
        const prev: number[] = a.map(() => -1);
        const s: Step[] = [step('Find the longest run of increasing values, reading left to right and skipping freely.', [arr(paint(items), { bars: true }), row(len, 'Longest run ending here')])];
        for (let i = 0; i < a.length; i++) {
          len[i] = 1;
          const smaller = range(0, i - 1).filter((j) => a[j] < a[i]);
          for (const j of smaller)
            if (len[j]! + 1 > len[i]!) {
              len[i] = len[j]! + 1;
              prev[i] = j;
            }
          s.push(
            step(
              smaller.length ? `${a[i]} can follow ${smaller.map((j) => a[j]).join(', ')}. The longest of those runs is ${len[i]! - 1}, so ${a[i]} ends a run of ${len[i]}.` : `Nothing before ${a[i]} is smaller. It starts a run of 1.`,
              [arr(paint(items, { ...tm([smaller, 'compare']), ...(prev[i] >= 0 ? { [prev[i]]: 'visited' as Tone } : {}), [i]: 'active' }), { bars: true }), row(len, 'Longest run ending here', { [i]: 'active' })],
            ),
          );
        }
        let end = 0;
        len.forEach((l, i) => l! > len[end]! && (end = i));
        const chain: number[] = [];
        for (let k = end; k >= 0; k = prev[k]) chain.push(k);
        s.push(step(`The longest run has length ${len[end]}: ${chain.reverse().map((k) => a[k]).join(', ')}.`, [arr(paint(items, tm([chain, 'found']), 'muted'), { bars: true }), row(len, 'Longest run ending here', { [end]: 'found' })]));
        return s;
      },
    },
  ],
};
