import { arr, BST, pick, shuffle, step } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';
import type { Tone } from '../../theme';

const SHAPES = [
  [50, 30, 70, 20, 40, 60, 80],
  [40, 20, 60, 10, 30, 50, 70],
  [50, 25, 75, 10, 35, 60, 90, 30],
  [45, 20, 70, 10, 30, 60, 85, 65],
];

const outRow = (vals: (number | string)[], title: string, slots = 8) =>
  arr(
    vals.map((v, i) => ({ id: 'o' + i, v, tone: i === vals.length - 1 ? ('active' as Tone) : ('done' as Tone) })),
    { title, noIndex: true, slots },
  );

export const trees: Chapter = {
  id: 'trees',
  title: 'Trees',
  blurb: 'Hierarchies of nodes with one root, and the binary search tree that keeps them in order.',
  lessons: [
    {
      id: 'tree-vocabulary',
      title: 'Roots, leaves and height',
      summary: 'The words you need to talk about any tree',
      points: [
        'A tree starts at one node, the root. Every other node has exactly one parent, and may have children. In a binary tree, each node has at most two: left and right.',
        'Nodes without children are leaves. The depth of a node is how many edges separate it from the root; the height of the tree is the largest depth.',
        'Any node together with everything below it is itself a tree, called a subtree. That is why almost every tree algorithm is naturally recursive.',
      ],
      time: 'Most operations O(height)',
      steps: () => {
        const t = new BST([50, 30, 70, 20, 40, 80, 35]);
        const ids = Object.fromEntries([...t.nodes.values()].map((n) => [n.v, n.id]));
        const leaves = [...t.nodes.values()].filter((n) => !n.l && !n.r).map((n) => n.id);
        const depthTag: Record<string, string> = {};
        const walk = (id: string | undefined, d: number) => {
          const n = t.get(id);
          if (!n) return;
          depthTag[n.id] = `d${d}`;
          walk(n.l, d + 1);
          walk(n.r, d + 1);
        };
        walk(t.root!, 0);
        const sub = [ids[30], ids[20], ids[40], ids[35]];
        return [
          step('A binary tree. Every node holds a value and links to at most two children.', t.panel()),
          step('The root is the single node at the top. Every path starts here.', t.panel({ [t.root!]: 'active' })),
          step(`30 is the parent of 20 and 40, which are its children.`, t.panel({ [ids[30]]: 'active', [ids[20]]: 'compare', [ids[40]]: 'compare' }, { edgeTones: { [ids[20]]: 'compare', [ids[40]]: 'compare' } })),
          step('Leaves are nodes with no children.', t.panel(Object.fromEntries(leaves.map((l) => [l, 'done' as Tone])))),
          step('Depth counts edges from the root. The deepest node, 35, sits at depth 3, so the tree has height 3.', t.panel({ [ids[35]]: 'found' }, {}, depthTag), { height: 3 }),
          step('30 and everything under it form a subtree, a complete tree of its own.', t.panel(Object.fromEntries(sub.map((x) => [x, 'visited' as Tone])), { edgeTones: Object.fromEntries(sub.slice(1).map((x) => [x, 'visited' as Tone])) })),
        ];
      },
    },
    {
      id: 'dfs-traversals',
      title: 'Depth-first traversals',
      summary: 'Visit left subtree, node, right subtree, and a binary search tree comes out sorted',
      points: [
        'Depth-first traversal goes as deep as possible before backing up. The three classic orders differ only in when the node itself is visited.',
        'Pre-order visits the node first (good for copying a tree), post-order visits it last (good for deleting one), and in-order visits it between its two subtrees.',
        'In a binary search tree every left value is smaller and every right value is bigger, so in-order visits the values in sorted order. That is the order shown here.',
      ],
      code: `function inorder(node, visit) {
  if (!node) return;
  inorder(node.left, visit);
  visit(node.val);
  inorder(node.right, visit);
}`,
      time: 'O(n)',
      space: 'O(height)',
      random: true,
      steps: (rng) => {
        const t = new BST(pick(rng, SHAPES));
        const out: number[] = [];
        const done = new Set<string>();
        const s: Step[] = [step('Visit every node in order: left subtree, then the node, then the right subtree.', [t.panel(), outRow([], 'Visited')])];
        const tones = (cur: string, t2: Tone) => ({ ...Object.fromEntries([...done].map((d) => [d, 'done' as Tone])), [cur]: t2 });
        const go = (id?: string) => {
          const n = t.get(id);
          if (!n) return;
          if (n.l) s.push(step(`At ${n.v}. Go left first.`, [t.panel(tones(n.id, 'active')), outRow(out, 'Visited')]));
          go(n.l);
          out.push(n.v);
          done.add(n.id);
          s.push(step(`Left side of ${n.v} is finished. Visit ${n.v}.`, [t.panel(tones(n.id, 'found')), outRow(out, 'Visited')]));
          if (n.r) s.push(step(`Now the right subtree of ${n.v}.`, [t.panel(tones(n.id, 'done')), outRow(out, 'Visited')]));
          go(n.r);
        };
        go(t.root!);
        s.push(step(`In-order gave ${out.join(', ')}: sorted, because this is a binary search tree.`, [t.panel(Object.fromEntries([...done].map((d) => [d, 'done' as Tone]))), outRow(out, 'Visited')]));
        return s;
      },
    },
    {
      id: 'level-order',
      title: 'Level-order traversal',
      summary: 'Use a queue to visit the tree one level at a time',
      points: [
        'Breadth-first traversal visits all nodes at depth 0, then depth 1, then depth 2, like reading the tree line by line.',
        'A queue makes it work. Take a node from the front, visit it, and add its children to the back. Children always wait behind the rest of their parent’s level.',
        'This is the same breadth-first search you will use on graphs, where it finds shortest paths.',
      ],
      code: `function levelOrder(root) {
  const out = [], q = [root];
  while (q.length) {
    const n = q.shift();
    out.push(n.val);
    if (n.left) q.push(n.left);
    if (n.right) q.push(n.right);
  }
  return out;
}`,
      time: 'O(n)',
      space: 'O(width of the tree)',
      random: true,
      steps: (rng) => {
        const t = new BST(pick(rng, SHAPES));
        const q: string[] = [t.root!];
        const out: number[] = [];
        const done = new Set<string>();
        const qRow = (hl?: string) => arr(q.map((id) => ({ id: 'q' + id, v: t.get(id)!.v, tone: id === hl ? ('swap' as Tone) : ('visited' as Tone) })), { title: 'Queue (front on the left)', noIndex: true, slots: 8 });
        const tones = (cur?: string) => ({ ...Object.fromEntries([...done].map((d) => [d, 'done' as Tone])), ...Object.fromEntries(q.map((x) => [x, 'visited' as Tone])), ...(cur ? { [cur]: 'found' as Tone } : {}) });
        const s: Step[] = [step('Start with the root in the queue.', [t.panel(tones()), qRow(), outRow(out, 'Visited')])];
        while (q.length) {
          const id = q[0];
          const n = t.get(id)!;
          s.push(step(`Take ${n.v} from the front of the queue.`, [t.panel(tones(id)), qRow(id), outRow(out, 'Visited')]));
          q.shift();
          out.push(n.v);
          done.add(id);
          const kids = [n.l, n.r].filter((x): x is string => !!x);
          kids.forEach((k) => q.push(k));
          s.push(step(kids.length ? `Visit ${n.v} and add its children ${kids.map((k) => t.get(k)!.v).join(' and ')} to the back.` : `Visit ${n.v}. It has no children to add.`, [t.panel(tones(id)), qRow(), outRow(out, 'Visited')]));
        }
        s.push(step(`Level by level: ${out.join(', ')}.`, [t.panel(tones()), outRow(out, 'Visited')]));
        return s;
      },
    },
    {
      id: 'bst-search',
      title: 'Search a binary search tree',
      summary: 'Smaller goes left, bigger goes right, one comparison per level',
      points: [
        'A binary search tree keeps one rule at every node: everything in the left subtree is smaller, everything in the right subtree is bigger.',
        'To find a value, compare it with the current node and step left or right. Each comparison discards an entire subtree, exactly like binary search discards half a list.',
        'In a balanced tree that is O(log n) steps. In a lopsided tree, it can be as bad as walking a list.',
      ],
      code: `function contains(node, x) {
  while (node) {
    if (x === node.val) return true;
    node = x < node.val ? node.left : node.right;
  }
  return false;
}`,
      time: 'O(height)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = pick(rng, SHAPES);
        const t = new BST(vals);
        const target = rng() < 0.75 ? pick(rng, vals) : pick(rng, [33, 55, 65, 15].filter((x) => !vals.includes(x)));
        const s: Step[] = [step(`Is ${target} in the tree?`, t.panel(), { target })];
        let cur = t.get(t.root);
        const seen: Record<string, Tone> = {};
        while (cur) {
          if (cur.v === target) {
            s.push(step(`${cur.v} is the value we want. Found in ${Object.keys(seen).length + 1} comparisons.`, t.panel({ ...seen, [cur.id]: 'found' }, { ptrs: [{ id: cur.id, label: 'cur' }] }), { target }));
            return s;
          }
          const left = target < cur.v;
          s.push(step(`${target} is ${left ? 'smaller' : 'bigger'} than ${cur.v}, so it can only be in the ${left ? 'left' : 'right'} subtree.`, t.panel({ ...seen, [cur.id]: 'compare' }, { ptrs: [{ id: cur.id, label: 'cur' }] }), { target }));
          seen[cur.id] = 'muted';
          cur = t.get(left ? cur.l : cur.r);
        }
        s.push(step(`We stepped off the tree. ${target} is not in it.`, t.panel(seen), { target }));
        return s;
      },
    },
    {
      id: 'bst-insert',
      title: 'Insert into a binary search tree',
      summary: 'Search for the value, and hang it where the search falls off',
      points: [
        'To insert, search for the value as if it were already there. The search ends at a missing child, and that empty spot is exactly where the value belongs.',
        'Attaching a new leaf keeps the left-smaller, right-bigger rule true everywhere, because every comparison on the way down was respected.',
        'The order of insertion decides the shape. Inserting already sorted values makes a lopsided chain; random order tends to stay bushy.',
      ],
      code: `function insert(node, x) {
  if (!node) return new Node(x);
  if (x < node.val) node.left = insert(node.left, x);
  else node.right = insert(node.right, x);
  return node;
}`,
      time: 'O(height)',
      space: 'O(1) iterative',
      random: true,
      steps: (rng) => {
        const order = shuffle(rng, [50, 30, 70, 20, 40, 60, 80, 35, 65]);
        const t = new BST();
        const s: Step[] = [];
        for (const v of order) {
          let cur = t.get(t.root);
          const path: string[] = [];
          while (cur) {
            path.push(cur.id);
            cur = t.get(v < cur.v ? cur.l : cur.r);
          }
          if (path.length) {
            const last = t.get(path[path.length - 1])!;
            s.push(step(`Insert ${v}: compare down the tree and stop at ${last.v}, which has no ${v < last.v ? 'left' : 'right'} child.`, t.panel(Object.fromEntries(path.map((p) => [p, 'compare' as Tone])), { edgeTones: Object.fromEntries(path.slice(1).map((p) => [p, 'compare' as Tone])) }), { inserting: v }));
          }
          const id = t.insert(v);
          s.push(step(path.length ? `${v} becomes a new leaf there.` : `The tree is empty, so ${v} becomes the root.`, t.panel({ [id]: 'found' }), { size: t.nodes.size }));
        }
        s.push(step('Nine values inserted. The in-order walk would read them back sorted.', t.panel(), { size: t.nodes.size }));
        return s;
      },
    },
    {
      id: 'bst-delete',
      title: 'Delete from a binary search tree',
      summary: 'Leaves just go; a node with two children borrows its in-order successor',
      points: [
        'A leaf can simply be removed. A node with one child is replaced by that child.',
        'A node with two children is the tricky case. Find its in-order successor: the smallest value in its right subtree. Copy that value into the node, then delete the successor, which has at most one child.',
        'The successor is bigger than everything on the left and smaller than everything else on the right, so the ordering rule still holds.',
      ],
      code: `function remove(node, x) {
  if (!node) return null;
  if (x < node.val) node.left = remove(node.left, x);
  else if (x > node.val) node.right = remove(node.right, x);
  else {
    if (!node.left) return node.right;
    if (!node.right) return node.left;
    let s = node.right;
    while (s.left) s = s.left;        // successor
    node.val = s.val;
    node.right = remove(node.right, s.val);
  }
  return node;
}`,
      time: 'O(height)',
      space: 'O(height)',
      steps: () => {
        const t = new BST([50, 30, 70, 20, 40, 60, 80, 65]);
        const id = (v: number) => t.find(v)!.id;
        const s: Step[] = [step('Three deletions, one of each kind.', t.panel())];
        s.push(step('Delete 20. It is a leaf, so just remove it.', t.panel({ [id(20)]: 'swap' })));
        t.parentOf(id(20))!.l = undefined;
        t.nodes.delete(id(20));
        s.push(step('20 is gone. Nothing else had to change.', t.panel()));
        s.push(step('Delete 60. It has one child, 65, which takes its place.', t.panel({ [id(60)]: 'swap', [id(65)]: 'active' })));
        const p60 = t.parentOf(id(60))!;
        p60.l = id(65);
        t.nodes.delete(id(60));
        s.push(step('65 moved up. It is still bigger than 50 and smaller than 70.', t.panel({ [id(65)]: 'done' })));
        s.push(step('Delete 50, the root. It has two children.', t.panel({ [id(50)]: 'swap' })));
        s.push(step('Its in-order successor is the smallest value on the right: go right once, then left as far as possible. That is 65.', t.panel({ [id(50)]: 'swap', [id(70)]: 'compare', [id(65)]: 'found' }, { edgeTones: { [id(70)]: 'compare', [id(65)]: 'compare' } })));
        const root = t.get(t.root)!;
        const succ = id(65);
        root.v = 65;
        t.get(id(70) as string)!.l = undefined;
        t.nodes.delete(succ);
        s.push(step('Copy 65 into the root, then remove the old 65, which had no children. The tree is still in order.', t.panel({ [root.id]: 'found' })));
        return s;
      },
    },
    {
      id: 'height-balance',
      title: 'Height and balance',
      summary: 'Compute heights bottom up, and spot where the tree leans',
      points: [
        'The height of a node is one more than the taller of its two subtrees, and an empty subtree has height −1. Post-order computes it: children first, then the node.',
        'A node is balanced if its two subtrees differ in height by at most one. A balanced tree has height about log n, which keeps search fast.',
        'Self-balancing trees like AVL and red-black trees check this after every insert and rotate nodes to fix any lean.',
      ],
      code: `function height(node) {
  if (!node) return -1;
  return 1 + Math.max(height(node.left), height(node.right));
}
const balanced = (n) =>
  !n || (Math.abs(height(n.left) - height(n.right)) <= 1
      && balanced(n.left) && balanced(n.right));`,
      time: 'O(n)',
      space: 'O(height)',
      random: true,
      steps: (rng) => {
        const t = new BST(pick(rng, [[50, 30, 70, 20, 40, 10, 5], [50, 30, 70, 60, 80, 90, 95], [40, 20, 60, 10, 30, 50, 70, 25]]));
        const h: Record<string, number> = {};
        const tags: Record<string, string> = {};
        const s: Step[] = [step('Compute every node’s height from the bottom up, and check its balance.', t.panel())];
        let worst: string | null = null;
        const go = (id?: string): number => {
          const n = t.get(id);
          if (!n) return -1;
          const hl = go(n.l);
          const hr = go(n.r);
          h[n.id] = 1 + Math.max(hl, hr);
          const ok = Math.abs(hl - hr) <= 1;
          tags[n.id] = `h${h[n.id]}`;
          if (!ok && !worst) worst = n.id;
          s.push(step(`${n.v}: left height ${hl}, right height ${hr}. Height ${h[n.id]}. ${ok ? 'Balanced.' : `Off by ${Math.abs(hl - hr)}, so it leans.`}`, t.panel({ ...Object.fromEntries(Object.keys(h).map((k) => [k, 'done' as Tone])), [n.id]: ok ? 'found' : 'swap' }, {}, tags)));
          return h[n.id];
        };
        go(t.root!);
        s.push(step(worst ? `The tree is not balanced: ${t.get(worst)!.v} has one side at least two levels taller. A self-balancing tree would rotate here.` : 'Every node is balanced.', t.panel(worst ? { [worst]: 'swap' } : {}, {}, tags)));
        return s;
      },
    },
    {
      id: 'lowest-common-ancestor',
      title: 'Lowest common ancestor',
      summary: 'In a search tree, walk down until the two values split to different sides',
      points: [
        'The lowest common ancestor of two nodes is the deepest node that has both of them below it (a node counts as below itself).',
        'In a binary search tree it is easy. Starting at the root: if both values are smaller, go left; if both are bigger, go right.',
        'The first node where they split, one on each side or one equal to the node, is the answer. It takes one walk down the tree.',
      ],
      code: `function lca(node, a, b) {
  while (node) {
    if (a < node.val && b < node.val) node = node.left;
    else if (a > node.val && b > node.val) node = node.right;
    else return node;
  }
}`,
      time: 'O(height)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = [50, 30, 70, 20, 40, 60, 80, 35, 45, 65];
        const t = new BST(vals);
        const pairs = [
          [35, 45],
          [20, 45],
          [60, 80],
          [65, 80],
          [35, 65],
        ];
        const [a, b] = pick(rng, pairs);
        const mark = { [t.find(a)!.id]: 'visited' as Tone, [t.find(b)!.id]: 'visited' as Tone };
        const s: Step[] = [step(`Find the lowest common ancestor of ${a} and ${b}.`, t.panel(mark), { a, b })];
        let cur = t.get(t.root)!;
        const path: Record<string, Tone> = {};
        for (;;) {
          if (a < cur.v && b < cur.v) {
            s.push(step(`Both are smaller than ${cur.v}. Their ancestor is on the left.`, t.panel({ ...mark, ...path, [cur.id]: 'compare' }, { ptrs: [{ id: cur.id, label: 'cur' }] }), { a, b }));
            path[cur.id] = 'muted';
            cur = t.get(cur.l)!;
          } else if (a > cur.v && b > cur.v) {
            s.push(step(`Both are bigger than ${cur.v}. Their ancestor is on the right.`, t.panel({ ...mark, ...path, [cur.id]: 'compare' }, { ptrs: [{ id: cur.id, label: 'cur' }] }), { a, b }));
            path[cur.id] = 'muted';
            cur = t.get(cur.r)!;
          } else {
            s.push(step(`At ${cur.v} the two values split${cur.v === a || cur.v === b ? ' (one of them is this node)' : ', one on each side'}. ${cur.v} is the lowest common ancestor.`, t.panel({ ...mark, ...path, [cur.id]: 'found' }, { ptrs: [{ id: cur.id, label: 'lca' }] }), { a, b }));
            break;
          }
        }
        return s;
      },
    },
  ],
};

