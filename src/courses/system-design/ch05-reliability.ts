import { arr, spans, step } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';
import type { Tone } from '../../theme';
import { err, link, node, pk, res, scene } from './kit';

const callee = scene([node('a', 'Checkout', 'server', 0, 0.5, { w: 90 }), node('b', 'Payments', 'server', 1, 0.5, { w: 92 })], [link('a', 'b')], 0.3);

export const reliability: Chapter = {
  id: 'reliability',
  title: 'Reliability',
  blurb: 'Things will fail. Timeouts, retries, breakers, limits and spare capacity keep one failure from becoming an outage.',
  lessons: [
    {
      id: 'timeouts-retries',
      title: 'Timeouts and retries',
      summary: 'Give up on slow calls, and retry with growing, randomised pauses',
      points: [
        'Every call to another service needs a timeout. Without one, a stuck dependency ties up your threads until your own service stops responding too.',
        'Many failures are brief, so retrying often works. But retrying instantly, from thousands of clients at once, hammers a struggling service back down.',
        'Exponential backoff waits longer after each failure (100 ms, 200 ms, 400 ms…), and jitter adds randomness so clients do not retry in lockstep. Cap the number of attempts.',
      ],
      steps: () => {
        const tries: { label: string; s: number; e: number; tone?: Tone }[] = [];
        const tl = () => spans(tries.map((t) => ({ ...t })), 0, 1600, { title: 'Attempts over time (ms)' });
        const s: Step[] = [];
        s.push(step('Checkout calls Payments with a 300 ms timeout.', [callee({ packets: [pk('a', 'b', 'charge')], links: { 'a-b': 'active' }, tone: { b: 'compare' } }), tl()]));
        tries.push({ label: '#1', s: 0, e: 300, tone: 'swap' });
        s.push(step('No answer within 300 ms. Instead of waiting forever, give up on this attempt.', [callee({ tone: { b: 'swap', a: 'compare' }, sub: { b: 'slow' } }), tl()], { attempt: 1 }));
        tries.push({ label: 'wait', s: 300, e: 420, tone: 'muted' }, { label: '#2', s: 420, e: 720, tone: 'swap' });
        s.push(step('Wait about 100 ms plus a little random jitter, then retry. Still failing.', [callee({ tone: { b: 'swap' }, packets: [pk('a', 'b', 'retry')], links: { 'a-b': 'swap' } }), tl()], { attempt: 2, backoff: '≈120 ms' }));
        tries.push({ label: 'wait', s: 720, e: 950, tone: 'muted' }, { label: '#3', s: 950, e: 1060, tone: 'done' });
        s.push(step('Double the wait to about 200 ms, then try again. Payments has recovered and answers.', [callee({ tone: { b: 'done', a: 'found' }, packets: [pk('a', 'b', 'retry'), res('b', 'a', 'ok')], links: { 'a-b': 'done' } }), tl()], { attempt: 3, backoff: '≈230 ms' }));
        s.push(step('Why the jitter? If a thousand clients all failed at the same moment, identical backoff would make them all retry at the same moment too. Randomness spreads them out.', [callee({ tone: { b: 'done' } }), tl()]));
        s.push(step('Retry only failures that might succeed later (timeouts, 503s), never "card declined". And make sure the call is safe to repeat.', [callee({ tone: { a: 'done', b: 'done' } }), tl()]));
        return s;
      },
    },
    {
      id: 'circuit-breakers',
      title: 'Circuit breakers',
      summary: 'Stop calling a service that keeps failing, then test it again gently',
      points: [
        'When a dependency is down, retries just add load and make callers wait. A circuit breaker notices repeated failures and stops calling for a while.',
        'Closed: calls flow normally while failures are counted. Open: after too many failures, calls fail immediately without touching the dependency, perhaps with a fallback answer.',
        'Half-open: after a cool-down, let one trial call through. Success closes the breaker; failure opens it again.',
      ],
      steps: () => {
        const sc = scene(
          [node('a', 'Product page', 'server', 0, 0.5, { w: 108 }), node('cb', 'Breaker', 'flag', 0.5, 0.5, { w: 84 }), node('b', 'Reviews', 'server', 1, 0.5, { w: 88 })],
          [link('a', 'cb'), link('cb', 'b')],
          0.3,
        );
        const v = (note: string, state: string, fails: number, opts: Parameters<typeof sc>[0]) => step(note, sc(opts), { state, failures: `${fails}/3` });
        return [
          v('The breaker is closed: calls to Reviews pass straight through.', 'closed', 0, { tone: { cb: 'done', b: 'done' }, sub: { cb: 'closed' }, packets: [pk('a', 'cb'), pk('cb', 'b'), res('b', 'cb'), res('cb', 'a')], links: { 'a-cb': 'active', 'cb-b': 'active' } }),
          v('Reviews starts timing out. The breaker counts each failure.', 'closed', 2, { tone: { cb: 'compare', b: 'swap' }, sub: { cb: 'closed', b: 'timing out' }, packets: [pk('a', 'cb'), pk('cb', 'b'), err('b', 'cb', 'timeout')], links: { 'cb-b': 'swap' } }),
          v('A third failure trips it. The breaker opens.', 'open', 3, { tone: { cb: 'swap', b: 'swap' }, sub: { cb: 'open', b: 'down' } }),
          v('Now calls fail instantly at the breaker. The page shows "reviews unavailable" right away instead of hanging, and Reviews gets room to recover.', 'open', 3, { tone: { cb: 'swap', a: 'done', b: 'muted' }, sub: { cb: 'open' }, packets: [pk('a', 'cb'), err('cb', 'a', 'fallback')], links: { 'a-cb': 'compare', 'cb-b': 'muted' } }),
          v('After 30 seconds the breaker goes half-open and lets a single trial call through.', 'half-open', 3, { tone: { cb: 'compare', b: 'compare' }, sub: { cb: 'half-open' }, packets: [pk('cb', 'b', 'trial')], links: { 'cb-b': 'compare' } }),
          v('It succeeds, so the breaker closes and normal traffic resumes.', 'closed', 0, { tone: { cb: 'done', b: 'done' }, sub: { cb: 'closed' }, packets: [pk('a', 'cb'), pk('cb', 'b'), res('b', 'cb'), res('cb', 'a')], links: { 'a-cb': 'active', 'cb-b': 'active' } }),
        ];
      },
    },
    {
      id: 'rate-limiting',
      title: 'Rate limiting',
      summary: 'A token bucket allows short bursts but caps the average rate',
      points: [
        'A rate limit protects a service from any one client, whether a buggy script or an attacker, using up all its capacity.',
        'The token bucket is the classic method. Each client has a bucket of tokens that refills at a steady rate. Each request spends one token; with no tokens left, the request is rejected with 429 Too Many Requests.',
        'The bucket size sets how big a burst is allowed, and the refill rate sets the long-run average.',
      ],
      steps: () => {
        const cap = 5;
        let tokens = 5;
        let k = 0;
        const bucket = (spend = 0, tone: Tone = 'done') =>
          arr(
            Array.from({ length: cap }, (_, i): Item => ({ id: 't' + i, v: i < tokens ? '●' : '·', tone: i < tokens ? (i >= tokens - spend ? 'compare' : tone) : 'muted' })),
            { title: `Token bucket: holds ${cap}, refills 1 per second`, noIndex: true },
          );
        const sc = scene([node('c', 'Client', 'client', 0, 0.5, { w: 80 }), node('rl', 'Limiter', 'shield', 0.5, 0.5, { w: 84 }), node('api', 'API', 'server', 1, 0.5, { w: 72 })], [link('c', 'rl'), link('rl', 'api')], 0.3);
        const s: Step[] = [step('A client starts with a full bucket of 5 tokens.', [sc({}), bucket()], { tokens })];
        for (let i = 0; i < 3; i++) {
          s.push(step(`A request arrives and spends a token. Allowed.`, [sc({ tone: { rl: 'done', api: 'active' }, packets: [pk('c', 'rl'), pk('rl', 'api')], links: { 'c-rl': 'active', 'rl-api': 'active' } }), bucket(1)], { tokens: tokens - 1 }));
          tokens--;
          k++;
        }
        s.push(step('A burst of 4 more requests at once. Two tokens are left, so two get through.', [sc({ tone: { rl: 'compare' }, packets: [pk('c', 'rl'), pk('rl', 'api'), pk('c', 'rl'), pk('rl', 'api')], links: { 'c-rl': 'active', 'rl-api': 'active' } }), bucket(2)], { tokens }));
        tokens = 0;
        s.push(step('The other two find an empty bucket and are rejected with 429 Too Many Requests.', [sc({ tone: { rl: 'swap' }, packets: [pk('c', 'rl'), err('rl', 'c', '429')], links: { 'c-rl': 'swap' } }), bucket()], { tokens }));
        tokens = 2;
        s.push(step('Two seconds pass. The bucket refills by one token per second.', [sc({ tone: { rl: 'done' } }), bucket(0, 'active')], { tokens }));
        s.push(step('The client can burst up to 5 at once, but over time it can never average more than 1 request per second.', [sc({ tone: { rl: 'done', api: 'done' } }), bucket()], { tokens, served: k + 2 }));
        return s;
      },
    },
    {
      id: 'redundancy-failover',
      title: 'Redundancy and failover',
      summary: 'Run spares in separate places, and switch over automatically',
      points: [
        'Any single machine, rack or even datacentre can fail. Redundancy means having more than one of everything that matters, placed so they do not fail together.',
        'Cloud regions are split into availability zones: separate buildings with their own power and network. Spreading servers across zones survives a whole building going dark.',
        'Failover must be automatic. Health checks detect the failure, traffic shifts to the healthy zone, and a standby database is promoted. Then practise it, because untested failover often fails.',
      ],
      steps: () => {
        const sc = scene(
          [
            node('lb', 'Balancer', 'lb', 0.5, 0, { w: 90 }),
            node('a1', 'Server', 'server', 0.12, 0.45, { w: 76 }),
            node('a2', 'Primary DB', 'db', 0.12, 1, { w: 100 }),
            node('b1', 'Server', 'server', 0.88, 0.45, { w: 76 }),
            node('b2', 'Standby DB', 'db', 0.88, 1, { w: 100 }),
          ],
          [link('lb', 'a1'), link('lb', 'b1'), link('a1', 'a2'), link('b1', 'a2'), link('a2', 'b2', { dashed: true, label: 'copy' })],
          0.72,
        );
        return [
          step('Two availability zones, left and right. Each has servers; the primary database is on the left with a standby copy on the right.', sc({ sub: { a1: 'zone A', b1: 'zone B' }, tone: { a2: 'active', b2: 'visited' }, packets: [pk('a2', 'b2', 'copy', 'evt')] })),
          step('Traffic is spread across both zones. Both sets of servers use the primary database.', sc({ sub: { a1: 'zone A', b1: 'zone B' }, tone: { a1: 'active', b1: 'active', a2: 'active' }, packets: [pk('lb', 'a1'), pk('lb', 'b1'), pk('b1', 'a2')], links: { 'lb-a1': 'active', 'lb-b1': 'active', 'b1-a2': 'active' } })),
          step('Zone A loses power. Its server and the primary database disappear at once.', sc({ sub: { a1: 'zone A down', b1: 'zone B' }, tone: { a1: 'swap', a2: 'swap' } })),
          step('Health checks fail, so the balancer stops sending traffic to zone A.', sc({ sub: { a1: 'out', b1: 'zone B' }, tone: { a1: 'muted', a2: 'swap', b1: 'active' }, packets: [pk('lb', 'b1')], links: { 'lb-b1': 'active', 'lb-a1': 'muted' } })),
          step('The standby database is promoted to primary. Writes resume after a short blip.', sc({ hide: [], sub: { a1: 'out', b1: 'zone B' }, label: { b2: 'New primary' }, tone: { a1: 'muted', a2: 'muted', b1: 'active', b2: 'found' }, addLinks: [link('b1', 'b2')], packets: [pk('lb', 'b1'), pk('b1', 'b2')], links: { 'lb-b1': 'active', 'b1-b2': 'active', 'b1-a2': 'muted' } })),
          step('Users saw a few seconds of errors at most. Zone B must now handle everything, so each zone should be sized to carry the full load alone.', sc({ sub: { a1: 'out', b1: '100% load' }, label: { b2: 'New primary' }, tone: { a1: 'muted', a2: 'muted', b1: 'compare', b2: 'done' }, addLinks: [link('b1', 'b2')] })),
        ];
      },
    },
  ],
};

