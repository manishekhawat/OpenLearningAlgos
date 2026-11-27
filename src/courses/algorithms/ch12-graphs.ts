import { arr, buckets, graph, grid, pick, step } from '../../engine/build';
import type { Cell, Chapter, GraphPanel, Step } from '../../engine/types';
import type { Tone } from '../../theme';

type N = { id: string; x: number; y: number };
const NODES: N[] = [
  { id: 'A', x: 0.05, y: 0.2 },
  { id: 'B', x: 0.42, y: 0.0 },
  { id: 'C', x: 0.9, y: 0.15 },
  { id: 'D', x: 0.12, y: 0.85 },
  { id: 'E', x: 0.5, y: 0.55 },
  { id: 'F', x: 0.92, y: 0.9 },
];
const EDGES: [string, string][] = [
  ['A', 'B'],
  ['A', 'D'],
  ['B', 'C'],
  ['B', 'E'],
  ['D', 'E'],
  ['E', 'F'],
  ['C', 'F'],
];
const adj = (edges: [string, string][], ids: string[]) => {
  const m: Record<string, string[]> = Object.fromEntries(ids.map((i) => [i, []]));
  for (const [a, b] of edges) {
    m[a].push(b);
    m[b].push(a);
  }
  Object.values(m).forEach((l) => l.sort());
  return m;
};
const ekey = (a: string, b: string) => [a, b].sort().join('');

function G(nt: Record<string, Tone> = {}, et: Record<string, Tone> = {}, badges: Record<string, string> = {}): GraphPanel {
  return graph(
    NODES.map((n) => ({ id: n.id, v: n.id, x: n.x, y: n.y, tone: nt[n.id], badge: badges[n.id] })),
    EDGES.map(([a, b]) => ({ a, b, tone: et[ekey(a, b)] })),
  );
}

const W_NODES: N[] = [
  { id: 'A', x: 0.0, y: 0.45 },
  { id: 'B', x: 0.3, y: 0.0 },
  { id: 'C', x: 0.32, y: 0.95 },
  { id: 'D', x: 0.68, y: 0.1 },
  { id: 'E', x: 0.7, y: 0.85 },
  { id: 'F', x: 1.0, y: 0.45 },
];
const W_EDGES: [string, string, number][] = [
  ['A', 'B', 4],
  ['A', 'C', 2],
  ['B', 'C', 1],
  ['B', 'D', 5],
  ['C', 'E', 8],
  ['C', 'D', 9],
  ['D', 'E', 2],
  ['D', 'F', 6],
  ['E', 'F', 3],
];
function WG(nt: Record<string, Tone> = {}, et: Record<string, Tone> = {}, badges: Record<string, string> = {}) {
  return graph(
    W_NODES.map((n) => ({ id: n.id, v: n.id, x: n.x, y: n.y, tone: nt[n.id], badge: badges[n.id] })),
    W_EDGES.map(([a, b, w]) => ({ a, b, w, tone: et[ekey(a, b)] })),
    { aspect: 0.66 },
  );
}

export const graphs: Chapter = {
  id: 'graphs',
  title: 'Graphs',
  blurb: 'Things and the connections between them: maps, networks, dependencies. And the searches that move through them.',
  lessons: [
    {
      id: 'graph-representation',
      title: 'Storing a graph',
      summary: 'An adjacency list records, for every node, which nodes it connects to',
      points: [
        'A graph is a set of nodes (vertices) joined by edges. Roads between cities, friendships, links between web pages.',
        'The usual way to store one is an adjacency list: for each node, a list of its neighbours. It uses memory proportional to the number of edges, and listing a node’s neighbours is fast.',
        'The alternative, an adjacency matrix, is a V × V grid of yes/no. It answers "are these two connected?" in O(1) but wastes space when edges are few.',
      ],
      code: `const graph = {
  A: ['B', 'D'],
  B: ['A', 'C', 'E'],
  // ...
};
for (const next of graph['B']) visit(next);`,
      time: 'O(degree) to list neighbours',
      space: 'O(V + E)',
      steps: () => {
        const m = adj(EDGES, NODES.map((n) => n.id));
        const list = (hl?: string) => buckets(Object.entries(m).map(([k, v]) => ({ key: k, items: v.map((x) => ({ id: k + x, v: x, tone: k === hl ? ('compare' as Tone) : ('idle' as Tone) })), tone: k === hl ? ('active' as Tone) : undefined })), { title: 'Adjacency list' });
        const s: Step[] = [step('Six nodes and seven edges. No direction, so every edge works both ways.', G())];
        for (const id of ['A', 'B', 'E']) {
          s.push(step(`${id} connects to ${m[id].join(', ')}. That list is all we store for ${id}.`, [G({ [id]: 'active', ...Object.fromEntries(m[id].map((x) => [x, 'compare' as Tone])) }, Object.fromEntries(m[id].map((x) => [ekey(id, x), 'compare' as Tone]))), list(id)]));
        }
        const ids = NODES.map((n) => n.id);
        const cells: Cell[][] = ids.map((r) => ids.map((c) => (m[r].includes(c) ? { v: 1, tone: 'active' as Tone } : { v: 0, tone: 'muted' as Tone })));
        s.push(step('The same graph as a matrix. A 1 means connected. Most cells are 0, which is wasted space on a sparse graph.', grid(cells, { rowHead: ids, colHead: ids, square: true, title: 'Adjacency matrix' })));
        return s;
      },
    },
    {
      id: 'bfs',
      title: 'Breadth-first search',
      summary: 'Explore in rings: all nodes one edge away, then two, then three',
      points: [
        'Breadth-first search (BFS) starts at one node and visits its neighbours first, then their neighbours, spreading out in rings.',
        'A queue drives it. Take a node from the front, and add each unvisited neighbour to the back, marking it visited right away so it is never added twice.',
        'Because nodes are reached in rings, the first time BFS reaches a node is along a path with the fewest possible edges. That makes it the shortest-path algorithm for unweighted graphs.',
      ],
      code: `function bfs(graph, start) {
  const dist = { [start]: 0 }, q = [start];
  while (q.length) {
    const u = q.shift();
    for (const v of graph[u])
      if (!(v in dist)) { dist[v] = dist[u] + 1; q.push(v); }
  }
  return dist;
}`,
      time: 'O(V + E)',
      space: 'O(V)',
      random: true,
      steps: (rng) => {
        const m = adj(EDGES, NODES.map((n) => n.id));
        const start = pick(rng, ['A', 'C', 'D']);
        const dist: Record<string, number> = { [start]: 0 };
        const done = new Set<string>();
        const tree: Record<string, Tone> = {};
        const q = [start];
        const badges = () => Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, `d=${v}`]));
        const tones = (cur?: string, nb: string[] = []) => ({ ...Object.fromEntries(q.map((x) => [x, 'visited' as Tone])), ...Object.fromEntries([...done].map((x) => [x, 'done' as Tone])), ...Object.fromEntries(nb.map((x) => [x, 'compare' as Tone])), ...(cur ? { [cur]: 'active' as Tone } : {}) });
        const qRow = () => arr(q.map((x) => ({ id: 'q' + x, v: x, tone: 'visited' as Tone })), { title: 'Queue', noIndex: true, slots: 6 });
        const s: Step[] = [step(`Start at ${start}, distance 0. Put it in the queue.`, [G(tones(), tree, badges()), qRow()])];
        while (q.length) {
          const u = q.shift()!;
          const fresh = m[u].filter((v) => !(v in dist));
          fresh.forEach((v) => {
            dist[v] = dist[u] + 1;
            tree[ekey(u, v)] = 'active';
            q.push(v);
          });
          s.push(step(fresh.length ? `Take ${u}. Its unvisited neighbours ${fresh.join(', ')} are ${dist[u] + 1} step${dist[u] ? 's' : ''} away. Queue them.` : `Take ${u}. All its neighbours were already reached.`, [G(tones(u, fresh), tree, badges()), qRow()]));
          done.add(u);
        }
        s.push(step(`Every node reached. The highlighted edges are the shortest routes from ${start}.`, [G(Object.fromEntries([...done].map((x) => [x, 'done' as Tone])), tree, badges())]));
        return s;
      },
    },
    {
      id: 'dfs',
      title: 'Depth-first search',
      summary: 'Follow one path as far as it goes, then back up and try the next',
      points: [
        'Depth-first search (DFS) dives: from the current node it moves to the first unvisited neighbour, and from there to its first unvisited neighbour, and so on.',
        'When it reaches a dead end, it backs up to the most recent node that still has unexplored neighbours. Recursion, or an explicit stack, remembers the way back.',
        'DFS does not find shortest paths, but it is the tool for questions about structure: is there a cycle, which parts are connected, what order should tasks run in.',
      ],
      code: `function dfs(graph, u, seen = new Set()) {
  seen.add(u);
  for (const v of graph[u])
    if (!seen.has(v)) dfs(graph, v, seen);
  return seen;
}`,
      time: 'O(V + E)',
      space: 'O(V)',
      random: true,
      steps: (rng) => {
        const m = adj(EDGES, NODES.map((n) => n.id));
        const start = pick(rng, ['A', 'C', 'F']);
        const seen = new Set<string>();
        const path: string[] = [];
        const tree: Record<string, Tone> = {};
        const order: string[] = [];
        const s: Step[] = [];
        const view = (cur: string, note: string, curTone: Tone = 'active') =>
          step(note, [G({ ...Object.fromEntries([...seen].map((x) => [x, 'done' as Tone])), ...Object.fromEntries(path.map((x) => [x, 'visited' as Tone])), [cur]: curTone }, tree), arr(order.map((x) => ({ id: 'o' + x, v: x, tone: 'done' as Tone })), { title: 'Visit order', noIndex: true, slots: 6 })]);
        const go = (u: string, from?: string) => {
          seen.add(u);
          order.push(u);
          path.push(u);
          if (from) tree[ekey(from, u)] = 'active';
          s.push(view(u, from ? `Dive from ${from} to ${u}.` : `Start at ${u}.`));
          for (const v of m[u]) if (!seen.has(v)) go(v, u);
          path.pop();
          if (path.length) s.push(view(path[path.length - 1], `${u} has no unvisited neighbours left. Back up to ${path[path.length - 1]}.`, 'compare'));
        };
        go(start);
        s.push(step(`Done. Visit order: ${order.join(', ')}. The highlighted edges are the paths DFS took.`, [G(Object.fromEntries(order.map((x) => [x, 'done' as Tone])), tree)]));
        return s;
      },
    },
    {
      id: 'grid-shortest-path',
      title: 'Shortest path on a grid',
      summary: 'Grid cells are nodes and their four neighbours are the edges; BFS does the rest',
      points: [
        'A maze is a graph in disguise. Each open cell is a node, connected to the open cells above, below, left and right.',
        'Run BFS from the start. Each ring of cells is one step further away, so when the exit is first reached, its distance is the length of the shortest route.',
        'Remember which cell each one was reached from, then walk those links backwards from the exit to recover the route itself.',
      ],
      code: `const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
const dist = new Map([[key(start), 0]]);
const q = [start];
while (q.length) {
  const [r, c] = q.shift();
  for (const [dr, dc] of dirs) {
    const n = [r + dr, c + dc];
    if (open(n) && !dist.has(key(n))) {
      dist.set(key(n), dist.get(key([r, c])) + 1);
      q.push(n);
    }
  }
}`,
      time: 'O(rows × cols)',
      space: 'O(rows × cols)',
      random: true,
      steps: (rng) => {
        const maps = [
          ['S..#...', '.#.#.#.', '.#...#.', '.####..', '......E'],
          ['S.#....', '..#.##.', '.##..#.', '....#..', '.##...E'],
          ['S...#..', '.##.#.#', '...#...', '##...#.', '...#..E'],
        ];
        const m = pick(rng, maps).map((r) => r.split(''));
        const R = m.length;
        const C = m[0].length;
        const dist: number[][] = m.map((r) => r.map(() => -1));
        const prev: Record<string, string> = {};
        dist[0][0] = 0;
        let frontier: [number, number][] = [[0, 0]];
        const view = (hl: Set<string>, path: Set<string> = new Set()): Cell[][] =>
          m.map((row, r) =>
            row.map((x, c) => {
              if (x === '#') return { v: '#' };
              const k = `${r},${c}`;
              const d = dist[r][c];
              if (path.has(k)) return { v: d, tone: 'found' as Tone };
              if (hl.has(k)) return { v: d, tone: 'active' as Tone };
              if (d >= 0) return { v: d, tone: 'visited' as Tone };
              return { v: x === 'E' ? 'E' : '' };
            }),
          );
        const s: Step[] = [step('Find the shortest route from the top-left corner to E. Start has distance 0.', grid(view(new Set(['0,0'])), { square: true }))];
        let reached = false;
        while (frontier.length && !reached) {
          const next: [number, number][] = [];
          for (const [r, c] of frontier) {
            for (const [dr, dc] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr < 0 || nc < 0 || nr >= R || nc >= C || m[nr][nc] === '#' || dist[nr][nc] >= 0) continue;
              dist[nr][nc] = dist[r][c] + 1;
              prev[`${nr},${nc}`] = `${r},${c}`;
              next.push([nr, nc]);
              if (m[nr][nc] === 'E') reached = true;
            }
          }
          frontier = next;
          if (next.length) s.push(step(reached ? `Distance ${dist[R - 1][C - 1]}: the exit is in this ring.` : `Ring ${dist[next[0][0]][next[0][1]]}: every open cell one step beyond the last ring.`, grid(view(new Set(next.map(([a, b]) => `${a},${b}`))), { square: true })));
        }
        const path = new Set<string>();
        let k: string | undefined = `${R - 1},${C - 1}`;
        while (k) {
          path.add(k);
          k = prev[k];
        }
        s.push(step(`Follow the links back from E to the start. The shortest route takes ${dist[R - 1][C - 1]} steps.`, grid(view(new Set(), path), { square: true }), { steps: dist[R - 1][C - 1] }));
        return s;
      },
    },
    {
      id: 'topological-sort',
      title: 'Topological sort',
      summary: 'Order tasks so everything comes after the things it depends on',
      points: [
        'In a directed graph of dependencies, an arrow from A to B means "A must happen before B". A topological order lists every task after all of its prerequisites.',
        'Count each task’s incoming arrows. Tasks with zero are ready to go. Take a ready task, output it, and remove its arrows; any task whose count drops to zero becomes ready.',
        'If tasks remain but none are ready, the dependencies contain a cycle and no valid order exists. Build systems and course planners work exactly like this.',
      ],
      code: `function topoSort(graph) {
  const indeg = {};
  for (const u in graph) indeg[u] ??= 0;
  for (const u in graph) for (const v of graph[u]) indeg[v] = (indeg[v] ?? 0) + 1;
  const ready = Object.keys(indeg).filter((u) => !indeg[u]);
  const order = [];
  while (ready.length) {
    const u = ready.shift();
    order.push(u);
    for (const v of graph[u] ?? []) if (--indeg[v] === 0) ready.push(v);
  }
  return order;
}`,
      time: 'O(V + E)',
      space: 'O(V)',
      steps: () => {
        const nodes = [
          { id: 'A', x: 0.0, y: 0.15 },
          { id: 'B', x: 0.0, y: 0.85 },
          { id: 'C', x: 0.38, y: 0.5 },
          { id: 'D', x: 0.65, y: 0.05 },
          { id: 'E', x: 0.7, y: 0.95 },
          { id: 'F', x: 1.0, y: 0.5 },
        ];
        const edges: [string, string][] = [
          ['A', 'C'],
          ['B', 'C'],
          ['A', 'D'],
          ['C', 'E'],
          ['D', 'F'],
          ['E', 'F'],
        ];
        const indeg: Record<string, number> = Object.fromEntries(nodes.map((n) => [n.id, 0]));
        edges.forEach(([, b]) => indeg[b]++);
        const removed = new Set<string>();
        const done: string[] = [];
        const ready = nodes.filter((n) => !indeg[n.id]).map((n) => n.id);
        const view = (note: string, cur?: string) =>
          step(note, [
            graph(
              nodes.map((n) => ({ ...n, v: n.id, tone: done.includes(n.id) ? 'done' : n.id === cur ? 'active' : ready.includes(n.id) ? 'visited' : undefined, badge: done.includes(n.id) ? undefined : `in ${indeg[n.id]}` })),
              edges.map(([a, b]) => ({ a, b, dir: true, tone: removed.has(a + b) ? 'muted' : a === cur ? 'compare' : undefined })),
              { aspect: 0.6 },
            ),
            arr(done.map((x) => ({ id: 'o' + x, v: x, tone: 'done' as Tone })), { title: 'Order', noIndex: true, slots: 6 }),
          ]);
        const s: Step[] = [view(`Each badge counts the arrows coming in. ${ready.join(' and ')} have none, so they are ready.`)];
        while (ready.length) {
          const u = ready.shift()!;
          const outs = edges.filter(([a]) => a === u).map(([, b]) => b);
          s.push(view(`Take ${u}. Remove its arrows${outs.length ? ` into ${outs.join(' and ')}` : ''}.`, u));
          outs.forEach((v) => {
            removed.add(u + v);
            indeg[v]--;
            if (!indeg[v]) ready.push(v);
          });
          done.push(u);
          const newly = outs.filter((v) => !indeg[v]);
          s.push(view(newly.length ? `${newly.join(' and ')} now ${newly.length > 1 ? 'have' : 'has'} no remaining prerequisites and ${newly.length > 1 ? 'are' : 'is'} ready.` : `${u} is done.`));
        }
        s.push(view(`A valid order: ${done.join(' → ')}. Every arrow points forwards in it.`));
        return s;
      },
    },
    {
      id: 'union-find',
      title: 'Union-find',
      summary: 'Track which items belong together, merging groups almost instantly',
      points: [
        'Union-find, also called a disjoint set, answers "are these two in the same group?" while groups keep merging.',
        'Every item points to a parent, and a group’s root points to itself. find follows parents up to the root. union points one root at the other.',
        'With two small tricks, attaching the smaller group under the bigger one and flattening paths during find, each operation takes nearly constant time.',
      ],
      code: `const parent = items.map((_, i) => i);
const find = (x) => parent[x] === x ? x : (parent[x] = find(parent[x]));
const union = (a, b) => {
  const ra = find(a), rb = find(b);
  if (ra !== rb) parent[rb] = ra;
};`,
      time: 'Nearly O(1) per operation',
      space: 'O(n)',
      steps: () => {
        const n = 7;
        const parent = Array.from({ length: n }, (_, i) => i);
        const find = (x: number): number => (parent[x] === x ? x : find(parent[x]));
        const groups = () => {
          const g: Record<number, number[]> = {};
          for (let i = 0; i < n; i++) (g[find(i)] ??= []).push(i);
          return Object.entries(g).map(([r, members]) => ({ key: r, items: members.map((x) => ({ id: 'm' + x, v: x, tone: Number(r) === x ? ('active' as Tone) : ('visited' as Tone) })) }));
        };
        const parentRow = (hl: number[] = []) => arr(parent.map((p, i) => ({ id: 'p' + i, v: p, tone: hl.includes(i) ? ('swap' as Tone) : p === i ? ('idle' as Tone) : ('visited' as Tone) })), { title: 'parent[i]' });
        const s: Step[] = [step('Seven items, each in its own group. Every item is its own parent.', [parentRow(), buckets(groups(), { title: 'Groups, labelled by their root' })])];
        const ops: [number, number][] = [
          [0, 1],
          [2, 3],
          [1, 3],
          [4, 5],
          [5, 6],
          [3, 6],
        ];
        for (const [a, b] of ops) {
          const ra = find(a);
          const rb = find(b);
          parent[rb] = ra;
          s.push(step(`union(${a}, ${b}): find gives roots ${ra} and ${rb}. Point ${rb} at ${ra}.`, [parentRow([rb]), buckets(groups(), { title: 'Groups, labelled by their root' })]));
        }
        s.push(step(`Now find(2) and find(5) both lead to root ${find(2)}, so 2 and 5 are connected.`, [parentRow(), buckets(groups(), { title: 'Groups, labelled by their root' })]));
        return s;
      },
    },
    {
      id: 'dijkstra',
      title: 'Dijkstra’s shortest paths',
      summary: 'Always settle the closest unsettled node next',
      points: [
        'With weighted edges, fewest edges is not the same as shortest distance. Dijkstra’s algorithm handles weights, as long as none are negative.',
        'Keep a best-known distance for every node, starting at infinity except for the start. Repeatedly pick the unsettled node with the smallest distance, settle it, and relax its edges: if going through it gives a neighbour a shorter distance, update that neighbour.',
        'A priority queue (a heap) finds the closest node quickly, giving O((V + E) log V). Maps and network routers rely on this.',
      ],
      code: `function dijkstra(graph, start) {
  const dist = { [start]: 0 }, done = new Set();
  const pq = new MinHeap([[0, start]]);
  while (pq.size) {
    const [d, u] = pq.pop();
    if (done.has(u)) continue;
    done.add(u);
    for (const [v, w] of graph[u])
      if (d + w < (dist[v] ?? Infinity)) {
        dist[v] = d + w;
        pq.push([dist[v], v]);
      }
  }
  return dist;
}`,
      time: 'O((V + E) log V)',
      space: 'O(V)',
      steps: () => {
        const ids = W_NODES.map((n) => n.id);
        const dist: Record<string, number> = Object.fromEntries(ids.map((i) => [i, Infinity]));
        const via: Record<string, string> = {};
        dist.A = 0;
        const settled = new Set<string>();
        const badges = () => Object.fromEntries(ids.map((i) => [i, dist[i] === Infinity ? '∞' : String(dist[i])]));
        const treeEdges = () => Object.fromEntries(Object.entries(via).map(([v, u]) => [ekey(u, v), 'active' as Tone]));
        const s: Step[] = [step('Shortest distances from A. Every other node starts at infinity.', WG({ A: 'visited' }, {}, badges()))];
        while (settled.size < ids.length) {
          const u = ids.filter((i) => !settled.has(i)).sort((a, b) => dist[a] - dist[b])[0];
          settled.add(u);
          const changed: string[] = [];
          for (const [a, b, w] of W_EDGES) {
            const v = a === u ? b : b === u ? a : null;
            if (!v || settled.has(v)) continue;
            if (dist[u] + w < dist[v]) {
              dist[v] = dist[u] + w;
              via[v] = u;
              changed.push(`${v} → ${dist[v]}`);
            }
          }
          const nt = { ...Object.fromEntries([...settled].map((x) => [x, 'done' as Tone])), ...Object.fromEntries(ids.filter((i) => !settled.has(i) && dist[i] < Infinity).map((x) => [x, 'visited' as Tone])), [u]: 'found' as Tone };
          s.push(step(`${u} is the closest unsettled node, at ${dist[u]}. Settle it.${changed.length ? ` Shorter routes through ${u}: ${changed.join(', ')}.` : ' None of its edges improve anything.'}`, WG(nt, treeEdges(), badges())));
        }
        s.push(step('Every node is settled. The highlighted edges form the tree of shortest routes from A.', WG(Object.fromEntries(ids.map((i) => [i, 'done' as Tone])), treeEdges(), badges())));
        return s;
      },
    },
    {
      id: 'minimum-spanning-tree',
      title: 'Minimum spanning tree',
      summary: 'Take the cheapest edges first, skipping any that would close a loop',
      points: [
        'A spanning tree connects every node using exactly V − 1 edges and no cycles. The minimum one has the lowest total weight, like the cheapest way to cable every building together.',
        'Kruskal’s algorithm sorts the edges by weight and walks through them. An edge is kept if its two ends are not yet connected, which union-find checks instantly. Otherwise it would form a loop and is skipped.',
        'Taking the cheapest safe edge each time is a greedy choice, and for this problem it is provably optimal. The sort dominates: O(E log E).',
      ],
      code: `function kruskal(n, edges) {
  edges.sort((a, b) => a.w - b.w);
  const uf = new UnionFind(n), tree = [];
  for (const e of edges)
    if (uf.find(e.a) !== uf.find(e.b)) {
      uf.union(e.a, e.b);
      tree.push(e);
    }
  return tree;
}`,
      time: 'O(E log E)',
      space: 'O(V)',
      steps: () => {
        const parent: Record<string, string> = Object.fromEntries(W_NODES.map((n) => [n.id, n.id]));
        const find = (x: string): string => (parent[x] === x ? x : find(parent[x]));
        const sorted = [...W_EDGES].sort((a, b) => a[2] - b[2]);
        const et: Record<string, Tone> = {};
        const nt: Record<string, Tone> = {};
        let total = 0;
        let kept = 0;
        const s: Step[] = [step('Connect every node as cheaply as possible. Consider edges from cheapest to most expensive.', WG(), { total })];
        for (const [a, b, w] of sorted) {
          if (kept === W_NODES.length - 1) break;
          const k = ekey(a, b);
          if (find(a) !== find(b)) {
            parent[find(b)] = find(a);
            et[k] = 'found';
            nt[a] = 'done';
            nt[b] = 'done';
            total += w;
            kept++;
            s.push(step(`${a}–${b} costs ${w}. ${a} and ${b} are not connected yet, so keep it.`, WG(nt, et), { total, edges: kept }));
          } else {
            et[k] = 'swap';
            s.push(step(`${a}–${b} costs ${w}, but ${a} and ${b} are already connected. It would make a loop. Skip it.`, WG(nt, et), { total, edges: kept }));
            et[k] = 'muted';
          }
        }
        s.push(step(`${kept} edges connect all ${W_NODES.length} nodes, for a total of ${total}.`, WG(nt, Object.fromEntries(Object.entries(et).filter(([, t]) => t === 'found'))), { total }));
        return s;
      },
    },
  ],
};
