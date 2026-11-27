import { arr, code, step } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';
import type { Tone } from '../../theme';
import { evt, link, node, pk, res, scene, trail } from './kit';

export const communication: Chapter = {
  id: 'communication',
  title: 'Communication',
  blurb: 'How services talk: direct requests, queues that absorb bursts, events that fan out, and connections that stay open.',
  lessons: [
    {
      id: 'apis',
      title: 'APIs and HTTP',
      summary: 'A request names a resource and a verb; a response returns a status and data',
      points: [
        'Most services talk over HTTP. A request says what to do (the method: GET, POST, PUT, DELETE) to which resource (the path, like /orders/17).',
        'The response carries a status code that tells the caller how it went (200 OK, 201 Created, 404 Not Found, 500 Server Error) plus a body, usually JSON.',
        'Good APIs are predictable: nouns for resources, the right method for each action, clear status codes, and versioning so old clients keep working.',
      ],
      steps: () => {
        const sc = scene([node('c', 'Mobile app', 'phone', 0, 0.5, { w: 100 }), node('api', 'Orders API', 'server', 1, 0.5, { w: 104 })], [link('c', 'api')], 0.32);
        return [
          step('The app wants order 17. It sends GET /orders/17.', [sc({ tone: { api: 'active' }, packets: [pk('c', 'api', 'GET')], links: { 'c-api': 'active' } }), code(['GET /v1/orders/17 HTTP/1.1', 'Host: api.shop.example', 'Authorization: Bearer eyJh…'], 0, 'Request')]),
          step('The API finds it and replies 200 OK with the order as JSON.', [sc({ tone: { api: 'done', c: 'found' }, packets: [res('api', 'c', '200')], links: { 'c-api': 'done' } }), code(['HTTP/1.1 200 OK', 'Content-Type: application/json', '', '{ "id": 17, "status": "shipped", "total": 980 }'], 0, 'Response')]),
          step('Creating an order uses POST with the details in the body. Success is 201 Created.', [sc({ tone: { api: 'active' }, packets: [pk('c', 'api', 'POST'), res('api', 'c', '201')], links: { 'c-api': 'active' } }), code(['POST /v1/orders', '{ "items": [{ "sku": "tea-01", "qty": 2 }] }', '', '→ 201 Created  Location: /v1/orders/18'], 3, 'Create')]),
          step('Asking for an order that does not exist returns 404. The client can tell "missing" from "broken".', [sc({ tone: { api: 'compare', c: 'swap' }, packets: [pk('c', 'api', 'GET'), { a: 'api', b: 'c', kind: 'err', label: '404' }], links: { 'c-api': 'compare' } }), code(['GET /v1/orders/999', '→ 404 Not Found', '{ "error": "order 999 not found" }'], 1, 'Not found')]),
          step('The /v1/ in the path is a version. When the API changes shape, /v2/ can live alongside it so old apps keep working.', code(['2xx  it worked', '4xx  the caller sent something wrong', '5xx  the server failed', '', '/v1/…  old clients', '/v2/…  new shape'], 0, 'Status families')),
        ];
      },
    },
    {
      id: 'message-queues',
      title: 'Message queues',
      summary: 'Hand off slow work to a queue and let workers process it at their own pace',
      points: [
        'Some work does not need to finish before you answer the user: sending a receipt, resizing a photo, updating search. Doing it inline makes every request slow.',
        'Instead, put a message on a queue and reply immediately. Workers pull messages off the queue and process them in the background.',
        'Queues absorb bursts: if a thousand orders arrive at once, they wait in line instead of overloading the workers. If a worker crashes mid-task, the message goes back on the queue to be retried.',
      ],
      steps: () => {
        const sc = scene(
          [node('api', 'Checkout', 'server', 0, 0.5, { w: 88 }), node('q', 'Queue', 'queue', 0.5, 0.5, { w: 80 }), node('w1', 'Worker 1', 'worker', 1, 0.05, { w: 84 }), node('w2', 'Worker 2', 'worker', 1, 0.95, { w: 84 })],
          [link('api', 'q'), link('q', 'w1'), link('q', 'w2')],
          0.62,
        );
        const q: Item[] = [];
        let k = 0;
        const line = () => arr(q.map((x) => ({ ...x })), { title: 'Messages waiting', noIndex: true, slots: 8 });
        const add = (n: number) => {
          for (let i = 0; i < n; i++) q.push({ id: 'm' + k, v: `#${++k}`, tone: 'compare' });
        };
        const take = (n: number) => q.splice(0, n);
        const s: Step[] = [];
        add(1);
        s.push(step('An order is placed. Checkout puts an "email receipt" message on the queue and answers the customer at once.', [sc({ tone: { api: 'done', q: 'active' }, packets: [evt('api', 'q', 'receipt')], links: { 'api-q': 'compare' } }), line()]));
        take(1);
        s.push(step('A worker picks the message up and sends the email in the background.', [sc({ tone: { q: 'done', w1: 'active' }, packets: [evt('q', 'w1')], links: { 'q-w1': 'compare' } }), line()]));
        add(6);
        s.push(step('A sale starts. Messages arrive faster than the workers can handle them, so they wait in line.', [sc({ tone: { api: 'active', q: 'compare', w1: 'active', w2: 'active' }, packets: [evt('api', 'q'), evt('api', 'q'), evt('api', 'q')], links: { 'api-q': 'compare' } }), line()]));
        take(2);
        s.push(step('Both workers keep pulling at a steady pace. Nothing is overloaded, and checkout stays fast.', [sc({ tone: { q: 'compare', w1: 'active', w2: 'active' }, packets: [evt('q', 'w1'), evt('q', 'w2')], links: { 'q-w1': 'compare', 'q-w2': 'compare' } }), line()]));
        s.push(step('Worker 2 crashes while handling a message. It never confirmed the message, so after a timeout the queue hands it out again.', [sc({ tone: { w2: 'swap', q: 'compare' }, sub: { w2: 'crashed' } }), line()]));
        take(5);
        s.push(step('Worker 1 drains the backlog. Every message was handled at least once.', [sc({ tone: { q: 'done', w1: 'done', w2: 'muted' }, sub: { w2: 'restarting' }, packets: [evt('q', 'w1')], links: { 'q-w1': 'compare' } }), line()]));
        s.push(step('"At least once" means a message can occasionally run twice, so workers should be safe to repeat. That is idempotency, covered in Architecture.', [sc({ tone: { q: 'done', w1: 'done', w2: 'done' } }), line()]));
        return s;
      },
    },
    {
      id: 'pub-sub',
      title: 'Publish and subscribe',
      summary: 'Announce an event once; every interested service gets its own copy',
      points: [
        'With a queue, each message goes to one worker. With publish–subscribe, an event is published to a topic and every subscriber receives it.',
        'The publisher does not know who is listening. Adding a new consumer, say a fraud check, needs no change to the service that publishes.',
        'Event logs such as Kafka also keep events for a while, so a new subscriber can replay history, and a slow one can catch up at its own speed.',
      ],
      steps: () => {
        const sc = scene(
          [
            node('ord', 'Orders', 'server', 0, 0.5, { w: 82 }),
            node('t', 'order.placed', 'bell', 0.44, 0.5, { w: 108 }),
            node('mail', 'Email', 'mail', 1, 0.0, { w: 82 }),
            node('stock', 'Inventory', 'storage', 1, 0.5, { w: 90 }),
            node('ana', 'Analytics', 'chart', 1, 1.0, { w: 90 }),
            node('fraud', 'Fraud check', 'shield', 0.44, 1.0, { w: 100 }),
          ],
          [link('ord', 't'), link('t', 'mail'), link('t', 'stock'), link('t', 'ana'), link('t', 'fraud', { dashed: true })],
          0.7,
        );
        const fan = [evt('t', 'mail'), evt('t', 'stock'), evt('t', 'ana')];
        return [
          step('Orders publishes one event, "order placed", to a topic. It does not call anyone directly.', sc({ hide: ['fraud'], tone: { ord: 'active', t: 'compare' }, packets: [evt('ord', 't', 'placed')], links: { 'ord-t': 'compare' } })),
          step('Every subscriber gets its own copy: Email sends a receipt, Inventory reserves stock, Analytics counts the sale.', sc({ hide: ['fraud'], tone: { t: 'done', mail: 'active', stock: 'active', ana: 'active' }, packets: fan, links: trail(fan, 'compare') })),
          step('Analytics is slow today. That is fine: it reads at its own pace without holding anyone else up.', sc({ hide: ['fraud'], tone: { mail: 'done', stock: 'done', ana: 'compare' }, sub: { ana: '120 behind' } })),
          step('A new team adds a fraud check. It simply subscribes to the topic. Orders does not change at all.', sc({ tone: { fraud: 'active', t: 'done' }, packets: [...fan, evt('t', 'fraud')], links: { ...trail(fan, 'compare'), 't-fraud': 'compare' } })),
          step('Because the log keeps recent events, the fraud check can also replay last week’s orders to train on.', sc({ tone: { fraud: 'visited', mail: 'done', stock: 'done', ana: 'done' }, sub: { fraud: 'replaying' } })),
        ];
      },
    },
    {
      id: 'realtime',
      title: 'Real-time updates',
      summary: 'Polling, long polling and WebSockets: three ways to hear about changes',
      points: [
        'HTTP is request–response: the server cannot speak first. For chat, live scores or delivery tracking, the client needs some way to hear about changes.',
        'Polling asks every few seconds, "anything new?" Simple, but mostly wasted requests, and updates arrive late. Long polling holds each request open until there is news.',
        'A WebSocket upgrades one connection into a two-way channel that stays open, so the server pushes updates the moment they happen. It is efficient, but each open connection costs server memory, so it needs its own scaling plan.',
      ],
      steps: () => {
        const sc = scene([node('c', 'App', 'phone', 0, 0.5, { w: 76 }), node('s', 'Server', 'server', 1, 0.5, { w: 84 })], [link('c', 's')], 0.3);
        const v = (note: string, packets: ReturnType<typeof pk>[], tone: Record<string, Tone>, mode: string, wasted: number) => step(note, sc({ packets, tone, links: trail(packets) }), { mode, wasted });
        return [
          v('Polling: every 3 seconds the app asks if there is news.', [pk('c', 's', 'new?'), res('s', 'c', 'no')], { s: 'compare' }, 'polling', 1),
          v('Most answers are "no". Requests are wasted, and a message can sit up to 3 seconds before the next poll sees it.', [pk('c', 's', 'new?'), res('s', 'c', 'no'), pk('c', 's', 'new?')], { s: 'compare' }, 'polling', 3),
          v('Long polling: the server holds the request open until something happens, then answers.', [pk('c', 's', 'wait')], { s: 'compare', c: 'compare' }, 'long polling', 0),
          v('A message arrives, the held request completes at once, and the app immediately opens a new one.', [res('s', 'c', 'msg'), pk('c', 's', 'wait')], { s: 'active', c: 'found' }, 'long polling', 0),
          v('WebSocket: one handshake upgrades the connection to a two-way channel that stays open.', [pk('c', 's', 'upgrade'), res('s', 'c', '101')], { s: 'active', c: 'active' }, 'websocket', 0),
          v('Now the server pushes each update the instant it happens, and the app can send too, all on the same connection.', [res('s', 'c', 'msg'), pk('c', 's', 'typing'), res('s', 'c', 'msg')], { s: 'active', c: 'found' }, 'websocket', 0),
        ];
      },
    },
  ],
};
