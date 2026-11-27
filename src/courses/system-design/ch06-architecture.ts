import { buckets, step } from '../../engine/build';
import type { Chapter, Step } from '../../engine/types';
import { err, evt, link, node, pk, res, scene, trail } from './kit';

export const architecture: Chapter = {
  id: 'architecture',
  title: 'Architecture',
  blurb: 'How to split a system into pieces, route traffic between them, and keep multi-step work correct.',
  lessons: [
    {
      id: 'monolith-microservices',
      title: 'Monolith or microservices',
      summary: 'One deployable app, or many small services that talk over the network',
      points: [
        'A monolith is one codebase deployed as one app. Calls between parts are plain function calls: fast, simple to test, easy to change together. Most products should start here.',
        'Microservices split the system into independently deployed services, each owning its data. Teams can ship and scale their part on their own.',
        'The price is distributed-systems complexity: network calls that fail, data spread across services, and harder debugging. Split when team size or scaling needs force it, not before.',
      ],
      steps: () => {
        const mono = scene([node('u', 'Users', 'user', 0, 0.5, { w: 76 }), node('m', 'Shop app', 'server', 0.55, 0.5, { w: 110, sub: 'users · cart · pay' }), node('db', 'One DB', 'db', 1, 0.5, { w: 82 })], [link('u', 'm'), link('m', 'db')], 0.34);
        const micro = scene(
          [
            node('u', 'Users', 'user', 0, 0.5, { w: 70 }),
            node('gw', 'Gateway', 'gateway', 0.3, 0.5, { w: 86 }),
            node('us', 'Users', 'server', 0.68, 0.0, { w: 76 }),
            node('ca', 'Cart', 'server', 0.68, 0.5, { w: 76 }),
            node('pa', 'Payments', 'server', 0.68, 1, { w: 90 }),
            node('d1', 'DB', 'db', 1, 0.0, { w: 54 }),
            node('d2', 'DB', 'db', 1, 0.5, { w: 54 }),
            node('d3', 'DB', 'db', 1, 1, { w: 54 }),
          ],
          [link('u', 'gw'), link('gw', 'us'), link('gw', 'ca'), link('gw', 'pa'), link('us', 'd1'), link('ca', 'd2'), link('pa', 'd3'), link('ca', 'pa', { dashed: true })],
          0.72,
        );
        return [
          step('A monolith: one app holds every feature and shares one database.', mono({ tone: { m: 'active' }, packets: [pk('u', 'm'), pk('m', 'db')], links: { 'u-m': 'active', 'm-db': 'active' } })),
          step('It is simple to build, test and deploy. A change touching cart and payments is one commit and one release.', mono({ tone: { m: 'done', db: 'done' } })),
          step('As the company grows, forty engineers share one codebase and one release train. A bug in payments blocks everyone’s deploy.', mono({ tone: { m: 'swap' }, sub: { m: '40 devs · 1 deploy' } })),
          step('Microservices: each feature is its own service with its own database, behind a gateway.', micro({ tone: { gw: 'active', us: 'done', ca: 'done', pa: 'done' } })),
          step('Teams deploy and scale independently. Cart can run ten copies during a sale without touching Payments.', micro({ tone: { ca: 'active' }, sub: { ca: '×10' }, packets: [pk('u', 'gw'), pk('gw', 'ca')], links: { 'u-gw': 'active', 'gw-ca': 'active' } })),
          step('But checkout now spans a network call from Cart to Payments, which can be slow or fail, and no single database transaction covers both.', micro({ tone: { ca: 'compare', pa: 'swap' }, packets: [pk('ca', 'pa', 'charge'), err('pa', 'ca', 'timeout')], links: { 'ca-pa': 'swap' } })),
        ];
      },
    },
    {
      id: 'api-gateway',
      title: 'API gateway',
      summary: 'One front door that checks, limits and routes every request',
      points: [
        'With many services, clients should not need to know them all. An API gateway is the single entry point: it routes each request to the right service by path.',
        'It is also the natural place for shared concerns: checking authentication, applying rate limits, logging, and translating between public and internal APIs.',
        'Keep business logic out of it. A gateway that grows feature code becomes a new monolith in the middle of everything.',
      ],
      steps: () => {
        const sc = scene(
          [
            node('c', 'App', 'phone', 0, 0.5, { w: 66 }),
            node('gw', 'Gateway', 'gateway', 0.38, 0.5, { w: 88 }),
            node('a', 'Accounts', 'server', 1, 0.0, { w: 90 }),
            node('o', 'Orders', 'server', 1, 0.5, { w: 82 }),
            node('s', 'Search', 'search', 1, 1, { w: 82 }),
          ],
          [link('c', 'gw'), link('gw', 'a'), link('gw', 'o'), link('gw', 's')],
          0.66,
        );
        return [
          step('The app knows one address. The gateway sits in front of every service.', sc({ tone: { gw: 'active' } })),
          step('GET /orders/17 arrives. The gateway first checks the token: is this a signed-in user?', sc({ tone: { gw: 'compare' }, sub: { gw: 'auth ✓' }, packets: [pk('c', 'gw', '/orders')], links: { 'c-gw': 'active' } })),
          step('Then it checks the rate limit for this user, and routes by path to the Orders service.', sc({ tone: { gw: 'done', o: 'active' }, sub: { gw: 'route' }, packets: [pk('gw', 'o', '/orders')], links: { 'gw-o': 'active' } })),
          step('/search/tea goes to Search instead. Services never deal with tokens or limits themselves.', sc({ tone: { gw: 'done', s: 'active' }, packets: [pk('c', 'gw', '/search'), pk('gw', 's')], links: { 'c-gw': 'active', 'gw-s': 'active' } })),
          step('A request without a valid token stops at the gateway with 401. Internal services never see it.', sc({ tone: { gw: 'swap' }, sub: { gw: 'auth ✗' }, packets: [pk('c', 'gw', '/orders'), err('gw', 'c', '401')], links: { 'c-gw': 'swap' } })),
        ];
      },
    },
    {
      id: 'sagas',
      title: 'Sagas: multi-step work across services',
      summary: 'Run each step locally, and undo the earlier steps if a later one fails',
      points: [
        'Placing an order may touch Orders, Payments and Inventory, each with its own database. One transaction cannot cover all three.',
        'A saga breaks the work into local steps, each committed on its own. Every step has a compensating action that undoes it.',
        'If a later step fails, the saga runs the compensations for the earlier steps in reverse: refund the payment, cancel the order. The system ends up consistent, just not instantly.',
      ],
      steps: () => {
        const sc = scene(
          [node('or', 'Orders', 'server', 0, 0.5, { w: 84 }), node('pay', 'Payments', 'server', 0.5, 0.0, { w: 92 }), node('inv', 'Inventory', 'storage', 0.5, 1, { w: 96 }), node('ship', 'Shipping', 'globe', 1, 0.5, { w: 88 })],
          [link('or', 'pay'), link('pay', 'inv'), link('inv', 'ship')],
          0.62,
        );
        const log = (items: string[]) => buckets([{ key: 'saga', items: items.map((v, i) => ({ id: 'l' + i, v, tone: v.startsWith('undo') ? ('swap' as const) : ('done' as const) })) }], { title: 'Saga log' });
        const s: Step[] = [];
        const done: string[] = [];
        done.push('order');
        s.push(step('Step 1: Orders creates the order as "pending" in its own database.', [sc({ tone: { or: 'active' }, sub: { or: 'pending' } }), log(done)]));
        done.push('charge');
        s.push(step('Step 2: Payments charges the card.', [sc({ tone: { or: 'done', pay: 'active' }, sub: { or: 'pending', pay: '₹980 charged' }, packets: [evt('or', 'pay', 'charge')], links: { 'or-pay': 'compare' } }), log(done)]));
        s.push(step('Step 3: Inventory tries to reserve the item, but it has just sold out. This step fails.', [sc({ tone: { or: 'done', pay: 'done', inv: 'swap' }, sub: { or: 'pending', pay: '₹980 charged', inv: 'out of stock' }, packets: [evt('pay', 'inv', 'reserve'), err('inv', 'pay', 'fail')], links: { 'pay-inv': 'swap' } }), log(done)]));
        done.push('undo charge');
        s.push(step('Run compensations backwards. First, Payments refunds the charge.', [sc({ tone: { or: 'done', pay: 'swap', inv: 'muted' }, sub: { or: 'pending', pay: 'refunded' }, packets: [evt('inv', 'pay', 'refund')], links: { 'pay-inv': 'compare' } }), log(done)]));
        done.push('undo order');
        s.push(step('Then Orders marks the order as cancelled and tells the customer.', [sc({ tone: { or: 'swap', pay: 'done', inv: 'muted' }, sub: { or: 'cancelled', pay: 'refunded' }, packets: [evt('pay', 'or', 'cancel')], links: { 'or-pay': 'compare' } }), log(done)]));
        s.push(step('Every service is consistent again. Shipping was never involved. For a moment the order was "pending", which the app must be able to show.', [sc({ tone: { or: 'done', pay: 'done', inv: 'done' }, sub: { or: 'cancelled', pay: 'refunded' } }), log(done)]));
        return s;
      },
    },
    {
      id: 'idempotency',
      title: 'Idempotency',
      summary: 'Make repeated requests safe, so a retry never charges twice',
      points: [
        'Networks drop responses. The client cannot tell whether the request failed or only the answer was lost, so it retries. If the first attempt actually worked, the work happens twice.',
        'An operation is idempotent when doing it twice has the same effect as doing it once. Setting a value is naturally idempotent; "charge ₹980" is not.',
        'The fix is an idempotency key: the client sends a unique ID with the request. The server records the result under that key, and if the same key arrives again it returns the stored result instead of repeating the work.',
      ],
      steps: () => {
        const sc = scene([node('c', 'App', 'phone', 0, 0.5, { w: 66 }), node('p', 'Payments', 'server', 0.55, 0.5, { w: 92 }), node('k', 'Key store', 'key', 1, 0.5, { w: 90 })], [link('c', 'p'), link('p', 'k')], 0.34);
        return [
          step('Without a key: the app asks to charge ₹980. Payments charges the card…', sc({ hide: ['k'], tone: { p: 'active' }, sub: { p: '1 charge' }, packets: [pk('c', 'p', 'charge')], links: { 'c-p': 'active' } })),
          step('…but the response is lost on the way back. The app sees a timeout.', sc({ hide: ['k'], tone: { p: 'done', c: 'swap' }, sub: { p: '1 charge' }, packets: [err('p', 'c', 'lost')], links: { 'c-p': 'swap' } })),
          step('It retries, and the customer is charged twice.', sc({ hide: ['k'], tone: { p: 'swap', c: 'compare' }, sub: { p: '2 charges' }, packets: [pk('c', 'p', 'charge')], links: { 'c-p': 'swap' } })),
          step('With a key: the app generates key 7f3a once and sends it with the charge. Payments records the key with the result.', sc({ tone: { p: 'active', k: 'done' }, sub: { p: '1 charge', k: '7f3a → ok' }, packets: [pk('c', 'p', '7f3a'), pk('p', 'k', 'save')], links: trail([pk('c', 'p'), pk('p', 'k')]) })),
          step('The response is lost again, and the app retries with the same key.', sc({ tone: { p: 'compare', k: 'done' }, sub: { p: '1 charge', k: '7f3a → ok' }, packets: [pk('c', 'p', '7f3a')], links: { 'c-p': 'active' } })),
          step('Payments finds 7f3a already done and returns the stored result. One charge, however many retries.', sc({ tone: { p: 'found', k: 'found', c: 'done' }, sub: { p: '1 charge', k: '7f3a → ok' }, packets: [pk('p', 'k', 'seen?'), res('k', 'p', 'yes'), res('p', 'c', 'ok')], links: { 'p-k': 'done', 'c-p': 'done' } })),
        ];
      },
    },
  ],
};
