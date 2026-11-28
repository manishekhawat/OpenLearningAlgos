import { arr, code, grid, pick, ri, stack, step, tree } from '../../engine/build';
import type { Cell, Chapter, Item, Step, TreeNode } from '../../engine/types';
import type { Tone } from '../../theme';

/** Grows a call tree node by node, for recursion lessons. */
class CallTree {
  nodes: TreeNode[] = [];
  private n = 0;
  add(v: string | number, parent?: string) {
    const id = 'c' + this.n++;
    this.nodes.push({ id, v, kids: [] });
    if (parent) this.get(parent).kids!.push(id);
    return id;
  }
  get(id: string) {
    return this.nodes.find((x) => x.id === id)!;
  }
  panel(tones: Record<string, Tone>, title?: string) {
    return tree(
      this.nodes.map((x) => ({ ...x, kids: [...(x.kids ?? [])], tone: tones[x.id] ?? x.tone ?? 'idle' })),
      this.nodes[0]?.id ?? null,
      { binary: false, title },
    );
  }
}

export const recursion: Chapter = {
  id: 'recursion',
  title: 'Recursion and backtracking',
  blurb: 'Functions that call themselves on smaller pieces, and searches that try a choice, explore, then undo it.',
  lessons: [
    {
      id: 'call-stack',
      title: 'Recursion and the call stack',
      summary: 'Each call waits on the stack until the smaller call it made returns',
      points: [
        'A recursive function solves a problem by calling itself on a smaller version. factorial(4) is 4 × factorial(3), and so on down to factorial(1), the base case that answers directly.',
        'Every call that has not finished yet sits on the call stack, holding its own copy of n. The stack grows on the way down.',
        'Once the base case returns, the stack unwinds: each waiting call gets its answer, finishes its multiplication and returns to the one below. Forget the base case and the stack grows until it overflows.',
      ],
      code: `function factorial(n) {
  if (n <= 1) return 1;          // base case
  return n * factorial(n - 1);   // smaller problem
}`,
      time: 'O(n)',
      space: 'O(n) stack frames',
      steps: () => {
        const lines = ['function factorial(n) {', '  if (n <= 1) return 1;', '  return n * factorial(n - 1);', '}'];
        const frames: Item[] = [];
        const s: Step[] = [step('Call factorial(4).', [code(lines, 0), stack([], { title: 'Call stack', emptyText: 'Empty' })])];
        const fr = (tone?: Tone) => frames.map((f, i) => ({ ...f, tone: i === frames.length - 1 ? tone ?? 'active' : ('visited' as const) }));
        for (let n = 4; n >= 1; n--) {
          frames.push({ id: 'f' + n, v: `fact(${n})` });
          s.push(step(n > 1 ? `factorial(${n}) is not the base case. It needs factorial(${n - 1}) first, so it waits.` : 'factorial(1) is the base case. It returns 1 straight away.', [code(lines, n > 1 ? 2 : 1), stack(fr(n > 1 ? 'active' : 'found'), { title: 'Call stack' })], { depth: frames.length }));
        }
        let val = 1;
        for (let n = 2; n <= 4; n++) {
          frames.pop();
          val *= n;
          s.push(step(`factorial(${n}) gets ${val / n} back and returns ${n} × ${val / n} = ${val}.`, [code(lines, 2), stack(fr('found'), { title: 'Call stack' })], { result: val, depth: frames.length }));
        }
        frames.pop();
        s.push(step(`The stack is empty again. factorial(4) = ${val}.`, [code(lines), stack([], { title: 'Call stack', emptyText: 'Empty' })], { result: val }));
        return s;
      },
    },
    {
      id: 'recursion-tree',
      title: 'The recursion tree',
      summary: 'Drawing every call shows where the work goes, and where it repeats',
      points: [
        'fib(n) = fib(n − 1) + fib(n − 2). Each call makes two more calls, so the calls form a tree.',
        'The tree reveals the cost. Its size roughly doubles with each extra n, so naive Fibonacci is exponential, about O(2ⁿ).',
        'It also reveals the waste: the same calls, like fib(2), appear again and again. Remembering their answers is the idea behind dynamic programming, in the Dynamic programming chapter.',
      ],
      code: `function fib(n) {
  if (n < 2) return n;
  return fib(n - 1) + fib(n - 2);
}`,
      time: 'O(2ⁿ)',
      space: 'O(n) stack depth',
      steps: () => {
        const t = new CallTree();
        const s: Step[] = [];
        const results: Record<string, number> = {};
        const go = (n: number, parent?: string): number => {
          const id = t.add(`f${n}`, parent);
          s.push(step(n < 2 ? `fib(${n}) is a base case and returns ${n}.` : `Call fib(${n}). It needs fib(${n - 1}) and fib(${n - 2}).`, t.panel({ [id]: n < 2 ? 'found' : 'active', ...Object.fromEntries(Object.keys(results).map((k) => [k, 'done'])) }), { calls: t.nodes.length }));
          const r = n < 2 ? n : go(n - 1, id) + go(n - 2, id);
          results[id] = r;
          t.get(id).tag = `=${r}`;
          return r;
        };
        go(4);
        const dupe = Object.fromEntries(t.nodes.filter((x) => x.v === 'f2').map((x) => [x.id, 'compare' as Tone]));
        s.push(step(`fib(4) = 3, but it took ${t.nodes.length} calls. fib(2) alone was computed twice; for bigger n the repeats explode.`, t.panel({ ...Object.fromEntries(t.nodes.map((x) => [x.id, 'done' as Tone])), ...dupe }), { calls: t.nodes.length }));
        return s;
      },
    },
    {
      id: 'subsets',
      title: 'Generate all subsets',
      summary: 'For every item, branch twice: leave it out, or put it in',
      points: [
        'Backtracking builds answers one choice at a time. For subsets, the choice at each item is simply: skip it or take it.',
        'Exploring both branches for every item visits every combination. With n items there are 2ⁿ subsets, one per leaf of the tree.',
        'After exploring a branch we undo the choice, removing the item again, before trying the other branch. That undo step is what "backtracking" means.',
      ],
      code: `function subsets(items) {
  const out = [], cur = [];
  const go = (i) => {
    if (i === items.length) { out.push([...cur]); return; }
    go(i + 1);                 // skip items[i]
    cur.push(items[i]);
    go(i + 1);                 // take items[i]
    cur.pop();                 // undo
  };
  go(0);
  return out;
}`,
      time: 'O(n · 2ⁿ)',
      space: 'O(n) besides the output',
      steps: () => {
        const items = ['a', 'b', 'c'];
        const t = new CallTree();
        const out: Item[] = [];
        const s: Step[] = [];
        const cur: string[] = [];
        const outPanel = () => arr(out.map((o) => ({ ...o })), { title: 'Subsets found', noIndex: true, slots: 8 });
        const go = (i: number, parent?: string, edge = 'all') => {
          const label = cur.length ? cur.join('') : '∅';
          const id = t.add(edge === 'all' ? '·' : edge, parent);
          if (i === items.length) {
            out.push({ id: 'o' + out.length, v: label, tone: 'found' });
            s.push(step(`No items left to decide. Record {${cur.join(', ')}}.`, [t.panel({ [id]: 'found' }), outPanel()]));
            t.get(id).tone = 'done';
            out[out.length - 1] = { ...out[out.length - 1], tone: 'done' };
            return;
          }
          s.push(step(`Decide on "${items[i]}". First branch: leave it out.`, [t.panel({ [id]: 'active' }), outPanel()]));
          t.get(id).tone = 'visited';
          go(i + 1, id, '−' + items[i]);
          cur.push(items[i]);
          s.push(step(`Back at {${cur.slice(0, -1).join(', ')}}. Now take "${items[i]}".`, [t.panel({ [id]: 'active' }), outPanel()]));
          go(i + 1, id, '+' + items[i]);
          cur.pop();
        };
        go(0);
        s.push(step(`All ${out.length} subsets, one per leaf. Each node shows the choice made on the way down: + takes an item, − skips it. Three items give 2³ = 8.`, [t.panel({}), outPanel()]));
        return s;
      },
    },
    {
      id: 'permutations',
      title: 'Generate permutations',
      summary: 'Pick any unused item for the next slot, recurse, then put it back',
      points: [
        'A permutation is an ordering of all the items. For the first slot there are n choices, for the second n − 1, and so on: n! orderings.',
        'At each level, try every item that is not used yet. Mark it used, recurse to fill the next slot, then unmark it so the next branch can use it.',
        'The tree has n! leaves, so this is only practical for small n. But the try, recurse, undo shape is the template for every backtracking search.',
      ],
      code: `function permute(items) {
  const out = [], cur = [], used = new Set();
  const go = () => {
    if (cur.length === items.length) { out.push([...cur]); return; }
    for (const x of items) {
      if (used.has(x)) continue;
      used.add(x); cur.push(x);
      go();
      cur.pop(); used.delete(x);   // undo
    }
  };
  go();
  return out;
}`,
      time: 'O(n · n!)',
      space: 'O(n) besides the output',
      steps: () => {
        const items = [1, 2, 3];
        const t = new CallTree();
        const out: Item[] = [];
        const cur: number[] = [];
        const s: Step[] = [];
        const outPanel = () => arr(out.map((o) => ({ ...o })), { title: 'Orderings found', noIndex: true, slots: 6 });
        const go = (parent?: string) => {
          const label = cur.length ? cur.join('') : '·';
          const id = t.add(label, parent);
          if (cur.length === items.length) {
            out.push({ id: 'o' + out.length, v: label, tone: 'found' });
            s.push(step(`All slots filled: ${cur.join(' ')}. Record it.`, [t.panel({ [id]: 'found' }), outPanel()]));
            t.get(id).tone = 'done';
            out[out.length - 1] = { ...out[out.length - 1], tone: 'done' };
            return;
          }
          const free = items.filter((x) => !cur.includes(x));
          s.push(step(cur.length ? `So far ${cur.join(' ')}. Unused: ${free.join(', ')}. Try each one next.` : `Nothing placed yet. Any of ${free.join(', ')} can go first.`, [t.panel({ [id]: 'active' }), outPanel()]));
          t.get(id).tone = 'visited';
          for (const x of free) {
            cur.push(x);
            go(id);
            cur.pop();
          }
        };
        go();
        s.push(step(`Three items give 3 × 2 × 1 = ${out.length} orderings.`, [t.panel({}), outPanel()]));
        return s;
      },
    },
    {
      id: 'n-queens',
      title: 'N-Queens',
      summary: 'Place queens row by row, and back up as soon as one is attacked',
      points: [
        'Place 4 queens on a 4 × 4 board so no two share a row, column or diagonal.',
        'Go row by row. In each row try the columns left to right, skipping any square an earlier queen attacks. If a row has no safe square, the choice above was wrong: remove that queen and try its next column.',
        'Pruning bad branches early is what makes backtracking practical. Most of the 4⁴ = 256 placements are never even considered.',
      ],
      code: `function solve(n) {
  const cols = [];                 // cols[row] = column
  const safe = (r, c) => cols.every((cc, rr) =>
    cc !== c && Math.abs(cc - c) !== r - rr);
  const place = (r) => {
    if (r === n) return true;
    for (let c = 0; c < n; c++) {
      if (!safe(r, c)) continue;
      cols.push(c);
      if (place(r + 1)) return true;
      cols.pop();                  // backtrack
    }
    return false;
  };
  place(0);
  return cols;
}`,
      time: 'O(n!) worst case',
      space: 'O(n)',
      steps: () => {
        const N = 4;
        const cols: number[] = [];
        const s: Step[] = [];
        const board = (tr?: number, tc?: number, tone?: Tone): Cell[][] =>
          Array.from({ length: N }, (_, r) =>
            Array.from({ length: N }, (_, c) => {
              if (r === tr && c === tc) return { v: tone === 'swap' ? '×' : '♛', tone };
              if (cols[r] === c) return { v: '♛', tone: 'active' as Tone };
              return { v: '' };
            }),
          );
        const safe = (r: number, c: number) => cols.every((cc, rr) => cc !== c && Math.abs(cc - c) !== r - rr);
        s.push(step('Place four queens so that none can attack another.', grid(board(), { square: true }), { placed: 0 }));
        const place = (r: number): boolean => {
          if (r === N) return true;
          for (let c = 0; c < N; c++) {
            if (!safe(r, c)) {
              s.push(step(`Row ${r + 1}, column ${c + 1} is attacked by an earlier queen. Skip it.`, grid(board(r, c, 'swap'), { square: true }), { placed: cols.length }));
              continue;
            }
            cols.push(c);
            s.push(step(`Row ${r + 1}, column ${c + 1} is safe. Place a queen.`, grid(board(r, c, 'found'), { square: true }), { placed: cols.length }));
            if (place(r + 1)) return true;
            cols.pop();
            s.push(step(`No safe square in the rows below. Remove the queen from row ${r + 1} and try further right.`, grid(board(r, c, 'compare'), { square: true }), { placed: cols.length }));
          }
          return false;
        };
        place(0);
        s.push(step('All four queens are placed and none attack each other.', grid(board().map((row) => row.map((x) => (x?.v === '♛' ? { v: '♛', tone: 'found' as Tone } : x))), { square: true }), { placed: N }));
        return s;
      },
    },
    {
      id: 'flood-fill',
      title: 'Flood fill',
      summary: 'Paint a cell, then recursively paint each same-coloured neighbour',
      points: [
        'The paint bucket in a drawing app fills every connected cell of the same colour. Recursion describes it in one line: fill this cell, then fill its four neighbours.',
        'A cell that is a wall, outside the grid, or already filled stops the recursion. Those checks are the base cases.',
        'Each cell is filled at most once, so the cost is proportional to the area. On a very large area, the deep recursion can be swapped for an explicit stack.',
      ],
      code: `function fill(g, r, c) {
  if (r < 0 || c < 0 || r >= g.length || c >= g[0].length) return;
  if (g[r][c] !== 0) return;     // wall or already filled
  g[r][c] = 2;
  fill(g, r + 1, c); fill(g, r - 1, c);
  fill(g, r, c + 1); fill(g, r, c - 1);
}`,
      time: 'O(rows × cols)',
      space: 'O(rows × cols) recursion in the worst case',
      random: true,
      steps: (rng) => {
        const maps = [
          ['..#...', '..#.#.', '###.#.', '...#..', '.#....'],
          ['...#..', '.#.#..', '.#..#.', '.####.', '......'],
          ['......', '.##.#.', '.#..#.', '.#.##.', '...#..'],
        ];
        const m = pick(rng, maps).map((r) => r.split(''));
        const R = m.length;
        const C = m[0].length;
        let sr = ri(rng, 0, R - 1);
        let sc = ri(rng, 0, C - 1);
        while (m[sr][sc] === '#') {
          sr = ri(rng, 0, R - 1);
          sc = ri(rng, 0, C - 1);
        }
        const filled = new Set<string>();
        let order = 0;
        const view = (ar: number, ac: number, tone: Tone): Cell[][] =>
          m.map((row, r) => row.map((x, c) => (x === '#' ? { v: '#' } : r === ar && c === ac ? { v: '●', tone } : filled.has(`${r},${c}`) ? { v: '', tone: 'visited' as Tone } : { v: '' })));
        const s: Step[] = [step('Fill the open region that contains the marked cell.', grid(view(sr, sc, 'active'), { square: true }), { filled: 0 })];
        const go = (r: number, c: number) => {
          if (r < 0 || c < 0 || r >= R || c >= C || m[r][c] === '#' || filled.has(`${r},${c}`)) return;
          filled.add(`${r},${c}`);
          order++;
          s.push(step(order === 1 ? 'Paint the start cell, then try down, up, right and left.' : 'Paint this cell and try its neighbours. Walls, edges and painted cells stop the recursion.', grid(view(r, c, 'found'), { square: true }), { filled: order }));
          go(r + 1, c);
          go(r - 1, c);
          go(r, c + 1);
          go(r, c - 1);
        };
        go(sr, sc);
        s.push(step(`Every reachable cell is painted: ${order} in total. The walls kept the rest out.`, grid(view(-1, -1, 'idle'), { square: true }), { filled: order }));
        return s;
      },
    },
  ],
};

