import { arr, buckets, meter, step } from '../../engine/build';
import type { Chapter } from '../../engine/types';
import { evt, fmt, link, node, pk, res, scene } from './kit';

export const caseStudies: Chapter = {
  id: 'case-studies',
  title: 'Case studies',
  blurb: 'Put the pieces together on three classic designs.',
  lessons: [
    {
      id: 'url-shortener',
      title: 'Design a URL shortener',
      summary: 'Tiny writes, huge reads: an ID generator, a key–value store and a cache',
      points: [
        'Requirements first: turn a long URL into a short code, redirect anyone who visits the code, and handle far more reads than writes, maybe 100 reads per write.',
        'For the code, take a unique number from an ID generator and write it in base 62 (a–z, A–Z, 0–9). Seven characters give 62⁷, about 3.5 trillion codes.',
        'Reads dominate, so put a cache in front of the key–value store. Popular links are served from memory, and the redirect is a single lookup.',
      ],
      steps: () => {
        const sc = scene(
          [
            node('u', 'User', 'user', 0, 0.5, { w: 66 }),
            node('api', 'Shortener', 'server', 0.36, 0.5, { w: 96 }),
            node('id', 'ID generator', 'key', 0.36, 0.0, { w: 108 }),
            node('c', 'Cache', 'cache', 1, 0.0, { w: 78 }),
            node('kv', 'Link store', 'db', 1, 1, { w: 96 }),
          ],
          [link('u', 'api'), link('api', 'id'), link('api', 'c'), link('api', 'kv')],
          0.66,
        );
        const wps = 1e8 / 30 / 1e5;
        const rps = wps * 100;
        return [
          step(`Napkin math: 100 million new links a month is about ${fmt(wps)} writes per second; at 100 reads per write, about ${fmt(rps)} reads per second.`, meter([{ label: 'writes/s', value: wps, display: `≈ ${fmt(wps)}`, tone: 'active' }, { label: 'reads/s', value: rps, display: `≈ ${fmt(rps)}`, tone: 'compare' }], { max: rps })),
          step('Shorten: the service asks the ID generator for the next unique number.', sc({ tone: { api: 'active', id: 'active' }, packets: [pk('u', 'api', 'long url'), pk('api', 'id', 'next'), res('id', 'api', '125')], links: { 'u-api': 'active', 'api-id': 'active' } })),
          step('125 in base 62 is "21". Store "21 → long URL" and return the short link.', [sc({ tone: { api: 'done', kv: 'active' }, sub: { kv: '21 → long url' }, packets: [pk('api', 'kv', 'save'), res('api', 'u', 'sho.rt/21')], links: { 'api-kv': 'active', 'u-api': 'done' } }), arr([{ id: 'a', v: 125 }, { id: 'b', v: '→' }, { id: 'c', v: '2', tone: 'found' }, { id: 'd', v: '1', tone: 'found' }], { noIndex: true, title: '125 = 2 × 62 + 1' })]),
          step('Redirect: someone opens sho.rt/21. Check the cache first. A miss, so read the store and fill the cache.', sc({ tone: { c: 'compare', kv: 'active' }, sub: { kv: '21 → long url' }, packets: [pk('u', 'api', '/21'), pk('api', 'c', 'get'), pk('api', 'kv', 'get')], links: { 'u-api': 'active', 'api-c': 'compare', 'api-kv': 'active' } })),
          step('Every later visit is a cache hit and a quick 301 redirect. The store barely notices the traffic.', sc({ tone: { c: 'found', api: 'done' }, sub: { c: '21 → long url', kv: '21 → long url' }, packets: [pk('u', 'api', '/21'), pk('api', 'c'), res('c', 'api'), res('api', 'u', '301')], links: { 'u-api': 'done', 'api-c': 'done' } })),
          step('Storage check: 100 million links a month at about 500 bytes each is 50 GB a month, 600 GB a year. A sharded key–value store handles that easily.', meter([{ label: 'per month', value: 50, display: '50 GB', tone: 'active' }, { label: 'per year', value: 600, display: '600 GB', tone: 'compare' }], { max: 600 })),
        ];
      },
    },
    {
      id: 'news-feed',
      title: 'Design a news feed',
      summary: 'Build feeds when posts are written, except for accounts with millions of followers',
      points: [
        'A feed shows recent posts from everyone you follow. Building it on every read, by querying each followed account, is slow for people who follow hundreds of accounts.',
        'Fan-out on write does the work up front: when someone posts, push the post ID into a ready-made feed list for each follower. Reading a feed becomes one quick lookup.',
        'It breaks for celebrities: a post from an account with 50 million followers would mean 50 million writes. So hybrid systems fan out for normal accounts and merge celebrity posts in at read time.',
      ],
      steps: () => {
        const sc = scene(
          [node('a', 'Asha posts', 'user', 0, 0.5, { w: 96 }), node('f', 'Fan-out', 'worker', 0.45, 0.5, { w: 84 }), node('p', 'Pooja', 'user', 1, 0.0, { w: 80 }), node('r', 'Ravi', 'user', 1, 0.5, { w: 72 }), node('s', 'Sam', 'user', 1, 1, { w: 70 })],
          [link('a', 'f'), link('f', 'p'), link('f', 'r'), link('f', 's')],
          0.66,
        );
        const feeds = (extra: string[] = [], celeb = false) =>
          buckets(
            ['Pooja', 'Ravi', 'Sam'].map((n) => ({ key: n.slice(0, 3), items: [...extra.map((e, i) => ({ id: n + e + i, v: e, tone: 'found' as const })), { id: n + 'old', v: 'older…', tone: 'muted' as const }, ...(celeb && n === 'Ravi' ? [] : [])] })),
            { title: 'Precomputed feeds' },
          );
        return [
          step('Each user has a ready-made feed list, newest first.', [sc({}), feeds()]),
          step('Asha posts a photo. A fan-out worker looks up her followers.', [sc({ tone: { a: 'active', f: 'active' }, packets: [evt('a', 'f', 'post 88')], links: { 'a-f': 'compare' } }), feeds()]),
          step('It pushes post 88 onto each follower’s feed.', [sc({ tone: { f: 'done', p: 'active', r: 'active', s: 'active' }, packets: [evt('f', 'p'), evt('f', 'r'), evt('f', 's')], links: { 'f-p': 'compare', 'f-r': 'compare', 'f-s': 'compare' } }), feeds(['88'])]),
          step('When Ravi opens the app, his feed is already built: one read, instant.', [sc({ tone: { r: 'found' } }), feeds(['88'])]),
          step('Now a celebrity with 50 million followers posts. Fanning out means 50 million writes for one post, and minutes of delay.', meter([{ label: 'normal user', value: 300, display: '300 writes', tone: 'done' }, { label: 'celebrity', value: 5e7, display: '50M writes', tone: 'swap' }], { max: 5e7 })),
          step('Hybrid: skip fan-out for celebrities. When Ravi opens his feed, merge his precomputed list with fresh posts from the few celebrities he follows.', [sc({ tone: { r: 'found' }, label: { a: 'Celebrity' }, packets: [pk('r', 'f', 'merge')], links: { 'f-r': 'active' } }), feeds(['c1', '88'])]),
        ];
      },
    },
    {
      id: 'chat-app',
      title: 'Design a chat app',
      summary: 'Open connections for live delivery, a message store for history, push for offline users',
      points: [
        'Each online user keeps a WebSocket open to a chat server. A presence service remembers which server each user is connected to.',
        'When Ana sends a message, her server stores it first, so it is never lost, then finds Bo’s server through presence and delivers it over his open connection.',
        'If Bo is offline, the message waits in the store and a push notification is sent. When he reconnects, his app fetches everything since the last message it saw.',
      ],
      steps: () => {
        const sc = scene(
          [
            node('ana', 'Ana', 'phone', 0, 0.0, { w: 62 }),
            node('s1', 'Server 1', 'server', 0.45, 0.0, { w: 88 }),
            node('db', 'Messages', 'db', 1, 0.0, { w: 92 }),
            node('push', 'Push', 'bell', 0.0, 0.5, { w: 70 }),
            node('pr', 'Presence', 'search', 0.0, 1, { w: 90 }),
            node('s2', 'Server 2', 'server', 0.6, 1, { w: 88 }),
            node('bo', 'Bo', 'phone', 1, 1, { w: 56 }),
          ],
          [link('ana', 's1'), link('s1', 'db'), link('s1', 'pr'), link('s1', 's2'), link('s2', 'bo'), link('s1', 'push', { dashed: true })],
          0.8,
        );
        return [
          step('Ana and Bo each hold an open WebSocket to a chat server. Presence records who is connected where.', sc({ hide: ['push'], tone: { s1: 'done', s2: 'done', pr: 'visited' }, sub: { pr: 'Bo → server 2' } })),
          step('Ana sends "Hi". Her server saves it to the message store first, so it survives any crash.', sc({ hide: ['push'], tone: { s1: 'active', db: 'active' }, sub: { db: 'msg 501' }, packets: [pk('ana', 's1', 'Hi'), pk('s1', 'db', 'save')], links: { 'ana-s1': 'active', 's1-db': 'active' } })),
          step('It asks presence where Bo is: server 2.', sc({ hide: ['push'], tone: { s1: 'active', pr: 'active' }, sub: { pr: 'Bo → server 2', db: 'msg 501' }, packets: [pk('s1', 'pr', 'Bo?'), res('pr', 's1', 'srv 2')], links: { 's1-pr': 'active' } })),
          step('Server 1 forwards the message to server 2, which pushes it down Bo’s open connection. Delivered in milliseconds.', sc({ hide: ['push'], tone: { s2: 'active', bo: 'found' }, sub: { db: 'msg 501' }, packets: [evt('s1', 's2', 'Hi'), res('s2', 'bo', 'Hi')], links: { 's1-s2': 'compare', 's2-bo': 'done' } })),
          step('Later Bo is offline. Presence has no connection for him, so the message waits in the store and a push notification goes out instead.', sc({ tone: { bo: 'muted', s2: 'muted', push: 'active', db: 'active' }, sub: { pr: 'Bo offline', db: 'msg 502' }, packets: [pk('ana', 's1', 'Lunch?'), pk('s1', 'db', 'save'), evt('s1', 'push', 'notify')], links: { 'ana-s1': 'active', 's1-db': 'active', 's1-push': 'compare' } })),
          step('Bo reconnects and asks for everything after message 501. Message 502 arrives, and nothing was lost.', sc({ hide: ['push'], tone: { bo: 'found', s2: 'active' }, sub: { pr: 'Bo → server 2', db: 'msg 502' }, packets: [pk('bo', 's2', 'since 501'), res('s2', 'bo', '502')], links: { 's2-bo': 'done' } })),
        ];
      },
    },
  ],
};
