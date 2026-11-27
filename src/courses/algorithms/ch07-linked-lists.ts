import { list, mk, paint, randArr, range, ri, step, tm } from '../../engine/build';
import type { Chapter, Item, Ptr, Step } from '../../engine/types';

export const linkedLists: Chapter = {
  id: 'linked-lists',
  title: 'Linked lists',
  blurb: 'Values scattered in memory, each one pointing to the next. Cheap to rearrange, slow to index.',
  lessons: [
    {
      id: 'nodes-and-links',
      title: 'Nodes and links',
      summary: 'Each node holds a value and the address of the next node',
      points: [
        'An array keeps items side by side. A linked list does not: each node holds a value plus a pointer to the next node, and the last points to null.',
        'All you keep is the head. To reach the fourth node you must start at the head and follow three links. Reading position k costs O(k).',
        'In exchange, inserting or removing a node only changes a pointer or two, with no shifting of everything after it.',
      ],
      code: `class Node {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

let cur = head;
while (cur) {
  visit(cur.val);
  cur = cur.next;
}`,
      time: 'O(n) to walk, O(k) to reach position k',
      space: 'O(1) to walk',
      random: true,
      steps: (rng) => {
        const nodes = mk(randArr(rng, 5, 1, 30));
        const s: Step[] = [step('A linked list of five nodes. We only hold a pointer to the head.', list(paint(nodes), { ptrs: [{ at: 0, label: 'head' }] }))];
        for (let i = 0; i < nodes.length; i++) {
          s.push(step(i === 0 ? `cur starts at the head and reads ${nodes[0].v}.` : `Follow the link: cur moves to ${nodes[i].v}.`, list(paint(nodes, { ...tm([range(0, i - 1), 'visited']), [i]: 'active' }), { ptrs: [{ at: i, label: 'cur' }] }), { hops: i }));
        }
        s.push(step('The next pointer is null, so the walk ends. Reaching the last node took four hops.', list(paint(nodes, {}, 'visited')), { hops: 4 }));
        return s;
      },
    },
    {
      id: 'insert-node',
      title: 'Insert a node',
      summary: 'Point the new node at its successor first, then relink its predecessor',
      points: [
        'To insert after a node, the new node’s next must point to that node’s old successor. Then the node is relinked to the new one.',
        'Order matters. Relink first and you lose the only path to the rest of the list.',
        'Once you are standing at the right spot, insertion is O(1). Inserting at the head needs no walking at all.',
      ],
      code: `function insertAfter(node, val) {
  const fresh = new Node(val);
  fresh.next = node.next;   // 1. keep hold of the rest
  node.next = fresh;        // 2. link it in
}`,
      time: 'O(1) once at the spot',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = randArr(rng, 4, 1, 30);
        const at = ri(rng, 0, 2);
        const nodes = mk(vals);
        const fresh: Item = { id: 'new', v: ri(rng, 31, 60) };
        const s: Step[] = [step(`Insert ${fresh.v} after ${vals[at]}.`, list(paint(nodes), { ptrs: [{ at: 0, label: 'head' }] }))];
        for (let i = 0; i <= at; i++) s.push(step(i === at ? `cur reached ${vals[at]}, the node to insert after.` : `Walk to ${vals[i]}.`, list(paint(nodes, { [i]: 'active' }), { ptrs: [{ at: i, label: 'cur' }] })));
        const withNew = [...nodes.slice(0, at + 1), fresh, ...nodes.slice(at + 1)];
        const links = withNew.map(() => 'r' as const) as ('r' | 'x')[];
        links[at] = 'x';
        s.push(step(`Create ${fresh.v} and point it at ${vals[at + 1] ?? 'null'}, the node that comes after ${vals[at]}.`, list(paint(withNew, { [at]: 'active', [at + 1]: 'swap' }), { links, ptrs: [{ at, label: 'cur' }, { at: at + 1, label: 'new', color: 'b' }] })));
        s.push(step(`Now point ${vals[at]} at ${fresh.v}. Inserted, and nothing else moved.`, list(paint(withNew, { [at + 1]: 'found' }), { ptrs: [{ at: at + 1, label: 'new', color: 'b' }] })));
        return s;
      },
    },
    {
      id: 'delete-node',
      title: 'Delete a node',
      summary: 'Make the previous node skip over the one you remove',
      points: [
        'To remove a node, the node before it must point to the node after it. The removed node is no longer reachable and is cleaned up.',
        'That means you need the previous node, so walk with two pointers: prev and cur.',
        'Deleting the head is the special case: just move head to head.next.',
      ],
      code: `function remove(head, target) {
  if (head.val === target) return head.next;
  let prev = head, cur = head.next;
  while (cur && cur.val !== target) {
    prev = cur;
    cur = cur.next;
  }
  if (cur) prev.next = cur.next;   // skip it
  return head;
}`,
      time: 'O(n) to find, O(1) to unlink',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const vals = randArr(rng, 5, 1, 30);
        const k = ri(rng, 1, 3);
        const target = vals[k];
        const nodes = mk(vals);
        const s: Step[] = [step(`Remove ${target} from the list.`, list(paint(nodes), { ptrs: [{ at: 0, label: 'head' }] }))];
        for (let i = 1; i <= k; i++) {
          const hit = i === k;
          s.push(step(hit ? `cur holds ${target}. prev is the node just before it.` : `${vals[i]} is not ${target}. Move both pointers on.`, list(paint(nodes, { [i - 1]: 'visited', [i]: hit ? 'swap' : 'compare' }), { ptrs: [{ at: i - 1, label: 'prev' }, { at: i, label: 'cur', color: 'b' }] })));
        }
        const links = nodes.map(() => 'r' as const) as ('r' | 'x')[];
        links[k - 1] = 'x';
        links[k] = 'x';
        s.push(step(`Point ${vals[k - 1]} straight at ${vals[k + 1] ?? 'null'}, skipping ${target}.`, list(paint(nodes, { [k - 1]: 'active', [k]: 'muted' }), { links, ptrs: [{ at: k - 1, label: 'prev' }] })));
        const after = nodes.filter((_, i) => i !== k);
        s.push(step(`${target} is unreachable and gone. The rest of the list did not move.`, list(paint(after))));
        return s;
      },
    },
    {
      id: 'reverse-list',
      title: 'Reverse a linked list',
      summary: 'Walk once, turning each arrow around as you pass it',
      points: [
        'Keep three pointers: prev (the reversed part, initially null), cur (the node being flipped) and next (so we do not lose the rest).',
        'For each node: save next, point cur back at prev, then slide prev and cur one step forward.',
        'When cur falls off the end, prev is the new head. One pass, no extra list.',
      ],
      code: `function reverse(head) {
  let prev = null, cur = head;
  while (cur) {
    const next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const nodes = mk(randArr(rng, 5, 1, 30));
        const n = nodes.length;
        // gaps: 0 = headNull–node0, k = node(k-1)–node(k), n = node(n-1)–tailNull
        const links: ('r' | 'l' | 'x')[] = ['x', ...Array(n - 1).fill('r'), 'r'];
        const view = (cur: number, tones: Record<number, 'visited' | 'active' | 'done'>) => {
          const ptrs: Ptr[] = [];
          if (cur - 1 >= 0) ptrs.push({ at: cur - 1, label: 'prev' });
          if (cur < n) ptrs.push({ at: cur, label: 'cur', color: 'b' });
          if (cur + 1 < n) ptrs.push({ at: cur + 1, label: 'next', color: 'c' });
          return list(paint(nodes, tones), { headNull: true, tail: 'null', links: [...links], ptrs });
        };
        const s: Step[] = [step('Reverse the list in place. prev starts at null, cur at the head.', view(0, { 0: 'active' }))];
        for (let cur = 0; cur < n; cur++) {
          links[cur] = 'l';
          links[cur + 1] = 'x';
          const tones: Record<number, 'visited' | 'active'> = { ...Object.fromEntries(range(0, cur - 1).map((i) => [i, 'visited' as const])), [cur]: 'active' };
          s.push(step(`Save next, then turn ${nodes[cur].v}’s arrow around to point back at ${cur === 0 ? 'null' : nodes[cur - 1].v}.`, view(cur, tones)));
        }
        links[n] = 'x';
        s.push(step(`cur ran off the end. prev, at ${nodes[n - 1].v}, is the new head.`, list(paint(nodes, tm([n - 1, 'found']), 'done'), { headNull: true, tail: 'null', links: [...links], ptrs: [{ at: n - 1, label: 'head' }] })));
        return s;
      },
    },
    {
      id: 'middle-node',
      title: 'Find the middle',
      summary: 'A fast pointer moves two steps for every one step of a slow pointer',
      points: [
        'You do not know the length of a linked list without walking it. But you do not need to.',
        'Move slow one node at a time and fast two nodes at a time. When fast reaches the end, slow has covered exactly half the distance.',
        'One pass, two pointers, no counting. The same trick splits a list in half for merge sort.',
      ],
      code: `function middle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const nodes = mk(randArr(rng, ri(rng, 5, 7), 1, 30));
        const n = nodes.length;
        let slow = 0;
        let fast = 0;
        const view = () => list(paint(nodes, { [slow]: 'active', [fast]: 'compare' }), { ptrs: [{ at: slow, label: 'slow' }, { at: fast, label: 'fast', color: 'b' }] });
        const s: Step[] = [step('Both pointers start at the head.', view())];
        while (fast + 1 < n) {
          slow += 1;
          fast += 2;
          s.push(step(fast >= n ? 'slow moves one node; fast jumps two and runs off the end.' : 'slow moves one node, fast moves two.', view()));
        }
        s.push(step(`fast has nowhere left to go, so slow is at the middle: ${nodes[slow].v}.`, list(paint(nodes, tm([slow, 'found'])), { ptrs: [{ at: slow, label: 'slow' }, { at: fast, label: 'fast', color: 'b' }] })));
        return s;
      },
    },
    {
      id: 'detect-cycle',
      title: 'Detect a cycle',
      summary: 'If the list loops, the fast pointer will eventually lap the slow one',
      points: [
        'A broken list might have its last node point back into the middle, making it loop forever. Walking it naively never ends.',
        'Run slow (one step) and fast (two steps). If there is no loop, fast reaches null. If there is one, both end up circling, and fast gains one node per round, so they must meet.',
        'This is Floyd’s algorithm, sometimes called the tortoise and the hare. It needs no memory beyond two pointers.',
      ],
      code: `function hasCycle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const n = 6;
        const loopTo = ri(rng, 1, 3);
        const nodes = mk(randArr(rng, n, 1, 30));
        const next = (i: number) => (i === n - 1 ? loopTo : i + 1);
        let slow = 0;
        let fast = 0;
        const view = (hit = false) => list(paint(nodes, hit ? { [slow]: 'found' } : { [slow]: 'active', [fast]: 'compare' }), { tail: { to: loopTo }, ptrs: [{ at: slow, label: 'slow' }, { at: fast, label: 'fast', color: 'b' }] });
        const s: Step[] = [step(`The last node links back to ${nodes[loopTo].v}, making a loop. Can two pointers tell?`, view())];
        for (let round = 1; round < 20; round++) {
          slow = next(slow);
          fast = next(next(fast));
          if (slow === fast) {
            s.push(step(`They meet at ${nodes[slow].v}. A pointer that moves faster can only catch up from behind if the path loops, so there is a cycle.`, view(true), { round }));
            break;
          }
          s.push(step('slow moves one node, fast moves two and follows the loop back around.', view(), { round }));
        }
        return s;
      },
    },
  ],
};
