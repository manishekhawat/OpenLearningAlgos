import { arr, meter, spans, step } from '../../engine/build';
import type { Chapter, Item, Step } from '../../engine/types';
import type { Tone } from '../../theme';
import { fmt, link, node, pk, res, scene, trail } from './kit';

const bytesOf = (n: number) => {
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let i = 0;
  while (n >= 1000 && i < u.length - 1) {
    n /= 1000;
    i++;
  }
  return `${+n.toFixed(n < 10 ? 1 : 0)} ${u[i]}`;
};

const web = scene(
  [
    node('you', 'Browser', 'client', 0, 0.55),
    node('dns', 'DNS', 'dns', 0.5, 0),
    node('srv', 'Web server', 'server', 1, 0.55, { w: 96 }),
    node('db', 'Database', 'db', 0.62, 1),
  ],
  [link('you', 'dns'), link('you', 'srv'), link('srv', 'db')],
  0.7,
);

export const foundations: Chapter = {
  id: 'foundations',
  title: 'Foundations',
  blurb: 'What actually happens when you load a page, and the few numbers every design conversation leans on.',
  lessons: [
    {
      id: 'request-travels',
      title: 'How a request travels',
      summary: 'Follow one page load hop by hop, and see where the time goes',
      points: [
        'Typing a web address sets off a chain. The browser asks DNS which machine owns the name, opens a connection to it, secures the connection, then sends the actual request.',
        'The server may need its own data, so it asks a database before it can answer. Only then does a response travel back for the browser to draw.',
        'Most of that time is waiting on the network, not computing. Every round trip across the world costs tens of milliseconds, which is why good designs cut round trips first.',
      ],
      time: 'About 100–300 ms for a typical page request',
      steps: () => {
        const go = (note: string, v: Parameters<typeof web>[0], vars?: Record<string, string | number>) => step(note, web(v), vars);
        const q1 = [pk('you', 'dns', 'shop.example?')];
        const r1 = [res('dns', 'you', '93.184.2.7')];
        const syn = [pk('you', 'srv', 'SYN')];
        const tls = [pk('you', 'srv', 'hello'), res('srv', 'you', 'cert')];
        const get = [pk('you', 'srv', 'GET /')];
        const sql = [pk('srv', 'db', 'SELECT')];
        const rows = [res('db', 'srv', 'rows')];
        const ok = [res('srv', 'you', '200 OK')];
        const s: Step[] = [
          go('You type shop.example and press enter. The browser only knows a name, not where the machine lives.', { tone: { you: 'active' } }, { elapsed: '0 ms' }),
          go('First it asks DNS, the internet’s phone book, which address belongs to shop.example.', { tone: { you: 'compare', dns: 'active' }, packets: q1, links: trail(q1) }, { elapsed: '0 ms' }),
          go('DNS answers with an IP address. Browsers and operating systems cache this, so repeat visits skip the step.', { tone: { you: 'active', dns: 'done' }, packets: r1, links: trail(r1, 'done') }, { elapsed: '20 ms' }),
          go('Now the browser opens a TCP connection to that address. It takes a full round trip before any data can flow.', { tone: { you: 'compare', srv: 'active' }, packets: syn, links: trail(syn) }, { elapsed: '45 ms' }),
          go('Because the site uses HTTPS, the two sides exchange a greeting and a certificate to agree on encryption keys. Another round trip.', { tone: { you: 'compare', srv: 'active' }, packets: tls, links: trail(tls) }, { elapsed: '70 ms' }),
          go('Finally the real request goes out: GET / asks for the home page.', { tone: { you: 'compare', srv: 'active' }, packets: get, links: trail(get) }, { elapsed: '95 ms' }),
          go('The server needs the product list, so it asks the database.', { tone: { you: 'compare', srv: 'compare', db: 'active' }, packets: sql, links: trail(sql) }, { elapsed: '100 ms' }),
          go('The database finds the rows and sends them back. The server turns them into a page.', { tone: { you: 'compare', srv: 'active', db: 'done' }, packets: rows, links: trail(rows, 'done') }, { elapsed: '115 ms' }),
          go('The response travels back to the browser, which can start drawing the page.', { tone: { you: 'found', srv: 'done', db: 'done' }, packets: ok, links: trail(ok, 'done') }, { elapsed: '140 ms' }),
          step(
            'Where the 140 ms went. Only the database and server work, about 20 ms, is computing. The rest is round trips across the network.',
            spans(
              [
                { label: 'DNS', s: 0, e: 20, tone: 'visited' },
                { label: 'TCP', s: 20, e: 45, tone: 'visited' },
                { label: 'TLS', s: 45, e: 70, tone: 'visited' },
                { label: 'GET', s: 70, e: 95, tone: 'visited' },
                { label: 'App', s: 95, e: 115, tone: 'active' },
                { label: 'Back', s: 115, e: 140, tone: 'visited' },
              ],
              0,
              140,
              { title: 'Timeline in milliseconds' },
            ),
          ),
        ];
        return s;
      },
    },
    {
      id: 'latency-throughput',
      title: 'Latency and throughput',
      summary: 'How long one request takes, versus how many you can finish per second',
      points: [
        'Latency is the time for one request, start to finish. Throughput is how many requests the system completes per second. They are related, but not the same thing.',
        'A server that takes 100 ms per request but handles 10 at once has a throughput of 100 requests per second. Add more parallel workers and throughput rises while latency stays put.',
        'When requests arrive faster than the system can finish them, they wait in a queue, and latency climbs sharply. That is why people quote percentiles: the slowest 1% (p99) is what your unluckiest users feel.',
      ],
      steps: () => {
        const q: Item[] = [];
        let k = 0;
        const queue = (n: number, note: string, lat: number) => {
          while (q.length < n) q.push({ id: 'r' + k++, v: '•', tone: 'compare' });
          while (q.length > n) q.shift();
          return step(
            note,
            [
              arr(q.map((x) => ({ ...x })), { title: 'Requests waiting in line', noIndex: true, slots: 10 }),
              meter(
                [
                  { label: 'arriving', value: n ? 140 : 80, display: `${n ? 140 : 80}/s`, tone: n ? 'swap' : 'active' },
                  { label: 'capacity', value: 100, display: '100/s', tone: 'done' },
                  { label: 'latency', value: lat, display: `${lat} ms`, tone: lat > 150 ? 'swap' : 'active' },
                ],
                { max: Math.max(200, lat) },
              ),
            ],
          );
        };
        return [
          queue(0, 'One request takes 100 ms from arrival to answer. That is its latency.', 100),
          queue(0, 'The server can work on 10 requests at a time, so it finishes 100 per second. That is its throughput. With 80 arriving per second, nobody waits.', 100),
          queue(3, 'Traffic rises to 140 per second, more than the server can finish. The extra requests start queueing.', 160),
          queue(7, 'The line keeps growing. Each request now waits behind the others, so latency climbs even though the server is not slower.', 380),
          queue(10, 'Left alone, the queue grows without limit. Either add capacity, or shed load before it piles up.', 700),
          step(
            'Averages hide the pain. Here half of requests finish in 90 ms, but 1 in 100 takes 900 ms. Design for the percentile your users notice.',
            meter(
              [
                { label: 'p50', value: 90, display: '90 ms', tone: 'done' },
                { label: 'p95', value: 310, display: '310 ms', tone: 'compare' },
                { label: 'p99', value: 900, display: '900 ms', tone: 'swap' },
              ],
              { title: 'Latency percentiles', max: 900 },
            ),
          ),
        ];
      },
    },
    {
      id: 'napkin-math',
      title: 'Napkin math',
      summary: 'Rough numbers that tell you in a minute whether a design can work',
      points: [
        'Before drawing boxes, estimate the load. A few multiplications reveal whether you need one server or a thousand, and whether data fits in memory or needs a cluster.',
        'Know the orders of magnitude. Reading memory takes nanoseconds, a fast disk microseconds, a trip across a datacentre half a millisecond, and a trip across the world over 100 milliseconds.',
        'Round aggressively. A day has about 100,000 seconds, a year about 30 million. The goal is the right power of ten, not the exact figure.',
      ],
      steps: () => {
        const lat = (hl?: string) =>
          meter(
            [
              ['memory read', 0.1, '100 ns'],
              ['SSD read', 16, '16 µs'],
              ['same datacentre', 500, '0.5 ms'],
              ['disk seek', 2000, '2 ms'],
              ['across the world', 150000, '150 ms'],
            ].map(([label, us, d]) => ({ label: label as string, value: Math.log10((us as number) * 10 + 1), display: d as string, tone: (label === hl ? 'active' : 'visited') as Tone })),
            { title: 'How long things take (log scale)', max: 6.2 },
          );
        const users = 10e6;
        const perUser = 20;
        const perDay = users * perUser;
        const perSec = perDay / 1e5;
        const peak = perSec * 3;
        const bytes = 1000;
        return [
          step('Start with the numbers that never change much. Each bar is ten times or more slower than the one above it.', lat()),
          step('Memory is about 100 times faster than an SSD. That is why hot data lives in a cache.', lat('memory read')),
          step('A round trip across the world costs about 150 ms, no matter how fast your servers are. Only moving data closer to users helps.', lat('across the world')),
          step(
            `Now a load estimate. Say ${fmt(users)} people use the app daily and each makes ${perUser} requests: ${fmt(perDay)} requests a day.`,
            meter([{ label: 'per day', value: perDay, display: fmt(perDay), tone: 'active' }], { max: perDay }),
            { users: fmt(users), each: perUser },
          ),
          step(
            `A day is about 100,000 seconds, so that is about ${fmt(perSec)} requests per second on average. Traffic peaks at maybe three times that: ${fmt(peak)} per second.`,
            meter(
              [
                { label: 'average', value: perSec, display: `${fmt(perSec)}/s`, tone: 'active' },
                { label: 'peak', value: peak, display: `${fmt(peak)}/s`, tone: 'compare' },
              ],
              { max: peak },
            ),
          ),
          step(
            `Storage: if each request writes about 1 KB, that is ${bytesOf(perDay * bytes)} a day, roughly ${bytesOf(perDay * bytes * 365)} a year. Too much for one machine’s memory, comfortable for a database cluster.`,
            meter(
              [
                { label: 'per day', value: perDay * bytes, display: bytesOf(perDay * bytes), tone: 'active' },
                { label: 'per year', value: perDay * bytes * 365, display: bytesOf(perDay * bytes * 365), tone: 'compare' },
              ],
              { max: perDay * bytes * 365 },
            ),
          ),
          step(`A single good server handles a few thousand simple requests per second, so ${fmt(peak)} per second at peak means a handful of servers behind a load balancer. Thirty seconds of arithmetic, and the shape of the design is clear.`, meter([{ label: 'servers', value: 4, display: '≈ 3–5', tone: 'found' }], { max: 5 })),
        ];
      },
    },
  ],
};
