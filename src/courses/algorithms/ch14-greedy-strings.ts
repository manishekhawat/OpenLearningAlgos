import { arr, mk, paint, pick, randArr, range, ri, spans, step, tm } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';
import type { Tone } from '../../theme';

export const greedyStrings: Chapter = {
  id: 'greedy-strings',
  title: 'Greedy and strings',
  blurb: 'Choices that never need to be revisited, and how to search inside text.',
  lessons: [
    {
      id: 'interval-scheduling',
      title: 'Interval scheduling',
      summary: 'Always pick the meeting that finishes earliest',
      points: [
        'You have one room and many meeting requests, each with a start and end time. Fit in as many as possible without overlaps.',
        'Sort by end time. Take the first meeting, then keep taking the next one that starts after the last chosen one ends.',
        'Finishing early leaves the most room for everything after it, so the greedy choice is never worse than any other. A greedy algorithm makes the locally best choice and never revisits it; the hard part is proving that is safe.',
      ],
      code: `function maxMeetings(meetings) {
  meetings.sort((a, b) => a.end - b.end);
  let lastEnd = -Infinity, count = 0;
  for (const m of meetings)
    if (m.start >= lastEnd) { count++; lastEnd = m.end; }
  return count;
}`,
      time: 'O(n log n)',
      space: 'O(1) after sorting',
      random: true,
      steps: (rng) => {
        const ms = Array.from({ length: 7 }, (_, i) => {
          const st = ri(rng, 0, 10);
          return { label: String.fromCharCode(65 + i), s: st, e: st + ri(rng, 2, 5) };
        }).sort((a, b) => a.e - b.e);
        const tone: Record<string, Tone> = {};
        const view = (cur?: string, t?: Tone) => spans(ms.map((m) => ({ label: m.label, s: m.s, e: m.e, tone: m.label === cur ? t : tone[m.label] })), 0, 15, { title: 'Meetings, sorted by end time' });
        let lastEnd = -1;
        let count = 0;
        const s: Step[] = [step('Fit as many meetings as possible into one room. They are listed by end time.', view())];
        for (const m of ms) {
          if (m.s >= lastEnd) {
            count++;
            s.push(step(`${m.label} starts at ${m.s}, after the last chosen meeting ends${lastEnd >= 0 ? ` at ${lastEnd}` : ''}. Take it.`, view(m.label, 'found'), { chosen: count }));
            tone[m.label] = 'done';
            lastEnd = m.e;
          } else {
            s.push(step(`${m.label} starts at ${m.s}, before ${lastEnd}. It overlaps, so skip it.`, view(m.label, 'swap'), { chosen: count }));
            tone[m.label] = 'muted';
          }
        }
        s.push(step(`${count} meetings fit. No other selection can fit more.`, view(), { chosen: count }));
        return s;
      },
    },
    {
      id: 'kadane',
      title: 'Maximum subarray',
      summary: 'Carry a running sum, and drop it the moment it turns negative',
      points: [
        'Find the stretch of neighbouring numbers, some negative, with the largest sum.',
        'Walk left to right with the best sum of a run ending here. At each number, either extend that run or start fresh from this number alone, whichever is bigger.',
        'A run that has gone negative can only drag later numbers down, so dropping it is always right. This one-pass greedy idea is known as Kadane’s algorithm.',
      ],
      code: `function maxSubarray(a) {
  let cur = a[0], best = a[0];
  for (let i = 1; i < a.length; i++) {
    cur = Math.max(a[i], cur + a[i]);
    best = Math.max(best, cur);
  }
  return best;
}`,
      time: 'O(n)',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        let a: number[];
        do a = randArr(rng, 9, -8, 8);
        while (a.filter((x) => x > 0).length < 3);
        const items = mk(a);
        let cur = a[0];
        let best = a[0];
        let start = 0;
        let bs = 0;
        let be = 0;
        const s: Step[] = [step(`Start with ${a[0]} as both the current run and the best.`, arr(paint(items, tm([0, 'active'])), { window: [0, 0] }), { cur, best })];
        for (let i = 1; i < a.length; i++) {
          const prev = cur;
          let note: string;
          if (a[i] > prev + a[i]) {
            cur = a[i];
            start = i;
            note = `The run so far is ${prev}, which only hurts. Start fresh at ${a[i]}.`;
          } else {
            cur = prev + a[i];
            note = `Extend the run: ${prev} + ${a[i]} = ${cur}.`;
          }
          if (cur > best) {
            best = cur;
            bs = start;
            be = i;
            note += ' New best.';
          }
          s.push(step(note, arr(paint(items, { ...tm([range(start, i), 'active']), [i]: 'compare' }), { window: [start, i] }), { cur, best }));
        }
        s.push(step(`The best stretch runs from ${bs} to ${be} and sums to ${best}.`, arr(paint(items, tm([range(bs, be), 'found'])), { window: [bs, be] }), { best }));
        return s;
      },
    },
    {
      id: 'pattern-search',
      title: 'Finding a pattern in text',
      summary: 'Line the pattern up at each position and compare letter by letter',
      points: [
        'To find a word inside a longer text, place the pattern under the text at position 0 and compare letters left to right. On a mismatch, slide the pattern one place right and start again.',
        'That simple method can cost O(n × m) when there are many near-misses, because it forgets everything it learned at each slide.',
        'Smarter algorithms like KMP and Boyer-Moore use the letters already matched to slide further, reaching O(n + m). The browser’s find-in-page and grep rely on ideas like these.',
      ],
      code: `function indexOf(text, pat) {
  for (let i = 0; i + pat.length <= text.length; i++) {
    let j = 0;
    while (j < pat.length && text[i + j] === pat[j]) j++;
    if (j === pat.length) return i;
  }
  return -1;
}`,
      time: 'O(n × m), O(n + m) with KMP',
      space: 'O(1)',
      random: true,
      steps: (rng) => {
        const [text, pat] = pick(rng, [
          ['abacabadab', 'abad'],
          ['aabaabaaab', 'aaab'],
          ['banananaba', 'nanab'],
          ['tictactoes', 'tactoe'],
        ]);
        const T = mk(text.split(''), 't');
        const P = mk(pat.split(''), 'p');
        const n = text.length;
        const s: Step[] = [step(`Find "${pat}" inside "${text}".`, [arr(paint(T)), arr(paint(P), { offset: 0, slots: n, noIndex: true })])];
        let comps = 0;
        for (let i = 0; i + pat.length <= n; i++) {
          let j = 0;
          while (j < pat.length && text[i + j] === pat[j]) j++;
          comps += Math.min(j + 1, pat.length);
          const ok = j === pat.length;
          const tt = { ...tm([range(i, i + j - 1), ok ? 'found' : 'done']), ...(ok ? {} : { [i + j]: 'swap' as Tone }) };
          const pt = { ...tm([range(0, j - 1), ok ? 'found' : 'done']), ...(ok ? {} : { [j]: 'swap' as Tone }) };
          s.push(
            step(
              ok ? `All ${pat.length} letters match at position ${i}. Found it after ${comps} letter comparisons.` : j ? `At position ${i}, ${j} letter${j > 1 ? 's' : ''} match, then "${text[i + j]}" ≠ "${pat[j]}". Slide one place.` : `At position ${i}, the first letter "${text[i]}" ≠ "${pat[0]}". Slide one place.`,
              [arr(paint(T, tt)), arr(paint(P, pt), { offset: i, slots: n, noIndex: true })],
              { position: i, comparisons: comps },
            ),
          );
          if (ok) return s;
        }
        s.push(step(`"${pat}" does not appear.`, [arr(paint(T, {}, 'muted'))]));
        return s;
      },
    },
  ],
};
