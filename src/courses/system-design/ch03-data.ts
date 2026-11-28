import { arr, buckets, code, graph, grid, list, meter, spans, step } from '../../engine/build';
import type { Cell, Chapter, Item, Step } from '../../engine/types';
import type { Tone } from '../../theme';
import { link, node, pk, res, scene, trail } from './kit';

const repl = scene(
  [
    node('app', 'App', 'server', 0, 0.5, { w: 72 }),
    node('L', 'Leader', 'db', 0.5, 0.5, { w: 90 }),
    node('F1', 'Follower 1', 'db', 1, 0.05, { w: 96 }),
    node('F2', 'Follower 2', 'db', 1, 0.95, { w: 96 }),
  ],
  [link('app', 'L'), link('L', 'F1', { dashed: true }), link('L', 'F2', { dashed: true }), link('app', 'F1'), link('app', 'F2')],
  0.7,
);

const cacheScene = scene(
  [node('app', 'App', 'server', 0, 0.5, { w: 76 }), node('c', 'Cache', 'cache', 0.55, 0.05, { w: 86 }), node('db', 'Database', 'db', 0.55, 0.95, { w: 96 })],
  [link('app', 'c'), link('app', 'db'), link('c', 'db', { dashed: true })],
  0.62,
);

export const data: Chapter = {
  id: 'data-storage',
  title: 'Data and storage',
  blurb: 'Where data lives, how to find it fast, and how to keep many copies of it in step.',
  lessons: [
    {
      id: 'choosing-a-database',
      title: 'Choosing a database',
      summary: 'Tables with relations, documents, or simple key–value lookups',
      points: [
        'Relational databases store rows in tables with a fixed shape and link tables together with keys. SQL can join them in any combination, and transactions keep related changes all-or-nothing.',
        'Document databases store each record as a self-contained document, handy when the data is naturally nested and read as a whole, like a product with its variants.',
        'Key–value stores do one thing: given a key, return a value, extremely fast. Most systems use more than one kind, each where it fits.',
      ],
      steps: () => {
        const users: Cell[][] = [
          [{ v: 1 }, { v: 'Asha' }, { v: 'Pune' }],
          [{ v: 2 }, { v: 'Ravi' }, { v: 'Delhi' }],
        ];
        const orders = (hl?: boolean): Cell[][] => [
          [{ v: 101 }, { v: 1, tone: hl ? 'active' : undefined }, { v: '₹450' }],
          [{ v: 102 }, { v: 2 }, { v: '₹120' }],
          [{ v: 103 }, { v: 1, tone: hl ? 'active' : undefined }, { v: '₹980' }],
        ];
        return [
          step('A relational database: a users table and an orders table, each with a fixed set of columns.', [grid(users, { colHead: ['id', 'name', 'city'], title: 'users' }), grid(orders(), { colHead: ['id', 'user', 'total'], title: 'orders' })]),
          step('Orders point at users through user_id. A join answers "all orders for Asha" in one query, and a transaction can update both tables safely together.', [grid(users.map((r, i) => r.map((c) => ({ ...c!, tone: i === 0 ? ('active' as Tone) : undefined }))), { colHead: ['id', 'name', 'city'], title: 'users' }), grid(orders(true), { colHead: ['id', 'user', 'total'], title: 'orders' })]),
          step('A document database keeps the whole thing together. One read fetches the user and their orders, but questions across many users get harder.', code(['{', '  "id": 1, "name": "Asha", "city": "Pune",', '  "orders": [', '    { "id": 101, "total": 450 },', '    { "id": 103, "total": 980 }', '  ]', '}'], 0, 'users/1')),
          step('A key–value store is the simplest of all: a giant dictionary. Perfect for sessions, counters and caches.', buckets([{ key: 'k1', items: [{ id: 'a', v: 'session:9f2 → user 1' }] }, { key: 'k2', items: [{ id: 'b', v: 'views:post42 → 1830' }] }], { title: 'Key → value' })),
          step('A practical rule: start relational for core business data, and add specialised stores where a clear need appears.', meter([{ label: 'relational', value: 3, display: 'joins, transactions', tone: 'active' }, { label: 'document', value: 2, display: 'nested reads', tone: 'visited' }, { label: 'key–value', value: 1, display: 'fast lookups', tone: 'done' }], { max: 3 })),
        ];
      },
    },
    {
      id: 'indexes',
      title: 'Indexes',
      summary: 'A sorted lookup on the side turns a full scan into a quick search',
      points: [
        'Without an index, finding rows with a given email means reading every row. On a table of a hundred million rows that is a full scan, and it is slow.',
        'An index is a separate structure, usually a B-tree, that keeps the column’s values sorted with a pointer to each row. The database searches it in a handful of steps, then jumps to the row.',
        'Indexes are not free: every insert and update must also update each index, and they take space. Add them for the columns your queries filter and sort by.',
      ],
      time: 'O(n) scan vs O(log n) with an index',
      steps: () => {
        const emails = ['kai', 'ana', 'zoe', 'raj', 'bo', 'mei', 'eli', 'ivy'];
        const rows = (tone: Record<number, Tone>) => arr(emails.map((e, i) => ({ id: 'r' + i, v: e, tone: tone[i] ?? 'idle' })), { title: 'Table rows (in insert order)' });
        const sorted = [...emails].sort();
        const idx = (tone: Record<number, Tone>) => arr(sorted.map((e, i) => ({ id: 'x' + e, v: e, tone: tone[i] ?? 'idle' })), { title: 'Index on email (sorted)', noIndex: true });
        const target = 'raj';
        const s: Step[] = [step(`Find the row where email is "${target}". Without an index, start at the top.`, rows({}))];
        for (let i = 0; i <= emails.indexOf(target); i++) s.push(step(emails[i] === target ? `Found after reading ${i + 1} rows. With 100 million rows, that could mean reading them all.` : `"${emails[i]}" is not it. Keep reading.`, rows({ ...Object.fromEntries(Array.from({ length: i }, (_, k) => [k, 'muted'])), [i]: emails[i] === target ? 'found' : 'compare' }), { rows_read: i + 1 }));
        s.push(step('Now add an index: the same emails kept in sorted order, each pointing back to its row.', [idx({}), rows({})]));
        let lo = 0;
        let hi = sorted.length - 1;
        let checks = 0;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          checks++;
          if (sorted[mid] === target) {
            s.push(step(`Found "${target}" in the index after ${checks} checks, then jump straight to its row.`, [idx({ [mid]: 'found' }), rows({ [emails.indexOf(target)]: 'found' })], { checks }));
            break;
          }
          s.push(step(`Check the middle: "${sorted[mid]}". "${target}" sorts ${sorted[mid] < target ? 'after' : 'before'} it, so discard half.`, [idx({ [mid]: 'compare' }), rows({})], { checks }));
          if (sorted[mid] < target) lo = mid + 1;
          else hi = mid - 1;
        }
        s.push(step('With 100 million rows, a scan reads up to 100 million. The index needs about 27 checks. The cost: each write also updates the index.', meter([{ label: 'full scan', value: 1e8, display: '100M rows', tone: 'swap' }, { label: 'index', value: 27, display: '≈ 27 checks', tone: 'found' }], { max: 1e8 })));
        return s;
      },
    },
    {
      id: 'replication',
      title: 'Replication',
      summary: 'Keep copies of the data on several machines for safety and for reads',
      points: [
        'A single database machine is a single point of failure, and it can only serve so many reads. Replication keeps full copies on other machines.',
        'In leader–follower replication all writes go to the leader. It records each change in a log and streams that log to followers, which replay it.',
        'Reads can be spread across followers, and if the leader dies a follower can be promoted to take its place.',
      ],
      steps: () => {
        const w = [pk('app', 'L', 'write')];
        const rep = [pk('L', 'F1', 'log', 'evt'), pk('L', 'F2', 'log', 'evt')];
        const reads = [pk('app', 'F1', 'read'), pk('app', 'F2', 'read')];
        return [
          step('One leader and two followers, each holding a full copy of the data.', repl({ tone: { L: 'active' }, sub: { L: 'v1', F1: 'v1', F2: 'v1' } })),
          step('All writes go to the leader.', repl({ tone: { L: 'active' }, sub: { L: 'v2', F1: 'v1', F2: 'v1' }, packets: w, links: trail(w) })),
          step('The leader streams the change to its followers, which apply it in the same order.', repl({ tone: { L: 'done', F1: 'active', F2: 'active' }, sub: { L: 'v2', F1: 'v2', F2: 'v2' }, packets: rep, links: trail(rep, 'compare') })),
          step('Reads can go to any follower, so read capacity grows with each copy.', repl({ tone: { F1: 'active', F2: 'active' }, sub: { L: 'v2', F1: 'v2', F2: 'v2' }, packets: reads, links: trail(reads) })),
          step('The leader crashes. Writes cannot proceed until someone takes over.', repl({ tone: { L: 'swap' }, sub: { L: 'down', F1: 'v2', F2: 'v2' } })),
          step('Follower 1 is promoted to leader, and Follower 2 now copies from it. Writes resume after a short pause.', repl({ tone: { L: 'muted', F1: 'active', F2: 'done' }, label: { F1: 'New leader' }, sub: { L: 'down', F1: 'v2', F2: 'v2' }, packets: [pk('app', 'F1', 'write')], links: { 'app-F1': 'active', 'app-L': 'muted' } })),
        ];
      },
    },
    {
      id: 'replication-lag',
      title: 'Replication lag',
      summary: 'Followers can be a moment behind, so a read may miss your own write',
      points: [
        'Most systems replicate asynchronously: the leader confirms a write before followers have it. Usually followers trail by milliseconds; under load, by seconds.',
        'That causes odd moments. You update your profile, the page reloads from a follower, and the old name appears.',
        'Common fixes: read your own recent writes from the leader, or remember the version you wrote and wait for a follower that has it. Data that can be briefly stale, like a like count, can ignore lag.',
      ],
      steps: () => [
        step('You rename yourself from "Ana" to "Anaya". The write hits the leader and is confirmed.', repl({ tone: { L: 'done' }, sub: { L: 'Anaya', F1: 'Ana', F2: 'Ana' }, packets: [pk('app', 'L', 'rename'), res('L', 'app', 'ok')], links: { 'app-L': 'active' } })),
        step('The page reloads and reads from Follower 1, which has not received the change yet.', repl({ tone: { L: 'done', F1: 'swap' }, sub: { L: 'Anaya', F1: 'Ana', F2: 'Ana' }, packets: [pk('app', 'F1', 'read'), res('F1', 'app', 'Ana')], links: { 'app-F1': 'swap' } }), { lag: '1.2 s' }),
        step('You see your old name. Nothing is lost, but it looks broken.', repl({ tone: { F1: 'swap', app: 'swap' }, sub: { L: 'Anaya', F1: 'Ana', F2: 'Ana' } })),
        step('A moment later the change arrives at the followers.', repl({ tone: { F1: 'done', F2: 'done' }, sub: { L: 'Anaya', F1: 'Anaya', F2: 'Anaya' }, packets: [pk('L', 'F1', 'log', 'evt'), pk('L', 'F2', 'log', 'evt')], links: { 'L-F1': 'compare', 'L-F2': 'compare' } })),
        step('Fix: for a short while after you write, read your own data from the leader. Everyone else can still use followers.', repl({ tone: { L: 'active' }, sub: { L: 'Anaya', F1: 'Ana', F2: 'Ana' }, packets: [pk('app', 'L', 'read'), res('L', 'app', 'Anaya')], links: { 'app-L': 'active' } })),
      ],
    },
    {
      id: 'sharding',
      title: 'Sharding',
      summary: 'Split one huge dataset across machines by a key',
      points: [
        'Replication copies everything everywhere, so it does not help when the data itself is too big, or there are too many writes for one leader.',
        'Sharding splits the data: each shard holds only part of it, chosen by a shard key such as user ID. A router sends each query to the shard that owns its key.',
        'Pick the key carefully. Queries that span shards are slow, and a poor key creates a hot shard that gets most of the traffic.',
      ],
      steps: () => {
        const ids = [3, 17, 8, 22, 11, 5, 29, 14];
        const shard = (id: number) => id % 3;
        const placed: Item[][] = [[], [], []];
        const view = (hl: number | null, note: string) =>
          step(note, buckets(placed.map((items, k) => ({ key: `shard ${k}`, items: items.map((x) => ({ ...x })), tone: k === hl ? ('active' as Tone) : undefined })), { title: 'Users by shard (user id mod 3)' }));
        const s: Step[] = [view(null, 'One database is full. Split users across three shards using user_id mod 3.')];
        for (const id of ids) {
          const k = shard(id);
          placed[k].push({ id: 'u' + id, v: id, tone: 'visited' });
          s.push(view(k, `User ${id}: ${id} mod 3 = ${k}, so it lives on shard ${k}.`));
        }
        s.push(view(2, 'Looking up user 29 touches only shard 2. With many users, each shard ends up with about a third of the data and the writes.'));
        s.push(view(null, 'But "count all users in Pune" must ask every shard and combine the answers. And with mod 3, adding a fourth shard moves most users. Consistent hashing, next, softens that.'));
        return s;
      },
    },
    {
      id: 'consistent-hashing',
      title: 'Consistent hashing',
      summary: 'Place servers and keys on a ring, so adding a server moves only a few keys',
      points: [
        'With key mod N, changing N changes almost every key’s home. Adding one cache server would empty most of the cache at once.',
        'Consistent hashing maps both servers and keys onto the same circle. Each key belongs to the first server found by walking clockwise from it.',
        'When a server joins, it only takes the keys between itself and its neighbour. Everything else stays put. Real systems place each server at many points on the ring to even out the load.',
      ],
      steps: () => {
        const at = (deg: number) => ({ x: 0.5 + 0.5 * Math.sin((deg * Math.PI) / 180), y: 0.5 - 0.5 * Math.cos((deg * Math.PI) / 180) });
        const servers: [string, number][] = [
          ['A', 20],
          ['B', 140],
          ['C', 250],
        ];
        const keys: [string, number][] = [
          ['k1', 60],
          ['k2', 110],
          ['k3', 170],
          ['k4', 215],
          ['k5', 300],
          ['k6', 350],
        ];
        const owner = (deg: number, ss: [string, number][]) => {
          const sorted = [...ss].sort((a, b) => a[1] - b[1]);
          return (sorted.find(([, d]) => d >= deg) ?? sorted[0])[0];
        };
        const ring = (ss: [string, number][], hl: Record<string, Tone> = {}, showOwner = false) => {
          const nodes = [
            ...ss.map(([id, d]) => ({ id, v: id, ...at(d), tone: hl[id] ?? ('active' as Tone) })),
            ...keys.map(([id, d]) => ({ id, v: id.replace('k', ''), ...at(d), tone: hl[id] ?? ('idle' as Tone), badge: showOwner ? `→${owner(d, ss)}` : undefined })),
          ];
          const ringEdges = [...ss.map(([id, d]) => ({ id, d })), ...keys.map(([id, d]) => ({ id, d }))].sort((a, b) => a.d - b.d);
          const edges = ringEdges.map((n, i) => ({ a: n.id, b: ringEdges[(i + 1) % ringEdges.length].id, tone: 'muted' as Tone }));
          return graph(nodes, edges, { aspect: 0.9 });
        };
        const moved = keys.filter(([, d]) => owner(d, servers) !== owner(d, [...servers, ['D', 95]])).map(([k]) => k);
        return [
          step('Three servers, A, B and C, are placed around a ring by hashing their names.', ring(servers)),
          step('Keys are hashed onto the same ring. Each key belongs to the next server clockwise.', ring(servers, {}, true)),
          step('Keys 1 and 2 sit after A, so they go to B. Key 6 wraps past the top to A.', ring(servers, { k1: 'visited', k2: 'visited', B: 'found', k6: 'compare', A: 'found' }, true)),
          step('Now add server D between A and B.', ring([...servers, ['D', 95]], { D: 'visited' }, true)),
          step(`Only key ${moved.map((k) => k.replace('k', '')).join(' and ')} moves, from B to D. Every other key keeps its server. With mod N, most keys would have moved.`, ring([...servers, ['D', 95]], Object.fromEntries([...moved.map((k) => [k, 'found']), ['D', 'visited']]), true)),
        ];
      },
    },
    {
      id: 'caching',
      title: 'Caching',
      summary: 'Keep hot data in memory and skip the database for repeat reads',
      points: [
        'Reading from memory is around a hundred times faster than a database query. A cache keeps recent answers in memory so repeat reads are cheap.',
        'The most common pattern is cache-aside: the app checks the cache first. On a miss it reads the database, then stores the answer in the cache for next time.',
        'Cached data can go stale, so entries get an expiry time (a TTL), and writes delete or update the cached copy.',
      ],
      steps: () => {
        const ask = [pk('app', 'c', 'get p:42')];
        const miss = [res('c', 'app', 'miss')];
        const db = [pk('app', 'db', 'SELECT'), res('db', 'app', 'row')];
        const fill = [pk('app', 'c', 'set p:42')];
        const hit = [pk('app', 'c', 'get p:42'), res('c', 'app', 'hit')];
        return [
          step('A request needs product 42. The app asks the cache first.', cacheScene({ tone: { app: 'active', c: 'compare' }, packets: ask, links: trail(ask) })),
          step('The cache does not have it: a miss.', cacheScene({ tone: { app: 'active', c: 'swap' }, sub: { c: 'miss' }, packets: miss, links: trail(miss, 'swap') }), { latency: '1 ms' }),
          step('So the app queries the database, which is slower.', cacheScene({ tone: { app: 'compare', db: 'active' }, packets: db, links: trail(db) }), { latency: '25 ms' }),
          step('Before answering, the app stores the result in the cache with a 5-minute expiry.', cacheScene({ tone: { app: 'active', c: 'done' }, sub: { c: 'p:42 · 5 min' }, packets: fill, links: trail(fill, 'done') }), { latency: '26 ms' }),
          step('The next request for product 42 is a hit. No database work at all.', cacheScene({ tone: { app: 'found', c: 'found' }, sub: { c: 'p:42 · hit' }, packets: hit, links: trail(hit, 'done') }), { latency: '1 ms' }),
          step('With most reads served from the cache, the database handles a fraction of the load and pages get faster.', meter([{ label: 'cache hit', value: 1, display: '1 ms', tone: 'found' }, { label: 'database', value: 25, display: '25 ms', tone: 'compare' }], { max: 25, title: 'Read latency' })),
        ];
      },
    },
    {
      id: 'cache-eviction',
      title: 'Cache eviction',
      summary: 'When memory is full, throw out what was used least recently',
      points: [
        'A cache has limited memory. When it is full and a new item arrives, something must go.',
        'Least recently used (LRU) eviction removes the item that has gone longest without being read, betting that recent items will be needed again.',
        'It is usually built from a hash map for instant lookup plus a linked list ordered by recency: a read moves the item to the front, and eviction takes from the back.',
      ],
      steps: () => {
        const cap = 4;
        const order: Item[] = [];
        const view = (note: string, tones: Record<string, Tone> = {}) => step(note, list(order.map((x) => ({ ...x, tone: tones[x.id] ?? ('idle' as Tone) })), { title: 'Most recent → least recent', ptrs: order.length ? [{ at: order.length - 1, label: 'evict next', color: 'b' }] : [] }), { size: `${order.length}/${cap}` });
        const s: Step[] = [view('An empty LRU cache with room for 4 items.')];
        const touch = (k: string) => {
          const i = order.findIndex((x) => x.v === k);
          if (i >= 0) {
            const [it] = order.splice(i, 1);
            order.unshift(it);
            s.push(view(`Read ${k}: it is cached, a hit. Move it to the front.`, { [it.id]: 'found' }));
            return;
          }
          if (order.length === cap) {
            const gone = order[order.length - 1];
            s.push(view(`Read ${k}: a miss, and the cache is full. Evict ${gone.v}, the least recently used.`, { [gone.id]: 'swap' }));
            order.pop();
          }
          order.unshift({ id: 'c' + k, v: k });
          s.push(view(`Store ${k} at the front.`, { ['c' + k]: 'active' }));
        };
        ['A', 'B', 'C', 'D', 'B', 'E', 'A', 'F'].forEach(touch);
        s.push(view('Items read recently survive, and ones nobody asked for drift to the back and fall off.'));
        return s;
      },
    },
    {
      id: 'write-strategies',
      title: 'Writing through a cache',
      summary: 'Write-through, write-back and write-around trade safety for speed',
      points: [
        'Write-through updates the cache and the database together. The cache is always fresh, and writes are as slow as the database.',
        'Write-back updates only the cache and flushes to the database later in batches. Writes are fast, but if the cache dies before flushing, those writes are lost.',
        'Write-around skips the cache and writes straight to the database, invalidating any cached copy. Good for data that is written often but rarely read back soon.',
      ],
      steps: () => [
        step('Write-through: the app writes to the cache and the database, and waits for both.', cacheScene({ tone: { c: 'active', db: 'active' }, packets: [pk('app', 'c', 'set'), pk('app', 'db', 'write')], links: { 'app-c': 'active', 'app-db': 'active' } }), { strategy: 'write-through', latency: '25 ms' }),
        step('Reads always find fresh data in the cache. Safe, but every write pays the database cost.', cacheScene({ tone: { c: 'found', db: 'done' }, packets: [pk('app', 'c', 'get'), res('c', 'app', 'fresh')], links: { 'app-c': 'done' } }), { strategy: 'write-through' }),
        step('Write-back: the app writes only to the cache and gets an answer immediately.', cacheScene({ tone: { c: 'active' }, sub: { c: '3 unsaved' }, packets: [pk('app', 'c', 'set')], links: { 'app-c': 'active' } }), { strategy: 'write-back', latency: '1 ms' }),
        step('Later the cache flushes a batch of changes to the database.', cacheScene({ tone: { c: 'done', db: 'active' }, sub: { c: '0 unsaved' }, packets: [pk('c', 'db', 'batch', 'evt')], links: { 'c-db': 'compare' } }), { strategy: 'write-back' }),
        step('The risk: if the cache crashes before flushing, the unsaved writes are gone.', cacheScene({ tone: { c: 'swap' }, sub: { c: '3 lost' } }), { strategy: 'write-back' }),
        step('Write-around: write straight to the database and delete the cached copy. The next read misses and reloads fresh data.', cacheScene({ tone: { db: 'active', c: 'muted' }, sub: { c: 'deleted' }, packets: [pk('app', 'db', 'write'), pk('app', 'c', 'del', 'evt')], links: { 'app-db': 'active', 'app-c': 'compare' } }), { strategy: 'write-around' }),
      ],
    },
    {
      id: 'cap-theorem',
      title: 'Consistency during a split',
      summary: 'When the network splits, choose between answering and staying correct',
      points: [
        'Networks fail. Sometimes two halves of a system can both run but cannot talk to each other: a partition.',
        'During a partition you must choose. Refuse requests that could disagree, staying consistent but partly unavailable, or keep answering on both sides, staying available but letting copies drift apart. That choice is the CAP theorem.',
        'Banks and inventory counts usually choose consistency. Social feeds and shopping carts often choose availability and merge differences once the network heals.',
      ],
      steps: () => {
        const sc = scene(
          [node('u1', 'User in Mumbai', 'user', 0, 0.0, { w: 120 }), node('u2', 'User in London', 'user', 1, 0.0, { w: 118 }), node('a', 'Replica A', 'db', 0, 1, { w: 96 }), node('b', 'Replica B', 'db', 1, 1, { w: 96 })],
          [link('u1', 'a'), link('u2', 'b'), link('a', 'b', { label: 'sync' })],
          0.62,
        );
        return [
          step('Two replicas in different regions, kept in sync. Each holds the same stock count.', sc({ sub: { a: 'stock 1', b: 'stock 1' }, links: { 'a-b': 'done' }, packets: [pk('a', 'b', 'sync', 'evt')] })),
          step('The link between the regions fails. Both replicas are up, but they cannot talk.', sc({ sub: { a: 'stock 1', b: 'stock 1' }, links: { 'a-b': 'swap' }, tone: { a: 'compare', b: 'compare' } })),
          step('Choose availability: both sides keep selling. Mumbai and London each sell the last item.', sc({ sub: { a: 'stock 0', b: 'stock 0' }, links: { 'a-b': 'swap' }, tone: { a: 'active', b: 'active' }, packets: [pk('u1', 'a', 'buy'), pk('u2', 'b', 'buy')] })),
          step('When the link returns, the replicas disagree: two orders for one item. Someone has to fix it.', sc({ sub: { a: '1 order', b: '1 order' }, links: { 'a-b': 'compare' }, tone: { a: 'swap', b: 'swap' } })),
          step('Choose consistency instead: during the split, London refuses to sell because it cannot confirm with Mumbai.', sc({ sub: { a: 'stock 0', b: 'locked' }, links: { 'a-b': 'swap' }, tone: { a: 'active', b: 'muted' }, packets: [pk('u1', 'a', 'buy'), pk('u2', 'b', 'buy'), pk('b', 'u2', 'try later', 'err')] })),
          step('Correct, but London users saw an error. There is no free option, only the trade-off that suits the data.', sc({ sub: { a: 'stock 0', b: 'stock 0' }, links: { 'a-b': 'done' }, tone: { a: 'done', b: 'done' } })),
        ];
      },
    },
    {
      id: 'blob-storage-cdn',
      title: 'Files, object storage and CDNs',
      summary: 'Keep big files out of the database, and copy them close to users',
      points: [
        'Images, videos and documents do not belong in a database. Object storage keeps any number of files cheaply and durably, each reached by a key.',
        'A content delivery network (CDN) keeps copies of those files on edge servers around the world. Users download from the nearest edge instead of crossing oceans.',
        'The first request in a region misses and fetches from the origin; everyone after that is served from the edge until the copy expires.',
      ],
      steps: () => {
        const sc = scene(
          [node('u', 'User', 'phone', 0, 0.5, { w: 70 }), node('edge', 'Nearby edge', 'cdn', 0.42, 0.5, { w: 104 }), node('os', 'Object storage', 'storage', 1, 0.5, { w: 120, sub: 'far away' })],
          [link('u', 'edge'), link('edge', 'os')],
          0.38,
        );
        const t = (ms: number, tone: Tone) => meter([{ label: 'load time', value: ms, display: `${ms} ms`, tone }], { max: 300 });
        return [
          step('Photos live in object storage in one region. A user far away wants one.', [sc({ hide: ['edge'], addLinks: [link('u', 'os')], packets: [pk('u', 'os', 'photo.jpg'), res('os', 'u')], links: { 'u-os': 'active' } }), t(280, 'swap')]),
          step('Without a CDN, every load crosses the world.', [sc({ hide: ['edge'], addLinks: [link('u', 'os')], tone: { os: 'compare' } }), t(280, 'swap')]),
          step('Add a CDN edge in the user’s city. The first request misses there, so the edge fetches from storage.', [sc({ tone: { edge: 'compare' }, sub: { edge: 'miss' }, packets: [pk('u', 'edge'), pk('edge', 'os', 'fetch')], links: { 'u-edge': 'active', 'edge-os': 'active' } }), t(300, 'compare')]),
          step('The edge keeps a copy and serves it.', [sc({ tone: { edge: 'done' }, sub: { edge: 'cached' }, packets: [res('os', 'edge'), res('edge', 'u')], links: { 'u-edge': 'done', 'edge-os': 'done' } }), t(300, 'compare')]),
          step('Every later request in that region is served from the edge, a few milliseconds away.', [sc({ tone: { edge: 'found' }, sub: { edge: 'hit' }, packets: [pk('u', 'edge'), res('edge', 'u')], links: { 'u-edge': 'done' } }), t(18, 'found')]),
          step('Storage only sees one request per region. The CDN absorbs the rest.', spans([{ label: 'miss', s: 0, e: 300, tone: 'compare' }, { label: 'hit', s: 0, e: 18, tone: 'found' }], 0, 300, { title: 'Milliseconds to load the photo' })),
        ];
      },
    },
  ],
};
