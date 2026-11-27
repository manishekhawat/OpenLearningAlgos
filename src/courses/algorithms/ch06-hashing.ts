import { arr, buckets, meter, mk, paint, pick, range, ri, shuffle, step, tm } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';
import type { Tone } from '../../theme';

const M = 7;

function table(slots: Item[][], hl?: number, tone: Tone = 'active') {
  return buckets(
    slots.map((items, k) => ({ key: String(k), items, tone: k === hl ? tone : undefined })),
    { title: `Table with ${slots.length} buckets` },
  );
}

export const hashing: Chapter = {
  id: 'hashing',
  title: 'Hashing',
  blurb: 'Turn a key into a bucket number, and finding things becomes a single step on average.',
  lessons: [
    {
      id: 'hash-functions',
      title: 'Hash functions',
      summary: 'A formula that turns any key into a bucket number',
      points: [
        'A hash table is an array of buckets. A hash function takes a key and returns which bucket it belongs in, here simply key mod 7.',
        'To store a key, compute its bucket and put it there. To look it up later, compute the same bucket and look only there. No scanning.',
        'A good hash function spreads keys evenly, so each bucket stays short and both operations take O(1) on average.',
      ],
      code: `const SIZE = 7;
const hash = (key) => key % SIZE;

const table = Array.from({ length: SIZE }, () => []);
const add = (k) => table[hash(k)].push(k);
const has = (k) => table[hash(k)].includes(k);`,
      time: 'O(1) average',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const keys = shuffle(rng, range(10, 60)).slice(0, 5);
        const slots: Item[][] = Array.from({ length: M }, () => []);
        const s: Step[] = [step('Seven empty buckets. Our hash function is key mod 7.', table(slots))];
        for (const k of keys) {
          const h = k % M;
          slots[h] = [...slots[h], { id: 'k' + k, v: k, tone: 'active' }];
          s.push(step(`${k} mod 7 = ${h}. Store ${k} in bucket ${h}.`, table(slots.map((b) => b.map((x) => ({ ...x, tone: x.v === k ? ('active' as const) : ('idle' as const) }))), h), { key: k, bucket: h }));
        }
        const q = keys[ri(rng, 0, keys.length - 1)];
        const h = q % M;
        s.push(step(`Is ${q} stored? Compute ${q} mod 7 = ${h} and look only in bucket ${h}.`, table(slots.map((b) => b.map((x) => ({ ...x, tone: 'idle' as const }))), h, 'compare'), { key: q, bucket: h }));
        s.push(step(`Found ${q} in one step, without looking at any other bucket.`, table(slots.map((b) => b.map((x) => ({ ...x, tone: x.v === q ? ('found' as const) : ('muted' as const) }))), h, 'found'), { key: q }));
        return s;
      },
    },
    {
      id: 'collisions',
      title: 'Collisions and chaining',
      summary: 'When two keys land in the same bucket, keep a short list there',
      points: [
        'Different keys can hash to the same bucket. 3, 10 and 17 all give 3 mod 7. That is a collision, and it is unavoidable.',
        'Chaining handles it by keeping a small list in each bucket. A lookup computes the bucket, then walks that short list.',
        'If buckets get crowded, real tables grow and rehash everything into more buckets, keeping the average list length close to one.',
      ],
      code: `function lookup(table, key) {
  const chain = table[key % table.length];
  for (const k of chain)          // usually 0 to 2 items
    if (k === key) return true;
  return false;
}`,
      time: 'O(1) average, O(n) if all collide',
      space: 'O(n)',
      steps: () => {
        const keys = [12, 3, 19, 10, 26, 5, 17];
        const slots: Item[][] = Array.from({ length: M }, () => []);
        const s: Step[] = [step('Insert keys with key mod 7. Watch what happens when two keys want the same bucket.', table(slots))];
        for (const k of keys) {
          const h = k % M;
          const clash = slots[h].length > 0;
          slots[h] = [...slots[h], { id: 'k' + k, v: k }];
          s.push(step(clash ? `${k} mod 7 = ${h}, but bucket ${h} is taken. Chain ${k} after the others.` : `${k} mod 7 = ${h}. Bucket ${h} was empty.`, table(slots.map((b) => b.map((x) => ({ ...x, tone: x.v === k ? (clash ? ('swap' as const) : ('active' as const)) : ('idle' as const) }))), h, clash ? 'swap' : 'active'), { key: k, bucket: h }));
        }
        const q = 17;
        const chain = slots[q % M];
        chain.forEach((x, i) => {
          const hit = x.v === q;
          s.push(step(i === 0 ? `Look up 17: go to bucket 3 and walk its chain. ${x.v} ${hit ? 'matches' : 'is not 17'}.` : `${x.v} ${hit ? 'matches. Found after ' + (i + 1) + ' checks in a short chain.' : 'is not 17. Next.'}`, table(slots.map((b) => b.map((y) => ({ ...y, tone: y.v === x.v ? (hit ? ('found' as const) : ('compare' as const)) : ('idle' as const) }))), 3, 'compare'), { key: q }));
        });
        return s;
      },
    },
    {
      id: 'two-sum-map',
      title: 'Two sum with a map',
      summary: 'Remember what you have seen, and ask the map for each number’s partner',
      points: [
        'Given unsorted numbers and a target, find two that add up to it. Checking every pair is O(n²).',
        'Walk the list once. For each number x, the partner you need is target − x. Ask the map whether that partner was seen before.',
        'If not, store x with its position and move on. Each step is one map lookup and one insert, so the whole thing is O(n).',
      ],
      code: `function twoSum(nums, target) {
  const seen = new Map();          // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
}`,
      time: 'O(n)',
      space: 'O(n)',
      random: true,
      steps: (rng) => {
        const v = shuffle(rng, range(1, 20)).slice(0, 7);
        const a = ri(rng, 1, 4);
        const b = ri(rng, a + 1, 6);
        const target = v[a] + v[b];
        const items = mk(v);
        const seen: Item[] = [];
        const mapPanel = (hl?: number, tone: Tone = 'compare') => arr(seen.map((x) => ({ ...x, tone: x.v === `${hl}→${v.indexOf(hl ?? -1)}` ? tone : ('visited' as const) })), { title: 'Seen so far (value→index)', noIndex: true, slots: 7 });
        const s: Step[] = [step(`Find two numbers that add up to ${target}.`, [arr(paint(items)), mapPanel()], { target })];
        for (let i = 0; i < v.length; i++) {
          const need = target - v[i];
          const j = v.slice(0, i).indexOf(need);
          if (j >= 0) {
            s.push(step(`${v[i]} needs ${need}, and ${need} is in the map at index ${j}. Done in one pass.`, [arr(paint(items, tm([[i, j], 'found']))), mapPanel(need, 'found')], { target, need }));
            return s;
          }
          s.push(step(`${v[i]} needs ${need}. Not seen yet, so remember ${v[i]}.`, [arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: 'active' })), mapPanel()], { target, need }));
          seen.push({ id: 's' + i, v: `${v[i]}→${i}` });
        }
        return s;
      },
    },
    {
      id: 'frequency-count',
      title: 'Counting with a map',
      summary: 'Tally every item in one pass, then answer questions from the tally',
      points: [
        'Many problems start with "how many times does each thing appear?" A map from item to count answers it in a single pass.',
        'Here we count letters, then walk the word again to find the first letter whose count is exactly one.',
        'Two passes over the word is still O(n). Without the map, finding each letter’s count would mean rescanning the word every time.',
      ],
      code: `function firstUnique(s) {
  const count = new Map();
  for (const c of s) count.set(c, (count.get(c) ?? 0) + 1);
  for (let i = 0; i < s.length; i++)
    if (count.get(s[i]) === 1) return i;
  return -1;
}`,
      time: 'O(n)',
      space: 'O(k) for k distinct items',
      random: true,
      steps: (rng) => {
        const word = pick(rng, ['leetcode', 'swiss', 'banana', 'loveleet', 'aabbcdd', 'stress', 'teeter']);
        const ch = word.split('');
        const items = mk(ch);
        const letters = [...new Set(ch)];
        const count: Record<string, number> = {};
        const cmax = Math.max(...letters.map((l) => ch.filter((c) => c === l).length));
        const counts = (hl?: string) => meter(letters.filter((l) => count[l]).map((l) => ({ label: `"${l}"`, value: count[l], display: `${count[l]}`, tone: l === hl ? ('compare' as const) : count[l] === 1 ? ('done' as const) : ('active' as const) })), { title: 'Counts', max: cmax });
        const s: Step[] = [step(`Find the first letter in "${word}" that appears only once. First, count everything.`, [arr(paint(items)), counts()])];
        ch.forEach((c, i) => {
          count[c] = (count[c] ?? 0) + 1;
          s.push(step(`"${c}" seen ${count[c]} time${count[c] > 1 ? 's' : ''}.`, [arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: 'active' })), counts(c)]));
        });
        for (let i = 0; i < ch.length; i++) {
          const one = count[ch[i]] === 1;
          s.push(step(one ? `"${ch[i]}" has a count of 1. It is the first unique letter, at index ${i}.` : `"${ch[i]}" appears ${count[ch[i]]} times. Skip.`, [arr(paint(items, { ...tm([range(0, i - 1), 'muted']), [i]: one ? 'found' : 'compare' })), counts(ch[i])]));
          if (one) return s;
        }
        s.push(step('No letter appears exactly once.', [arr(paint(items, {}, 'muted')), counts()]));
        return s;
      },
    },
    {
      id: 'group-anagrams',
      title: 'Group anagrams',
      summary: 'Use a key that every anagram shares, and let the map do the grouping',
      points: [
        'Anagrams use the same letters in a different order, like "tea", "eat" and "ate".',
        'Sorting a word’s letters gives the same result for all its anagrams: "aet". Use that as the map key and append each word to its group.',
        'Picking the right key is the whole trick. With it, grouping takes one pass instead of comparing every word with every other.',
      ],
      code: `function groupAnagrams(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}`,
      time: 'O(n · k log k) for words of length k',
      space: 'O(n · k)',
      random: true,
      steps: (rng) => {
        const words = shuffle(rng, ['eat', 'tea', 'tan', 'ate', 'nat', 'bat', 'tab']);
        const groups = new Map<string, Item[]>();
        const show = (hl?: string) => buckets([...groups.entries()].map(([k, items]) => ({ key: k, items: items.map((x) => ({ ...x, tone: 'visited' as const })), tone: k === hl ? ('active' as const) : undefined })), { title: 'Groups by sorted letters' });
        const list = mk(words, 'w');
        const s: Step[] = [step('Group the words that are anagrams of each other.', [arr(paint(list), { noIndex: true }), show()])];
        words.forEach((w, i) => {
          const key = [...w].sort().join('');
          const isNew = !groups.has(key);
          groups.set(key, [...(groups.get(key) ?? []), { id: 'g' + i, v: w }]);
          s.push(step(`"${w}" sorted is "${key}". ${isNew ? 'A new group.' : `Add it to the "${key}" group.`}`, [arr(paint(list, { ...tm([range(0, i - 1), 'muted']), [i]: 'active' }), { noIndex: true }), show(key)], { key }));
        });
        s.push(step(`${groups.size} groups, found in a single pass.`, [show()]));
        return s;
      },
    },
  ],
};
