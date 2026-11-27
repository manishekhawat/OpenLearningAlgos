import { code, meter, spans, step } from '../../engine/build';
import type { Chapter } from '../../engine/types';
import type { Tone } from '../../theme';
import { link, node, pk, res, scene } from './kit';

export const shipping: Chapter = {
  id: 'shipping',
  title: 'Shipping',
  blurb: 'Seeing what production is doing, and changing it without breaking it.',
  lessons: [
    {
      id: 'observability',
      title: 'Logs, metrics and traces',
      summary: 'Three ways to see inside a running system, each answering a different question',
      points: [
        'Metrics are numbers over time: requests per second, error rate, p99 latency. Cheap to keep, perfect for dashboards and alerts. They tell you that something is wrong.',
        'Logs are individual events with detail: "payment 7f3a failed: card expired". They tell you what happened to one request.',
        'Traces follow one request across every service it touches, showing how long each hop took. In a system of many services, they tell you where the time or the failure went.',
      ],
      steps: () => {
        const sc = scene(
          [node('gw', 'Gateway', 'gateway', 0, 0.5, { w: 84 }), node('or', 'Orders', 'server', 0.45, 0.0, { w: 82 }), node('inv', 'Inventory', 'storage', 0.45, 1, { w: 94 }), node('pay', 'Payments', 'server', 1, 0.5, { w: 92 })],
          [link('gw', 'or'), link('or', 'inv'), link('or', 'pay')],
          0.6,
        );
        return [
          step('An alert fires: p99 checkout latency jumped from 300 ms to 2.1 s. Metrics say something is wrong, but not where.', meter([{ label: 'p99 before', value: 300, display: '300 ms', tone: 'done' }, { label: 'p99 now', value: 2100, display: '2.1 s', tone: 'swap' }, { label: 'errors', value: 40, display: '0.4%', tone: 'compare' }], { max: 2100, title: 'Checkout metrics' })),
          step('Pull up a trace for one slow checkout. It follows the request through every service.', sc({ tone: { gw: 'active', or: 'active', inv: 'active', pay: 'active' }, packets: [pk('gw', 'or'), pk('or', 'inv'), pk('or', 'pay')], links: { 'gw-or': 'active', 'or-inv': 'active', 'or-pay': 'active' } })),
          step('The trace timeline shows each hop. Inventory and the gateway are quick; the Payments call takes 1.8 s.', spans([{ label: 'GW', s: 0, e: 2100, tone: 'visited' }, { label: 'Ord', s: 30, e: 2050, tone: 'visited' }, { label: 'Inv', s: 60, e: 140, tone: 'done' }, { label: 'Pay', s: 160, e: 1980, tone: 'swap' }], 0, 2100, { title: 'One trace (ms)' })),
          step('Logs for that trace in Payments explain why: its calls to the card network are timing out and being retried.', code(['12:04:17.210 payments trace=9c2e charge start', '12:04:17.715 payments trace=9c2e card-net timeout (500ms)', '12:04:17.930 payments trace=9c2e retry 1', '12:04:18.880 payments trace=9c2e ok after 2 retries'], 1, 'Logs for trace 9c2e')),
          step('Metrics found the problem, the trace located it, and the logs explained it. Tag every log line with the trace ID so you can jump between them.', sc({ tone: { gw: 'done', or: 'done', inv: 'done', pay: 'swap' }, sub: { pay: 'card network slow' } })),
        ];
      },
    },
    {
      id: 'safe-deploys',
      title: 'Canary releases',
      summary: 'Send a small slice of traffic to the new version, and watch before going wider',
      points: [
        'Deploying everywhere at once means a bad release hurts everyone at once.',
        'A canary release runs the new version on a few servers and sends a small share of traffic to them, say 5%. Dashboards compare the canary’s error rate and latency with the old version.',
        'If the numbers hold, widen step by step to 25%, 50%, then 100%. If they worsen, roll back, and only a sliver of users were affected.',
      ],
      steps: () => {
        const sc = scene(
          [node('lb', 'Balancer', 'lb', 0, 0.5, { w: 88 }), node('a', 'Server 1', 'server', 1, 0.0), node('b', 'Server 2', 'server', 1, 0.33), node('c', 'Server 3', 'server', 1, 0.66), node('d', 'Server 4', 'server', 1, 1)],
          ['a', 'b', 'c', 'd'].map((x) => link('lb', x)),
          0.72,
        );
        const v = (note: string, newOnes: string[], share: string, errV2: number, bad = false) => {
          const sub = Object.fromEntries(['a', 'b', 'c', 'd'].map((x) => [x, newOnes.includes(x) ? 'v2' : 'v1']));
          const tone = Object.fromEntries(['a', 'b', 'c', 'd'].map((x) => [x, newOnes.includes(x) ? (bad ? 'swap' : 'active') : 'done'])) as Record<string, Tone>;
          return step(
            note,
            [
              sc({ sub, tone, packets: newOnes.map((x) => pk('lb', x)), links: Object.fromEntries(newOnes.map((x) => [`lb-${x}`, bad ? 'swap' : 'active'])) as Record<string, Tone> }),
              meter([{ label: 'v1 errors', value: 0.2, display: '0.2%', tone: 'done' }, { label: 'v2 errors', value: errV2, display: newOnes.length ? `${errV2}%` : '–', tone: bad ? 'swap' : 'active' }], { max: 3, title: 'Error rate' }),
            ],
            { 'traffic on v2': share },
          );
        };
        return [
          v('Four servers run version 1.', [], '0%', 0),
          v('Deploy version 2 to one server and send it 5% of traffic: the canary.', ['a'], '5%', 0.2),
          v('After 15 minutes its error rate matches v1. Widen to half the servers.', ['a', 'b'], '50%', 0.2),
          v('Still healthy. Roll out to all four.', ['a', 'b', 'c', 'd'], '100%', 0.2),
          v('Next week, version 3 goes to the canary, and its error rate climbs to 2.8%.', ['a'], '5%', 2.8, true),
          v('Roll back the canary right away. Only 5% of users saw errors, for a few minutes.', [], '0%', 0),
        ];
      },
    },
    {
      id: 'feature-flags',
      title: 'Feature flags',
      summary: 'Ship code switched off, then turn it on for chosen users without a deploy',
      points: [
        'A feature flag is an if-statement whose condition lives in a config service: show the new checkout or the old one.',
        'It separates deploying code from releasing a feature. New code ships dark, then is turned on for staff, then 10% of users, then everyone, all without redeploying.',
        'If something goes wrong, flip the flag off in seconds. Remove old flags once a feature is fully launched, or the code fills up with dead branches.',
      ],
      steps: () => {
        const sc = scene([node('u', 'User', 'user', 0, 0.5, { w: 70 }), node('app', 'App', 'server', 0.5, 0.5, { w: 76 }), node('ff', 'Flag service', 'flag', 1, 0.5, { w: 104 })], [link('u', 'app'), link('app', 'ff', { dashed: true })], 0.34);
        const flag = (pct: string, on: boolean) => code([`flag "new-checkout"`, `  enabled: ${on}`, `  audience: ${pct}`], 2, 'Flag config');
        return [
          step('The new checkout is deployed, but its flag is off. Everyone still sees the old one.', [sc({ tone: { ff: 'muted' }, sub: { ff: 'off' }, packets: [pk('u', 'app'), pk('app', 'ff', 'on?'), res('ff', 'app', 'no')] }), flag('nobody', false)]),
          step('Turn it on for staff only. Employees try it in production with real data.', [sc({ tone: { ff: 'active' }, sub: { ff: 'staff' }, packets: [pk('app', 'ff', 'on?'), res('ff', 'app', 'staff')] }), flag('staff', true)]),
          step('Then 10% of users, picked by a stable hash of their ID so each person gets a consistent experience.', [sc({ tone: { ff: 'active' }, sub: { ff: '10%' } }), flag('10% of users', true)]),
          step('A bug report comes in. Flip the flag off: within seconds everyone is back on the old checkout, with no deploy.', [sc({ tone: { ff: 'swap', app: 'done' }, sub: { ff: 'off' } }), flag('nobody', false)]),
          step('After the fix ships, ramp to 100%. Once it has run cleanly for a while, delete the flag and the old code path.', [sc({ tone: { ff: 'done', app: 'found' }, sub: { ff: '100%' } }), flag('everyone', true)]),
        ];
      },
    },
  ],
};
