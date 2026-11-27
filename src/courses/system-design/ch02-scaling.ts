import { meter, step } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';
import type { Tone } from '../../theme';
import { link, node, pk, res, scene, trail } from './kit';

const lbScene = scene(
  [
    node('u1', 'User', 'user', 0, 0.05, { w: 70 }),
    node('u2', 'User', 'user', 0, 0.5, { w: 70 }),
    node('u3', 'User', 'user', 0, 0.95, { w: 70 }),
    node('lb', 'Balancer', 'lb', 0.42, 0.5, { w: 90 }),
    node('s1', 'Server A', 'server', 1, 0.05),
    node('s2', 'Server B', 'server', 1, 0.5),
    node('s3', 'Server C', 'server', 1, 0.95),
  ],
  [link('u1', 'lb'), link('u2', 'lb'), link('u3', 'lb'), link('lb', 's1'), link('lb', 's2'), link('lb', 's3')],
  0.72,
);

export const scaling: Chapter = {
  id: 'scaling',
  title: 'Scaling',
  blurb: 'Handling more users: bigger machines, more machines, and the traffic cop that spreads work between them.',
  lessons: [
    {
      id: 'vertical-horizontal',
      title: 'Bigger machine or more machines',
      summary: 'Scale up until it hurts, then scale out',
      points: [
        'Vertical scaling means buying a bigger machine: more CPU, more memory. It needs no code changes, which makes it the right first move.',
        'But it has a ceiling, the price climbs steeply near the top, and one machine is still one point of failure.',
        'Horizontal scaling adds more ordinary machines and spreads the work. There is no hard ceiling and one failure is survivable, but now you need a load balancer and servers that do not depend on remembering users.',
      ],
      steps: () => {
        const one = scene([node('u', 'Users', 'user', 0, 0.5), node('s', 'Server', 'server', 1, 0.5, { w: 100 })], [link('u', 's')], 0.4);
        const many = lbScene;
        const load = (cpu: number, tone: Tone) => meter([{ label: 'CPU busy', value: cpu, display: `${cpu}%`, tone }], { max: 100 });
        const pkts = [pk('u', 's'), pk('u', 's'), pk('u', 's')];
        return [
          step('One server handles all traffic. As users grow, it starts to strain.', [one({ tone: { s: 'compare' }, sub: { s: '4 CPU' }, packets: pkts, links: trail(pkts) }), load(85, 'compare')]),
          step('Scale up: move to a machine with 16 cores. Same code, more headroom.', [one({ tone: { s: 'done' }, sub: { s: '16 CPU' }, packets: pkts, links: trail(pkts) }), load(30, 'done')]),
          step('Growth continues. 64 cores, then 128. Each step costs more, and there is a largest machine you can buy.', [one({ tone: { s: 'compare' }, sub: { s: '128 CPU' }, packets: pkts, links: trail(pkts) }), load(80, 'compare')]),
          step('Worse, if that one machine fails, everything is down.', [one({ tone: { s: 'swap' }, sub: { s: 'down' } }), load(0, 'swap')]),
          step('Scale out instead: several ordinary servers behind a load balancer. Each handles a share.', [many({ tone: { lb: 'active', s1: 'done', s2: 'done', s3: 'done' }, packets: [pk('lb', 's1'), pk('lb', 's2'), pk('lb', 's3')], links: { 'lb-s1': 'active', 'lb-s2': 'active', 'lb-s3': 'active' } }), load(35, 'done')]),
          step('If one server fails, the others carry on. Need more capacity? Add another box.', [many({ tone: { lb: 'active', s1: 'done', s2: 'swap', s3: 'done' }, sub: { s2: 'down' }, packets: [pk('lb', 's1'), pk('lb', 's3')], links: { 'lb-s1': 'active', 'lb-s3': 'active', 'lb-s2': 'muted' } }), load(52, 'active')]),
        ];
      },
    },
    {
      id: 'load-balancers',
      title: 'Load balancers',
      summary: 'One address in front, many servers behind, and health checks to route around failures',
      points: [
        'Clients connect to a single address: the load balancer. It forwards each request to one of the servers behind it.',
        'It continually checks each server’s health with a small request. A server that stops answering is taken out of rotation until it recovers.',
        'This lets you add servers, remove them, or deploy new versions one at a time without users noticing.',
      ],
      steps: () => {
        const p1 = [pk('u1', 'lb'), pk('lb', 's1')];
        const p2 = [pk('u2', 'lb'), pk('lb', 's2')];
        const p3 = [pk('u3', 'lb'), pk('lb', 's3')];
        const hc = [pk('lb', 's1', 'ok?', 'evt'), pk('lb', 's2', 'ok?', 'evt'), pk('lb', 's3', 'ok?', 'evt')];
        return [
          step('Three users, three servers. Everyone talks to the balancer; nobody needs to know the servers exist.', lbScene({ tone: { lb: 'active' } })),
          step('The first request goes to server A.', lbScene({ tone: { lb: 'active', s1: 'active' }, packets: p1, links: trail(p1) })),
          step('The next goes to B, and the one after to C. The work is spread evenly.', lbScene({ tone: { lb: 'active', s2: 'active', s3: 'active' }, packets: [...p2, ...p3], links: trail([...p2, ...p3]) })),
          step('Every few seconds the balancer pings each server with a health check.', lbScene({ tone: { lb: 'active', s1: 'done', s2: 'done', s3: 'done' }, packets: hc, links: trail(hc, 'compare') })),
          step('Server B stops answering its health checks. The balancer marks it unhealthy.', lbScene({ tone: { lb: 'active', s1: 'done', s2: 'swap', s3: 'done' }, sub: { s2: 'no reply' }, packets: hc, links: { 'lb-s2': 'swap' } })),
          step('New requests only go to A and C. Users never see the failure.', lbScene({ tone: { lb: 'active', s1: 'active', s2: 'muted', s3: 'active' }, sub: { s2: 'out' }, packets: [...p1, pk('u2', 'lb'), pk('lb', 's3')], links: { ...trail(p1), 'u2-lb': 'active', 'lb-s3': 'active', 'lb-s2': 'muted' } })),
          step('Once B passes its checks again, it rejoins the rotation.', lbScene({ tone: { lb: 'active', s1: 'done', s2: 'done', s3: 'done' }, sub: { s2: 'back' } })),
        ];
      },
    },
    {
      id: 'balancing-strategies',
      title: 'Picking a server',
      summary: 'Round robin, least connections, or hashing: three ways to choose',
      points: [
        'Round robin hands requests to servers in turn: A, B, C, A, B, C. Simple and fair when every request costs about the same.',
        'Least connections sends each request to the server with the fewest open requests. It adapts when some requests are slow, like uploads or reports.',
        'Hashing picks the server from something in the request, like the user ID, so the same user always lands on the same server. Useful when servers keep per-user caches.',
      ],
      steps: () => {
        const sub = (a: number, b: number, c: number) => ({ s1: `${a} open`, s2: `${b} open`, s3: `${c} open` });
        const to = (s: string, u = 'u2') => [pk(u, 'lb'), pk('lb', s)];
        const s: Step[] = [];
        s.push(step('Round robin: requests go to A, then B, then C, then back to A.', lbScene({ tone: { lb: 'active', s1: 'active' }, sub: sub(1, 0, 0), packets: to('s1'), links: trail(to('s1')) }), { rule: 'round robin' }));
        s.push(step('B next, regardless of how busy it is.', lbScene({ tone: { lb: 'active', s2: 'active' }, sub: sub(1, 1, 0), packets: to('s2'), links: trail(to('s2')) }), { rule: 'round robin' }));
        s.push(step('Then C. Even spread, but it ignores the fact that A is still stuck on a slow upload.', lbScene({ tone: { lb: 'active', s3: 'active', s1: 'compare' }, sub: sub(1, 0, 1), packets: to('s3'), links: trail(to('s3')) }), { rule: 'round robin' }));
        s.push(step('Least connections: A has 4 requests open, B has 1, C has 2. The new request goes to B.', lbScene({ tone: { lb: 'active', s2: 'active', s1: 'compare' }, sub: sub(4, 2, 2), packets: to('s2'), links: trail(to('s2')) }), { rule: 'least connections' }));
        s.push(step('Next, B and C are tied at 2, while A is still busy. Pick C.', lbScene({ tone: { lb: 'active', s3: 'active', s1: 'compare' }, sub: sub(4, 2, 3), packets: to('s3'), links: trail(to('s3')) }), { rule: 'least connections' }));
        s.push(step('Hashing: user 1’s ID always hashes to server A, so their cached data is waiting there.', lbScene({ tone: { lb: 'active', s1: 'active', u1: 'visited' }, sub: { s1: 'user 1', s2: 'user 2', s3: 'user 3' }, packets: to('s1', 'u1'), links: trail(to('s1', 'u1')) }), { rule: 'hash(user id)' }));
        s.push(step('User 3 always lands on C. The catch: if a server is added or removed, plain hashing reshuffles almost everyone. Consistent hashing, later in the course, fixes that.', lbScene({ tone: { lb: 'active', s3: 'active', u3: 'visited' }, sub: { s1: 'user 1', s2: 'user 2', s3: 'user 3' }, packets: to('s3', 'u3'), links: trail(to('s3', 'u3')) }), { rule: 'hash(user id)' }));
        return s;
      },
    },
    {
      id: 'stateless-services',
      title: 'Stateless servers',
      summary: 'Keep user state out of the server, so any server can answer any request',
      points: [
        'If a server keeps a user’s session, like their login or cart, in its own memory, that user must always return to the same server.',
        'With a load balancer in front, the next request may land elsewhere, and the user suddenly looks logged out. If that server restarts, the session is gone for good.',
        'The fix is to keep servers stateless: store sessions in a shared, fast store such as a cache cluster, and let every server look them up there. Then servers become interchangeable.',
      ],
      steps: () => {
        const sc = scene(
          [
            node('u', 'You', 'user', 0, 0.5, { w: 70 }),
            node('lb', 'Balancer', 'lb', 0.38, 0.5, { w: 86 }),
            node('a', 'Server A', 'server', 0.78, 0.05),
            node('b', 'Server B', 'server', 0.78, 0.95),
            node('st', 'Session store', 'cache', 0.78, 0.5, { w: 108 }),
          ],
          [link('u', 'lb'), link('lb', 'a'), link('lb', 'b'), link('a', 'st', { dashed: true }), link('b', 'st', { dashed: true })],
          0.72,
        );
        const toA = [pk('u', 'lb', 'login'), pk('lb', 'a')];
        const toB = [pk('u', 'lb', 'cart'), pk('lb', 'b')];
        return [
          step('You log in. The request lands on server A, which remembers your session in its own memory.', sc({ hide: ['st'], tone: { a: 'active' }, sub: { a: 'session: you' }, packets: toA, links: trail(toA) })),
          step('Your next request, viewing the cart, goes to server B. B has never heard of you.', sc({ hide: ['st'], tone: { b: 'swap' }, sub: { a: 'session: you', b: 'who?' }, packets: toB, links: trail(toB) })),
          step('You are bounced back to the login page. And if A restarts, every session it held is lost.', sc({ hide: ['st'], tone: { a: 'swap', b: 'swap', u: 'swap' }, sub: { a: 'restarted' } })),
          step('Move sessions into a shared store. Servers keep nothing between requests.', sc({ tone: { st: 'active' }, sub: { st: 'you: logged in' } })),
          step('Now any server can handle you. B looks up your session in the store and carries on.', sc({ tone: { b: 'active', st: 'done' }, sub: { st: 'you: logged in' }, packets: [...toB, pk('b', 'st', 'get')], links: trail([...toB, pk('b', 'st')]) })),
          step('Servers are now interchangeable: add them, remove them or restart them freely.', sc({ tone: { a: 'done', b: 'done', st: 'done' }, sub: { st: 'you: logged in' } })),
        ];
      },
    },
    {
      id: 'autoscaling',
      title: 'Autoscaling',
      summary: 'Add servers when load rises, remove them when it falls',
      points: [
        'Traffic is uneven: busy evenings, quiet nights, sudden spikes. Paying for peak capacity all day wastes money.',
        'An autoscaler watches a metric such as average CPU. Above a target, say 70%, it starts new servers; well below it, it removes some.',
        'New servers take a minute or two to boot, so scale a little early, keep a minimum number running, and make sure servers are stateless so they can come and go.',
      ],
      steps: () => {
        const sc = scene(
          [node('lb', 'Balancer', 'lb', 0, 0.5, { w: 88 }), ...['s1', 's2', 's3', 's4'].map((id, i) => node(id, `Server ${i + 1}`, 'server', 1, [0.0, 0.33, 0.66, 1][i]))],
          ['s1', 's2', 's3', 's4'].map((s) => link('lb', s)),
          0.72,
        );
        const view = (n: number, cpu: number, note: string, booting = false) => {
          const hide = ['s1', 's2', 's3', 's4'].slice(n);
          const ids = ['s1', 's2', 's3', 's4'].slice(0, n);
          const tone = cpu > 70 ? 'compare' : 'done';
          return step(
            note,
            [
              sc({ hide, tone: Object.fromEntries(ids.map((id, i) => [id, booting && i === n - 1 ? 'visited' : tone])) as Record<string, Tone>, sub: Object.fromEntries(ids.map((id, i) => [id, booting && i === n - 1 ? 'booting' : `${cpu}% CPU`])), packets: ids.filter((_, i) => !(booting && i === n - 1)).map((id) => pk('lb', id)) }),
              meter([{ label: 'avg CPU', value: cpu, display: `${cpu}%`, tone: cpu > 70 ? 'swap' : 'done' }, { label: 'target', value: 70, display: '70%', tone: 'muted' }], { max: 100 }),
            ],
            { servers: n },
          );
        };
        return [
          view(2, 45, 'Two servers, comfortably below the 70% CPU target.'),
          view(2, 88, 'Evening traffic arrives. Average CPU jumps to 88%, above target.'),
          view(3, 88, 'The autoscaler launches a third server. It takes a minute to boot.', true),
          view(3, 59, 'The new server joins the balancer and load drops back to 59%.'),
          view(4, 76, 'A spike pushes it over again, so a fourth server starts.', true),
          view(4, 52, 'Four servers share the peak.'),
          view(2, 40, 'Late at night traffic falls. The autoscaler drains and removes two servers to save money.'),
        ];
      },
    },
  ],
};
