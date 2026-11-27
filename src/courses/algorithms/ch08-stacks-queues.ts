import { arr, mk, paint, pick, randArr, range, ri, stack, step, tm } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';

const top = (xs: Item[], tone: 'active' | 'swap' | 'found' | 'compare' = 'active') => xs.map((x, i) => ({ ...x, tone: i === xs.length - 1 ? tone : ('idle' as const) }));

export const stacksQueues: Chapter = {
  id: 'stacks-queues',
  title: 'Stacks and queues',
  blurb: 'Two simple containers with strict rules about which item comes out next, and the problems those rules solve.',
  lessons: [
    {
      id: 'stack-basics',
      title: 'Stacks',
      summary: 'Last in, first out: you can only touch the top',
      points: [
        'A stack is like a pile of plates. push puts an item on top, pop takes the top item off, and peek looks at it without removing it.',
        'The last thing pushed is the first thing popped. All three operations are O(1).',
        'Stacks show up wherever you need to undo or backtrack: the browser’s back button, undo in an editor, and the call stack that runs your functions.',
      ],
      code: `const stack = [];
stack.push(4);       // [4]
stack.push(7);       // [4, 7]
stack.at(-1);        // peek → 7
stack.pop();         // → 7, leaves [4]`,
      time: 'O(1) per operation',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const st: Item[] = [];
        const s: Step[] = [step('An empty stack.', stack([]))];
        const ops: ('push' | 'pop')[] = ['push', 'push', 'push', 'pop', 'push', 'pop', 'pop'];
        let k = 0;
        for (const op of ops) {
          if (op === 'push') {
            const x = { id: 's' + k++, v: ri(rng, 1, 30) };
            st.push(x);
            s.push(step(`push ${x.v}: it goes on top.`, stack(top(st)), { size: st.length }));
          } else {
            const x = st[st.length - 1];
            s.push(step(`pop: the top item, ${x.v}, is the one that comes off.`, stack(top(st, 'swap')), { size: st.length }));
            st.pop();
            s.push(step(st.length ? `${x.v} is gone. ${st[st.length - 1].v} is the new top.` : `${x.v} is gone. The stack is empty.`, stack(top(st)), { size: st.length }));
          }
        }
        return s;
      },
    },
    {
      id: 'queue-basics',
      title: 'Queues',
      summary: 'First in, first out: join at the back, leave from the front',
      points: [
        'A queue works like a line at a counter. enqueue adds to the back, dequeue removes from the front.',
        'Items leave in the order they arrived. Done well, with a linked list or a ring buffer, both operations are O(1).',
        'Queues schedule work fairly: print jobs, network packets, and breadth-first search, which you will meet in the graphs chapter.',
      ],
      code: `const q = [];
q.push(4);      // enqueue → [4]
q.push(7);      // enqueue → [4, 7]
q.shift();      // dequeue → 4, leaves [7]
// (a real queue avoids shift's O(n) cost)`,
      time: 'O(1) per operation',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const q: Item[] = [];
        let k = 0;
        const view = (tone?: 'swap') =>
          arr(q.map((x, i) => ({ ...x, tone: tone && i === 0 ? tone : i === q.length - 1 ? ('active' as const) : ('idle' as const) })), {
            noIndex: true,
            slots: 6,
            ptrs: q.length ? [{ at: 0, label: 'front' }, ...(q.length > 1 ? [{ at: q.length - 1, label: 'back', color: 'b' as const }] : [])] : [],
          });
        const s: Step[] = [step('An empty queue.', view())];
        const ops: ('in' | 'out')[] = ['in', 'in', 'in', 'out', 'in', 'in', 'out', 'out'];
        for (const op of ops) {
          if (op === 'in') {
            const x = { id: 'q' + k++, v: ri(rng, 1, 30) };
            q.push(x);
            s.push(step(`enqueue ${x.v}: it joins at the back.`, view(), { size: q.length }));
          } else {
            s.push(step(`dequeue: ${q[0].v} has waited longest, so it leaves first.`, view('swap'), { size: q.length }));
            q.shift();
            s.push(step(q.length ? `Everyone moves up. ${q[0].v} is at the front now.` : 'The queue is empty.', view(), { size: q.length }));
          }
        }
        return s;
      },
    },
    {
      id: 'balanced-brackets',
      title: 'Balanced brackets',
      summary: 'Push every opener; every closer must match the most recent one',
      points: [
        'In "( [ ] { } )" every bracket closes in the reverse order it opened. That reverse order is exactly what a stack gives you.',
        'Push each opening bracket. On a closing bracket, the top of the stack must be its partner: pop it. Anything else means the string is broken.',
        'At the end the stack must be empty, otherwise some brackets were never closed. Compilers and code editors do this check constantly.',
      ],
      code: `function balanced(s) {
  const pair = { ')': '(', ']': '[', '}': '{' };
  const st = [];
  for (const c of s) {
    if ('([{'.includes(c)) st.push(c);
    else if (st.pop() !== pair[c]) return false;
  }
  return st.length === 0;
}`,
      time: 'O(n)',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const text = pick(rng, ['([]{})', '{[()()]}', '([)]', '(()[{}]', '[{()}]()', '{(])}']);
        const ch = text.split('');
        const items = mk(ch);
        const pair: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
        const st: Item[] = [];
        const s: Step[] = [step(`Are the brackets in ${text} balanced?`, [arr(paint(items)), stack([], { title: 'Open brackets' })])];
        for (let i = 0; i < ch.length; i++) {
          const c = ch[i];
          const seen = { ...tm([range(0, i - 1), 'muted']) };
          if ('([{'.includes(c)) {
            st.push({ id: 'b' + i, v: c });
            s.push(step(`"${c}" opens. Push it.`, [arr(paint(items, { ...seen, [i]: 'active' })), stack(top(st), { title: 'Open brackets' })]));
          } else {
            const t = st[st.length - 1];
            if (!t || t.v !== pair[c]) {
              s.push(step(t ? `"${c}" should close "${pair[c]}", but the most recent opener is "${t.v}". Not balanced.` : `"${c}" has nothing to close. Not balanced.`, [arr(paint(items, { ...seen, [i]: 'swap' })), stack(st.length ? top(st, 'swap') : [], { title: 'Open brackets' })]));
              return s;
            }
            s.push(step(`"${c}" matches the top, "${t.v}". Pop it.`, [arr(paint(items, { ...seen, [i]: 'found' })), stack(top(st, 'found'), { title: 'Open brackets' })]));
            st.pop();
          }
        }
        s.push(
          step(
            st.length ? `The string ended with ${st.length} bracket${st.length > 1 ? 's' : ''} still open. Not balanced.` : 'Every opener was closed in the right order. Balanced.',
            [arr(paint(items, {}, st.length ? 'muted' : 'done')), stack(st.length ? top(st, 'swap') : [], { title: 'Open brackets', emptyText: 'Empty' })],
          ),
        );
        return s;
      },
    },
    {
      id: 'next-greater',
      title: 'Next greater element',
      summary: 'A stack of values still waiting for something bigger',
      points: [
        'For each number, find the first number to its right that is bigger. Checking to the right for every number is O(n²).',
        'Keep a stack of positions still waiting for an answer. Their values are decreasing from bottom to top, which is why this is called a monotonic stack.',
        'When a new number arrives, it is the answer for every waiting number smaller than it. Pop them all and record it, then push the new one. Each position is pushed and popped once: O(n).',
      ],
      code: `function nextGreater(a) {
  const ans = Array(a.length).fill(-1), st = [];
  for (let i = 0; i < a.length; i++) {
    while (st.length && a[st.at(-1)] < a[i])
      ans[st.pop()] = a[i];
    st.push(i);
  }
  return ans;
}`,
      time: 'O(n)',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const v = randArr(rng, 7, 1, 9);
        const items = mk(v);
        const ans: (number | string)[] = v.map(() => '·');
        const st: number[] = [];
        const view = (i: number, hl: number | null, note: string) =>
          step(note, [
            arr(paint(items, { ...Object.fromEntries(st.map((k) => [k, 'visited'])), [i]: 'active', ...(hl !== null ? { [hl]: 'found' } : {}) }), { ptrs: i < v.length ? [{ at: i, label: 'i' }] : [] }),
            arr(ans.map((a, k) => ({ id: 'a' + k, v: a, tone: a === '·' ? ('muted' as const) : k === hl ? ('found' as const) : ('done' as const) })), { title: 'Next greater', noIndex: true }),
            stack(st.map((k) => ({ id: 'p' + k, v: v[k], tone: k === hl ? ('swap' as const) : ('visited' as const) })), { title: 'Waiting' }),
          ]);
        const s: Step[] = [view(v.length, null, 'For each number, find the first bigger number to its right.')];
        for (let i = 0; i < v.length; i++) {
          while (st.length && v[st[st.length - 1]] < v[i]) {
            const k = st[st.length - 1];
            ans[k] = v[i];
            s.push(view(i, k, `${v[i]} is bigger than the waiting ${v[k]}. That is ${v[k]}’s answer. Pop it.`));
            st.pop();
          }
          st.push(i);
          s.push(view(i, null, `Push ${v[i]}. It waits for something bigger.`));
        }
        st.forEach((k) => (ans[k] = -1));
        s.push(step('Whatever is still waiting has nothing bigger to its right, so its answer is −1.', [arr(paint(items)), arr(ans.map((a, k) => ({ id: 'a' + k, v: a, tone: 'done' as const })), { title: 'Next greater', noIndex: true })]));
        return s;
      },
    },
    {
      id: 'postfix',
      title: 'Evaluate postfix',
      summary: 'Numbers go on the stack; an operator pops two and pushes the result',
      points: [
        'In postfix notation the operator comes after its operands: "3 4 +" means 3 + 4. No brackets are ever needed.',
        'Read left to right. Push numbers. On an operator, pop the top two numbers, apply it, and push the result.',
        'At the end one number remains: the answer. Calculators and compilers use this to evaluate expressions.',
      ],
      code: `function evalPostfix(tokens) {
  const st = [];
  for (const t of tokens) {
    if (!'+-*'.includes(t)) { st.push(Number(t)); continue; }
    const b = st.pop(), a = st.pop();
    st.push(t === '+' ? a + b : t === '-' ? a - b : a * b);
  }
  return st.pop();
}`,
      time: 'O(n)',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const exprs = [
          ['5', '1', '2', '+', '4', '*', '+', '3', '-'],
          ['2', '3', '+', '4', '*'],
          ['6', '2', '-', '3', '4', '*', '+'],
          ['9', '3', '-', '2', '*', '1', '+'],
        ];
        const toks = pick(rng, exprs);
        const items = mk(toks);
        const st: Item[] = [];
        let k = 0;
        const s: Step[] = [step(`Evaluate ${toks.join(' ')}.`, [arr(paint(items), { noIndex: true }), stack([], { title: 'Stack' })])];
        toks.forEach((t, i) => {
          const seen = { ...tm([range(0, i - 1), 'muted']) };
          if (!'+-*'.includes(t)) {
            st.push({ id: 'v' + k++, v: Number(t) });
            s.push(step(`${t} is a number. Push it.`, [arr(paint(items, { ...seen, [i]: 'active' }), { noIndex: true }), stack(top(st), { title: 'Stack' })]));
            return;
          }
          const b = st[st.length - 1].v as number;
          const a = st[st.length - 2].v as number;
          s.push(step(`"${t}": pop ${b} and ${a}.`, [arr(paint(items, { ...seen, [i]: 'compare' }), { noIndex: true }), stack(st.map((x, j) => ({ ...x, tone: j >= st.length - 2 ? ('swap' as const) : ('idle' as const) })), { title: 'Stack' })]));
          st.pop();
          st.pop();
          const r = t === '+' ? a + b : t === '-' ? a - b : a * b;
          st.push({ id: 'v' + k++, v: r });
          s.push(step(`${a} ${t === '*' ? '×' : t === '-' ? '−' : '+'} ${b} = ${r}. Push the result.`, [arr(paint(items, { ...seen, [i]: 'done' }), { noIndex: true }), stack(top(st, 'found'), { title: 'Stack' })]));
        });
        s.push(step(`One value is left on the stack: ${st[0].v}. That is the answer.`, [arr(paint(items, {}, 'muted'), { noIndex: true }), stack(top(st, 'found'), { title: 'Stack' })]));
        return s;
      },
    },
    {
      id: 'queue-two-stacks',
      title: 'Queue from two stacks',
      summary: 'Pour one stack into another and the order flips to first in, first out',
      points: [
        'Push new items onto an "in" stack. To dequeue, take from an "out" stack.',
        'When "out" is empty, pour everything from "in" into it. Pouring reverses the order, so the oldest item ends up on top of "out".',
        'Each item is moved at most once, so even though one dequeue can be slow, the average cost per operation is O(1). That average-over-time cost is called amortised.',
      ],
      code: `class Queue {
  in = []; out = [];
  enqueue(x) { this.in.push(x); }
  dequeue() {
    if (!this.out.length)
      while (this.in.length) this.out.push(this.in.pop());
    return this.out.pop();
  }
}`,
      time: 'O(1) amortised',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const inS: Item[] = [];
        const outS: Item[] = [];
        let k = 0;
        const view = (note: string, inT?: 'swap', outT?: 'swap' | 'found') =>
          step(note, [stack(inS.map((x, i) => ({ ...x, tone: inT && i === inS.length - 1 ? inT : ('idle' as const) })), { title: 'In stack' }), stack(outS.map((x, i) => ({ ...x, tone: outT && i === outS.length - 1 ? outT : ('visited' as const) })), { title: 'Out stack' })]);
        const s: Step[] = [view('Two empty stacks will behave like one queue.')];
        const enq = () => {
          const x = { id: 'x' + k++, v: ri(rng, 1, 30) };
          inS.push(x);
          s.push(view(`enqueue ${x.v}: push onto the in stack.`));
        };
        const deq = () => {
          if (!outS.length) {
            s.push(view('dequeue, but the out stack is empty. Pour the in stack across.'));
            while (inS.length) {
              s.push(view(`Move ${inS[inS.length - 1].v} across.`, 'swap'));
              outS.push(inS.pop()!);
            }
            s.push(view('The order is reversed: the oldest item is now on top of the out stack.'));
          }
          s.push(view(`dequeue → ${outS[outS.length - 1].v}, the oldest item.`, undefined, 'found'));
          outS.pop();
        };
        enq();
        enq();
        enq();
        deq();
        enq();
        deq();
        deq();
        s.push(view('Items always left in the order they arrived.'));
        return s;
      },
    },
  ],
};
