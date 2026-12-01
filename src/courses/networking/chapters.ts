/**
 * Networking: how data actually crosses the internet, from addresses and
 * packets to TCP, DNS, HTTP and TLS. Original content; diagrams reuse the
 * flow scenes from the system-design kit.
 */
import { grid, meter, spans, step } from '../../engine/build';
import type { Cell, Chapter, Step } from '../../engine/types';
import type { Tone } from '../../theme';
import { err, evt, link, node, pk, res, scene, trail, type View } from '../system-design/kit';

const cells = (rows: (string | number)[][], tones: (Tone | undefined)[][] = []): Cell[][] => rows.map((r, i) => r.map((v, j) => ({ v, tone: tones[i]?.[j] })));
const tbl = (rows: (string | number)[][], colHead: string[], hl: number[] = [], title?: string, tone: Tone = 'active') =>
  grid(cells(rows, rows.map((_, i) => rows[0].map(() => (hl.includes(i) ? tone : undefined)))), { colHead, title });

type Sc = ReturnType<typeof scene>;
/** A step on a flow scene; packets also light up the wires they travel. */
const at = (sc: Sc, note: string, v: View = {}, vars?: Record<string, string | number>): Step => step(note, sc({ ...v, links: { ...(v.packets ? trail(v.packets) : {}), ...(v.links ?? {}) } }), vars);

/* ---------------- Chapter 1: layers and addresses ---------------- */

const LAYERS = [
  ['Application', 'HTTP, DNS, SSH', 'your data'],
  ['Transport', 'TCP, UDP', 'ports, ordering'],
  ['Internet', 'IP', 'addresses, routing'],
  ['Link', 'Ethernet, Wi-Fi', 'the next hop only'],
];

const lan = scene(
  [node('pc', 'Laptop', 'client', 0, 0.5, { sub: '192.168.1.20' }), node('sw', 'Switch', 'lb', 0.5, 0.5), node('ph', 'Phone', 'phone', 1, 0.05, { sub: '192.168.1.31' }), node('rt', 'Router', 'gateway', 1, 0.95, { sub: '192.168.1.1' })],
  [link('pc', 'sw'), link('sw', 'ph'), link('sw', 'rt')],
  0.62,
);

const ch1: Chapter = {
  id: 'layers',
  title: 'Layers and addresses',
  blurb: 'How a message is wrapped for its journey, and how every device is found.',
  lessons: [
    {
      id: 'packets-layers',
      title: 'Packets and layers',
      summary: 'Each layer wraps the data in its own envelope',
      points: [
        'Networks split work into layers. Each layer solves one problem and trusts the layer below it to deliver.',
        'Sending a web page, your data is wrapped by TCP (which adds port numbers and a sequence number), then by IP (which adds the source and destination addresses), then by Wi-Fi or Ethernet (which adds the hardware address of the next device).',
        'Each router unwraps only the outer envelope, reads the IP address, and wraps it again for the next hop. The inner layers travel untouched.',
      ],
      steps: () => [
        step('Four layers, from your data at the top to the radio or cable at the bottom.', tbl(LAYERS, ['layer', 'examples', 'adds'])),
        step('Your browser hands over the data: a request for a page.', tbl([['data', 'GET /index.html']], ['part', 'contents'], [0], 'The packet so far')),
        step('TCP adds a header with ports and a sequence number.', tbl([['TCP header', 'port 52114 → 443, seq 1'], ['data', 'GET /index.html']], ['part', 'contents'], [0], 'The packet so far')),
        step('IP adds the source and destination addresses.', tbl([['IP header', '192.168.1.20 → 93.184.216.34'], ['TCP header', 'port 52114 → 443, seq 1'], ['data', 'GET /index.html']], ['part', 'contents'], [0], 'The packet so far')),
        step('Wi-Fi adds the hardware (MAC) address of the router, the next hop. Now it can be sent.', tbl([['Wi-Fi header', 'to router a4:91:…'], ['IP header', '192.168.1.20 → 93.184.216.34'], ['TCP header', 'port 52114 → 443, seq 1'], ['data', 'GET /index.html']], ['part', 'contents'], [0], 'The packet so far')),
      ],
    },
    {
      id: 'ipv4',
      title: 'IP addresses',
      summary: 'Four numbers that say which network and which device',
      points: [
        'An IPv4 address is 32 bits, written as four numbers from 0 to 255, like 192.168.1.20.',
        'The first part names the network and the rest names a device on it. Devices on the same network talk directly; anything else goes via the router.',
        'Some ranges are private and reused in every home: 10.x.x.x, 172.16–31.x.x and 192.168.x.x. They never appear on the public internet.',
      ],
      steps: () => [
        step('192.168.1.20 is really 32 bits, shown as four bytes.', tbl([['192', '11000000'], ['168', '10101000'], ['1', '00000001'], ['20', '00010100']], ['decimal', 'binary'])),
        step('With a /24 network, the first three bytes name the network and the last byte names the device.', tbl([['192.168.1', 'network'], ['20', 'device']], ['part', 'means'], [0])),
        step('Your laptop and phone share 192.168.1, so they talk directly through the switch.', lan({ tone: { pc: 'active', ph: 'found' }, packets: [pk('pc', 'sw', 'to .31'), pk('sw', 'ph', 'to .31')] })),
        step('A different network, such as 93.184.216.34, means: send it to the router.', lan({ tone: { pc: 'active', rt: 'compare' }, packets: [pk('pc', 'sw', 'to 93.…'), pk('sw', 'rt', 'to 93.…')] })),
        step('Private ranges you will meet at home and at work.', tbl([['10.0.0.0/8', 'large offices'], ['172.16.0.0/12', 'cloud networks'], ['192.168.0.0/16', 'home routers']], ['range', 'typical use'])),
      ],
    },
    {
      id: 'subnets',
      title: 'Subnets and CIDR',
      summary: 'The number after the slash says how many bits name the network',
      points: [
        'CIDR notation such as 192.168.1.0/24 means: the first 24 bits are the network, the last 8 bits are for devices.',
        'Each bit you give to devices doubles their number. A /24 has 256 addresses; two are reserved (the network itself and broadcast), leaving 254 for devices.',
        'Smaller numbers after the slash mean bigger networks: a /16 has 65,536 addresses.',
      ],
      code: 'addresses = 2 ^ (32 − prefix)\n/24 → 2^8 = 256 (254 usable)\n/28 → 2^4 = 16 (14 usable)',
      steps: () => [
        step('The prefix splits 32 bits between network and devices.', meter([{ label: 'network', value: 24, display: '24 bits', tone: 'active' }, { label: 'devices', value: 8, display: '8 bits', tone: 'found' }], { max: 32, title: '192.168.1.0/24' })),
        step('Addresses per prefix: every bit moved to devices doubles them.', tbl([['/30', 4, 2], ['/28', 16, 14], ['/24', 256, 254], ['/16', '65,536', '65,534']], ['prefix', 'addresses', 'usable'], [2])),
        step('192.168.1.0/28 covers .0 to .15: .0 names the network, .15 is broadcast, .1–.14 are for devices.', tbl([['.0', 'network'], ['.1 – .14', 'devices'], ['.15', 'broadcast']], ['address', 'use'], [1], undefined, 'found')),
      ],
    },
    {
      id: 'mac-arp',
      title: 'MAC addresses and ARP',
      summary: 'Finding the hardware address that goes with an IP address',
      points: [
        'Every network card has a MAC address, like a4:91:b1:02:7c:10. Wi-Fi and Ethernet deliver frames by MAC address, not IP.',
        'To send to 192.168.1.31, your laptop must learn its MAC address first. It shouts an ARP request to everyone: who has .31?',
        'Only the phone answers. The laptop caches the answer for a few minutes so it does not have to ask again.',
      ],
      steps: () => [
        step('The laptop knows the phone’s IP address but not its MAC address.', lan({ tone: { pc: 'active' } })),
        step('ARP request, sent to everyone: who has 192.168.1.31?', lan({ tone: { pc: 'active', ph: 'compare', rt: 'compare' }, packets: [evt('pc', 'sw', 'who has .31?'), evt('sw', 'ph', 'who has .31?'), evt('sw', 'rt', 'who has .31?')] })),
        step('Only the phone answers, with its MAC address.', lan({ tone: { ph: 'found' }, packets: [res('ph', 'sw', '.31 is 3c:22:…'), res('sw', 'pc', '.31 is 3c:22:…')] })),
        step('The laptop stores it in its ARP cache and sends the real data.', lan({ tone: { pc: 'done', ph: 'found' }, sub: { pc: 'cache: .31 = 3c:22:…' }, packets: [pk('pc', 'sw', 'data'), pk('sw', 'ph', 'data')] })),
      ],
    },
    {
      id: 'ipv6',
      title: 'IPv6',
      summary: 'Addresses long enough for every device on Earth',
      points: [
        'IPv4 has about 4.3 billion addresses, fewer than the devices in use. NAT stretched them; IPv6 fixes it.',
        'An IPv6 address is 128 bits, written as eight groups of hex digits, such as 2001:db8::8a2e:370:7334. A double colon stands for a run of zeros.',
        'Most phones and home routers already use IPv6 alongside IPv4, and devices can configure their own addresses automatically.',
      ],
      steps: () => [
        step('IPv4 compared with IPv6.', meter([{ label: 'IPv4', value: 32, display: '32 bits, 4.3 billion', tone: 'visited' }, { label: 'IPv6', value: 128, display: '128 bits, 3.4 × 10³⁸', tone: 'active' }], { max: 128 })),
        step('Writing an IPv6 address: zeros in each group can be dropped, and one run of zero groups becomes ::.', tbl([['2001:0db8:0000:0000:0000:8a2e:0370:7334', 'full'], ['2001:db8:0:0:0:8a2e:370:7334', 'leading zeros dropped'], ['2001:db8::8a2e:370:7334', 'zeros run shortened']], ['address', 'form'], [2])),
      ],
    },
  ],
};

/* ---------------- Chapter 2: across the internet ---------------- */

const path = scene(
  [node('pc', 'Laptop', 'client', 0, 0.5), node('home', 'Home router', 'gateway', 0.27, 0.5, { w: 92 }), node('isp', 'ISP router', 'gateway', 0.52, 0.12, { w: 88 }), node('core', 'Backbone', 'globe', 0.75, 0.5, { w: 84 }), node('srv', 'Server', 'server', 1, 0.5)],
  [link('pc', 'home'), link('home', 'isp'), link('isp', 'core'), link('core', 'srv')],
  0.55,
);

const home = scene(
  [node('pc', 'Laptop', 'client', 0, 0.12, { sub: '192.168.1.20' }), node('ph', 'Phone', 'phone', 0, 0.88, { sub: '192.168.1.31' }), node('rt', 'Router', 'gateway', 0.5, 0.5, { sub: 'public 81.2.69.160' }), node('srv', 'Server', 'server', 1, 0.5, { sub: '93.184.216.34' })],
  [link('pc', 'rt'), link('ph', 'rt'), link('rt', 'srv')],
  0.6,
);

const dhcp = scene([node('ph', 'New phone', 'phone', 0, 0.5, { sub: 'no address' }), node('rt', 'Router (DHCP)', 'gateway', 1, 0.5, { w: 110 })], [link('ph', 'rt')], 0.4);

const ch2: Chapter = {
  id: 'routing',
  title: 'Across the internet',
  blurb: 'Routers, home networks, and how a device gets an address.',
  lessons: [
    {
      id: 'routers',
      title: 'Routers and hops',
      summary: 'Each router only decides the next step',
      points: [
        'No router knows the whole path. Each looks at the destination address, checks its routing table, and passes the packet one hop closer.',
        'Every packet carries a TTL (time to live) counter. Each router lowers it by one; at zero the packet is thrown away, so a routing loop cannot trap it forever.',
        'Packets from the same download may take different paths and arrive out of order. TCP puts them back in order.',
      ],
      steps: () => {
        const hops = [pk('pc', 'home', 'TTL 64'), pk('home', 'isp', 'TTL 63'), pk('isp', 'core', 'TTL 62'), pk('core', 'srv', 'TTL 61')];
        return [
          at(path, 'A packet for 93.184.216.34 leaves your laptop.', { tone: { pc: 'active' }, packets: hops.slice(0, 1) }),
          at(path, 'Your home router knows only one way out: to your internet provider.', { tone: { home: 'active' }, packets: hops.slice(1, 2) }),
          at(path, 'The provider’s router looks up 93.184.0.0/16 in its table and picks a backbone link.', { tone: { isp: 'active' }, packets: hops.slice(2, 3) }),
          at(path, 'Hop by hop it arrives. Each hop lowered the TTL by one.', { tone: { srv: 'found' }, packets: hops.slice(3) }, { TTL: 61 }),
        ];
      },
    },
    {
      id: 'nat',
      title: 'NAT: sharing one public address',
      summary: 'Your router rewrites addresses so many devices share one',
      points: [
        'Your provider gives your home one public IPv4 address. Every device inside has a private address.',
        'When a device sends a packet out, the router swaps the private source address and port for its public address and a new port, and remembers the swap in a table.',
        'Replies come back to the public address; the router looks up the table and forwards them to the right device. Unsolicited traffic from outside has no entry, so it is dropped.',
      ],
      steps: () => [
        at(home, 'The laptop sends from 192.168.1.20 port 52114.', { tone: { pc: 'active' }, packets: [pk('pc', 'rt', 'from .20:52114')] }),
        at(home, 'The router rewrites it to 81.2.69.160 port 40001 and notes the mapping.', { tone: { rt: 'active' }, sub: { rt: '40001 → .20:52114' }, packets: [pk('rt', 'srv', 'from 81.2.69.160:40001')] }),
        at(home, 'The reply arrives for port 40001. The router looks it up and forwards it to the laptop.', { tone: { pc: 'found' }, sub: { rt: '40001 → .20:52114' }, packets: [res('srv', 'rt', 'to :40001'), res('rt', 'pc', 'to .20:52114')] }),
        at(home, 'A packet from outside with no matching entry is dropped. That is why NAT also acts as a basic shield.', { tone: { rt: 'swap' }, packets: [err('srv', 'rt', 'to :5000?')] }),
      ],
    },
    {
      id: 'dhcp',
      title: 'DHCP: getting an address',
      summary: 'Discover, offer, request, acknowledge',
      points: [
        'A device joining a network has no address yet. DHCP lets it borrow one from the router automatically.',
        'Four messages: the device broadcasts Discover, the server Offers an address, the device Requests it, and the server Acknowledges.',
        'The address is a lease for a set time, often a day. The device renews it before it runs out.',
      ],
      steps: () => [
        at(dhcp, 'Discover: is there a DHCP server here?', { tone: { ph: 'active' }, packets: [evt('ph', 'rt', 'DISCOVER')] }),
        at(dhcp, 'Offer: you can have 192.168.1.42.', { tone: { rt: 'active' }, packets: [res('rt', 'ph', 'OFFER .42')] }),
        at(dhcp, 'Request: I would like 192.168.1.42, please.', { tone: { ph: 'active' }, packets: [pk('ph', 'rt', 'REQUEST .42')] }),
        at(dhcp, 'Acknowledge: it is yours for 24 hours, with the router and DNS addresses included.', { tone: { ph: 'found' }, sub: { ph: '192.168.1.42' }, packets: [res('rt', 'ph', 'ACK, lease 24 h')] }),
      ],
    },
    {
      id: 'traceroute',
      title: 'Tracing the route',
      summary: 'Using TTL to reveal every hop',
      points: [
        'traceroute (tracert on Windows) sends packets with TTL 1, then 2, then 3. Each router that drops one sends back an error saying “time exceeded”, revealing itself.',
        'The time for each reply shows where the delay is, hop by hop.',
        'Some routers do not answer; they show as stars. The path can still be complete.',
      ],
      code: 'traceroute example.com\n 1  192.168.1.1     2 ms\n 2  10.12.0.1       9 ms\n 3  core-1.isp.net  14 ms\n 4  93.184.216.34   21 ms',
      steps: () => [
        at(path, 'TTL 1: the home router drops it and replies “time exceeded”. Hop 1 found.', { tone: { home: 'swap' }, packets: [pk('pc', 'home', 'TTL 1'), err('home', 'pc', 'expired')] }, { 'hop 1': '2 ms' }),
        at(path, 'TTL 2: it dies at the provider’s router. Hop 2 found.', { tone: { isp: 'swap' }, packets: [pk('home', 'isp', 'TTL 1'), err('isp', 'home', 'expired')] }, { 'hop 2': '9 ms' }),
        at(path, 'TTL 3 and 4 reveal the backbone and finally the server.', { tone: { core: 'done', srv: 'found' }, packets: [pk('core', 'srv', 'TTL 1'), res('srv', 'core', 'reply')] }, { 'hop 4': '21 ms' }),
      ],
    },
  ],
};

/* ---------------- Chapter 3: TCP and UDP ---------------- */

const conn = scene([node('c', 'Client', 'client', 0, 0.5, { sub: 'port 52114' }), node('s', 'Server', 'server', 1, 0.5, { sub: 'port 443' })], [link('c', 's')], 0.42);

const ch3: Chapter = {
  id: 'transport',
  title: 'TCP and UDP',
  blurb: 'Ports, connections, and delivering data reliably over an unreliable network.',
  lessons: [
    {
      id: 'ports',
      title: 'Ports',
      summary: 'One address, many conversations',
      points: [
        'An IP address finds the machine; a port number (0–65535) finds the program on it.',
        'Servers listen on well-known ports: 80 for HTTP, 443 for HTTPS, 22 for SSH, 53 for DNS. Your side uses a random high port for each connection.',
        'A connection is identified by four things: both addresses and both ports. That is how one browser can have dozens of connections open at once.',
      ],
      steps: () => [
        step('Well-known ports.', tbl([[80, 'HTTP'], [443, 'HTTPS'], [22, 'SSH'], [53, 'DNS'], [25, 'Email (SMTP)']], ['port', 'service'])),
        step('Two tabs to the same server are two connections, told apart by the client port.', tbl([['192.168.1.20', 52114, '93.184.216.34', 443], ['192.168.1.20', 52115, '93.184.216.34', 443]], ['your address', 'your port', 'server', 'port'], [1])),
      ],
    },
    {
      id: 'handshake',
      title: 'The TCP handshake',
      summary: 'SYN, SYN-ACK, ACK before any data',
      points: [
        'Before sending data, TCP sets up a connection with three messages, so both sides agree on starting sequence numbers.',
        'The client sends SYN, the server replies SYN-ACK, and the client confirms with ACK. Only then does the data flow.',
        'That costs one round trip before the first byte of data, which is why opening new connections is slow over long distances.',
      ],
      steps: () => [
        at(conn, 'SYN: I would like to talk. My numbers start at 1000.', { tone: { c: 'active' }, packets: [pk('c', 's', 'SYN seq=1000')] }),
        at(conn, 'SYN-ACK: fine, mine start at 5000, and I got your 1000.', { tone: { s: 'active' }, packets: [res('s', 'c', 'SYN-ACK 5000, ack 1001')] }),
        at(conn, 'ACK: got yours. The connection is open.', { tone: { c: 'done', s: 'done' }, packets: [pk('c', 's', 'ACK 5001')] }),
        at(conn, 'Now data flows, numbered so it can be put in order and checked.', { tone: { c: 'found', s: 'found' }, packets: [pk('c', 's', 'GET / (seq 1001)')] }),
      ],
    },
    {
      id: 'reliable',
      title: 'Reliable delivery',
      summary: 'Numbering, acknowledging and resending',
      points: [
        'Packets get lost. TCP numbers every byte, and the receiver acknowledges what it has received.',
        'If an acknowledgement does not arrive in time, the sender resends the missing piece.',
        'The receiver holds early arrivals until the gap is filled, so the program always reads data in order.',
      ],
      steps: () => [
        at(conn, 'Segments 1, 2 and 3 are sent.', { tone: { c: 'active' }, packets: [pk('c', 's', '#1'), pk('c', 's', '#2'), pk('c', 's', '#3')] }),
        at(conn, 'Segment 2 is lost on the way. The server got 1 and 3, so it acknowledges only up to 1.', { tone: { s: 'compare' }, sub: { s: 'have 1, 3' }, packets: [res('s', 'c', 'ACK 1')] }),
        at(conn, 'No ACK for 2 arrives in time, so the client resends it.', { tone: { c: 'swap' }, packets: [pk('c', 's', '#2 again')] }),
        at(conn, 'Now the server has 1, 2, 3 and acknowledges all three. The program reads them in order.', { tone: { s: 'found' }, sub: { s: 'have 1, 2, 3' }, packets: [res('s', 'c', 'ACK 3')] }),
      ],
    },
    {
      id: 'congestion',
      title: 'Flow and congestion control',
      summary: 'Sending as fast as the path allows, and backing off',
      points: [
        'The receiver advertises a window: how much data it can accept before it must acknowledge. That stops a fast sender drowning a slow receiver.',
        'TCP also guesses how much the network can carry. It starts small and doubles each round trip (slow start), then grows gently.',
        'When a packet is lost, TCP takes it as a sign of congestion and cuts its rate, then grows again.',
      ],
      steps: () => {
        const w = [1, 2, 4, 8, 16, 8, 9, 10];
        return w.map((v, i) =>
          step(
            i < 5 ? `Round trip ${i + 1}: ${v} segment${v > 1 ? 's' : ''} in flight. Slow start doubles each time.` : i === 5 ? 'A loss: the window is halved.' : `Growing gently again: ${v}.`,
            meter(w.slice(0, i + 1).map((x, k) => ({ label: `RTT ${k + 1}`, value: x, display: String(x), tone: (k === 5 ? 'swap' : k === i ? 'active' : 'done') as Tone })), { max: 16, title: 'Segments in flight' }),
          ),
        );
      },
    },
    {
      id: 'udp',
      title: 'UDP',
      summary: 'Fast, simple, no guarantees',
      points: [
        'UDP just sends packets. No handshake, no acknowledgements, no resending, no ordering.',
        'That suits things where late data is useless anyway: voice and video calls, games, live streams, and DNS lookups.',
        'Programs that need some reliability over UDP build their own. QUIC, used by HTTP/3, is one example.',
      ],
      steps: () => [
        at(conn, 'UDP: no handshake. The first packet already carries data.', { tone: { c: 'active' }, packets: [pk('c', 's', 'voice 1'), pk('c', 's', 'voice 2'), pk('c', 's', 'voice 3')] }),
        at(conn, 'Packet 2 is lost. Nobody resends it; the call has a tiny gap and carries on.', { tone: { s: 'compare' }, sub: { s: 'got 1, 3' } }),
        step('TCP or UDP?', tbl([['web pages, files, email', 'TCP'], ['video calls, games', 'UDP'], ['DNS lookups', 'UDP (usually)'], ['HTTP/3', 'QUIC over UDP']], ['use', 'transport'])),
      ],
    },
  ],
};

/* ---------------- Chapter 4: names and the web ---------------- */

const dns = scene(
  [node('pc', 'Browser', 'client', 0, 0.5), node('res', 'Resolver', 'dns', 0.38, 0.5, { sub: 'your ISP' }), node('root', 'Root server', 'globe', 0.8, 0.0, { w: 116 }), node('tld', '.com server', 'dns', 1, 0.5, { w: 112 }), node('auth', 'example.com', 'server', 0.8, 1, { w: 124 })],
  [link('pc', 'res'), link('res', 'root'), link('res', 'tld'), link('res', 'auth')],
  0.6,
);

const web = scene([node('b', 'Browser', 'client', 0, 0.5), node('s', 'Web server', 'server', 1, 0.5, { w: 96 })], [link('b', 's')], 0.42);

const ch4: Chapter = {
  id: 'web',
  title: 'Names and the web',
  blurb: 'DNS, HTTP and TLS: what happens when you open a web page.',
  lessons: [
    {
      id: 'dns',
      title: 'How DNS finds a name',
      summary: 'From example.com to an IP address in a few questions',
      points: [
        'DNS turns names into addresses. Your device asks a resolver, usually run by your provider or a public service.',
        'If the resolver does not have the answer cached, it asks a root server, which points to the .com servers, which point to example.com’s own name server, which gives the address.',
        'Every answer comes with a time to live, so resolvers and devices can cache it. Most lookups never leave your router or resolver.',
      ],
      time: 'Cached: under 1 ms. Uncached: 20–120 ms.',
      steps: () => [
        at(dns, 'The browser asks the resolver: where is example.com?', { tone: { pc: 'active' }, packets: [pk('pc', 'res', 'example.com?')] }),
        at(dns, 'Not in its cache, so it asks a root server, which says: ask the .com servers.', { tone: { res: 'active', root: 'compare' }, packets: [pk('res', 'root', 'example.com?'), res('root', 'res', 'try .com')] }),
        at(dns, 'The .com server says: ask example.com’s own name server.', { tone: { res: 'active', tld: 'compare' }, packets: [pk('res', 'tld', 'example.com?'), res('tld', 'res', 'ask ns1')] }),
        at(dns, 'That server knows: 93.184.216.34. The resolver caches it and answers.', { tone: { auth: 'found', pc: 'found' }, packets: [pk('res', 'auth', 'example.com?'), res('auth', 'res', '93.184.216.34'), res('res', 'pc', '93.184.216.34')] }),
      ],
    },
    {
      id: 'records',
      title: 'DNS records',
      summary: 'A, AAAA, CNAME, MX and TXT',
      points: [
        'A DNS zone is a list of records. Each has a name, a type, a value and a time to live.',
        'A and AAAA give IPv4 and IPv6 addresses. CNAME points one name at another. MX says which servers take email. TXT holds text, often used to prove you own a domain.',
        'Changing a record takes effect as old cached copies expire, which is why lowering the TTL before a move helps.',
      ],
      steps: () => [
        step('Records for example.com. Each row is one record: a type, a name and a value.', tbl([['A', 'example.com', '93.184.216.34'], ['AAAA', 'example.com', '2606:2800:220:1::'], ['CNAME', 'www.example.com', 'example.com'], ['MX', 'example.com', 'mail.example.com'], ['TXT', 'example.com', 'v=spf1 …']], ['type', 'name', 'value'])),
        step('Looking up www.example.com: the CNAME says “ask for example.com instead”, and its A record gives the address.', tbl([['1', 'www.example.com', 'CNAME → example.com'], ['2', 'example.com', 'A → 93.184.216.34']], ['ask', 'name', 'answer'])),
        step('Sending email to someone@example.com: the mail server looks up the MX record, then the A record of the server it names.', tbl([['1', 'example.com', 'MX → mail.example.com'], ['2', 'mail.example.com', 'A → 93.184.216.40']], ['ask', 'name', 'answer'])),
        step('Every record has a TTL in seconds. Resolvers keep a copy that long, so a change can take up to the TTL to reach everyone.', tbl([['A', 'example.com', '3600 s = 1 hour'], ['A, before a move', 'example.com', '300 s = 5 minutes']], ['type', 'name', 'TTL'])),
      ],
    },
    {
      id: 'http',
      title: 'HTTP requests and responses',
      summary: 'A method, a path, headers, and a status code back',
      points: [
        'HTTP is plain messages. A request has a method (GET to read, POST to send), a path, and headers such as the host name and cookies.',
        'The response starts with a status code: 200 OK, 301 moved, 404 not found, 500 server error. Then headers, then the body, such as HTML.',
        'Each page usually needs many requests: the HTML, then its styles, scripts and images.',
      ],
      code: 'GET /index.html HTTP/1.1\nHost: example.com\nAccept: text/html\n\nHTTP/1.1 200 OK\nContent-Type: text/html\nContent-Length: 1256',
      steps: () => [
        at(web, 'GET /index.html, with headers saying which site and what formats are accepted.', { tone: { b: 'active' }, packets: [pk('b', 's', 'GET /index.html')] }),
        at(web, '200 OK, then the HTML.', { tone: { s: 'found' }, packets: [res('s', 'b', '200 OK + HTML')] }),
        at(web, 'The HTML mentions a stylesheet and an image, so the browser asks for those too.', { tone: { b: 'active' }, packets: [pk('b', 's', 'GET /style.css'), pk('b', 's', 'GET /logo.png')] }),
        step('Status codes by first digit.', tbl([['2xx', 'success', '200 OK'], ['3xx', 'go elsewhere', '301 Moved'], ['4xx', 'your mistake', '404 Not Found'], ['5xx', 'server’s mistake', '500 Internal Error']], ['class', 'meaning', 'example'])),
      ],
    },
    {
      id: 'tls',
      title: 'HTTPS and TLS',
      summary: 'Proving who the server is, then encrypting everything',
      points: [
        'HTTPS is HTTP inside a TLS connection. TLS does two jobs: it proves you are talking to the real site, and it encrypts everything after.',
        'The server shows a certificate signed by an authority your device already trusts. Your browser checks the name and the signature.',
        'Both sides then agree a fresh secret key using key exchange; even someone recording all traffic cannot work it out. TLS 1.3 does this in one round trip.',
      ],
      steps: () => [
        at(web, 'Client hello: the versions and ciphers I support, and my half of a key exchange.', { tone: { b: 'active' }, packets: [pk('b', 's', 'hello + key share')] }),
        at(web, 'Server hello: its key share and its certificate for example.com.', { tone: { s: 'active' }, packets: [res('s', 'b', 'key share + certificate')] }),
        at(web, 'The browser checks the certificate’s name and signature. Both sides compute the same secret key.', { tone: { b: 'done', s: 'done' }, sub: { b: 'certificate OK' } }),
        at(web, 'From here every request and response is encrypted.', { tone: { b: 'found', s: 'found' }, packets: [pk('b', 's', '🔒 GET /'), res('s', 'b', '🔒 200 OK')] }),
      ],
    },
    {
      id: 'http-versions',
      title: 'HTTP/1.1, HTTP/2 and HTTP/3',
      summary: 'Fewer connections and less waiting',
      points: [
        'HTTP/1.1 sends one request at a time on a connection, so browsers open several connections in parallel.',
        'HTTP/2 sends many requests at once over one connection, interleaved, and compresses headers.',
        'HTTP/3 runs over QUIC on UDP. A lost packet no longer holds up unrelated requests, and connecting takes fewer round trips.',
      ],
      steps: () => [
        step('HTTP/1.1: one request after another on each connection.', spans([{ label: 'html', s: 0, e: 3, tone: 'active' }, { label: 'css', s: 3, e: 5, tone: 'compare' }, { label: 'js', s: 5, e: 8, tone: 'visited' }, { label: 'img', s: 8, e: 11, tone: 'done' }], 0, 12, { title: 'One connection (ms ×10)' })),
        step('HTTP/2: the same four requests share one connection at the same time.', spans([{ label: 'html', s: 0, e: 3, tone: 'active' }, { label: 'css', s: 0.5, e: 3.5, tone: 'compare' }, { label: 'js', s: 1, e: 4.5, tone: 'visited' }, { label: 'img', s: 1.5, e: 5, tone: 'done' }], 0, 12, { title: 'One connection (ms ×10)' })),
        step('Round trips before the first request is sent.', tbl([['HTTP/1.1 + TLS 1.3', '2'], ['HTTP/2 + TLS 1.3', '2'], ['HTTP/3 (QUIC)', '1, or 0 when resuming']], ['version', 'round trips'], [2], undefined, 'found')),
      ],
    },
    {
      id: 'websockets',
      title: 'WebSockets',
      summary: 'One connection that stays open both ways',
      points: [
        'HTTP is request then response. For chat, games and live dashboards, the server needs to send whenever something happens.',
        'A WebSocket starts as an HTTP request asking to upgrade. Once accepted, the same TCP connection stays open and either side can send messages at any time.',
        'Keep-alive pings stop routers and proxies closing an idle connection.',
      ],
      steps: () => [
        at(web, 'An ordinary HTTP request asks to upgrade to a WebSocket.', { tone: { b: 'active' }, packets: [pk('b', 's', 'GET /chat, Upgrade')] }),
        at(web, '101 Switching Protocols: the connection now stays open.', { tone: { s: 'active' }, packets: [res('s', 'b', '101 Switching')] }),
        at(web, 'Both sides send whenever they like, with no new requests.', { tone: { b: 'found', s: 'found' }, packets: [evt('s', 'b', 'new message'), pk('b', 's', 'typing…')] }),
      ],
    },
  ],
};

/* ---------------- Chapter 5: links, speed and safety ---------------- */

const sw = scene(
  [node('a', 'PC A', 'client', 0, 0.1, { sub: 'aa:01' }), node('b', 'PC B', 'client', 0, 0.9, { sub: 'bb:02' }), node('s', 'Switch', 'lb', 0.5, 0.5), node('c', 'PC C', 'client', 1, 0.1, { sub: 'cc:03' }), node('d', 'Printer', 'file', 1, 0.9, { sub: 'dd:04' })],
  [link('a', 's'), link('b', 's'), link('s', 'c'), link('s', 'd')],
  0.6,
);

const fw = scene([node('net', 'Internet', 'globe', 0, 0.5), node('fw', 'Firewall', 'shield', 0.5, 0.5), node('srv', 'Web server', 'server', 1, 0.5, { w: 96 })], [link('net', 'fw'), link('fw', 'srv')], 0.45);

const ch5: Chapter = {
  id: 'links',
  title: 'Links, speed and safety',
  blurb: 'Switches and Wi-Fi, what speed really means, and firewalls.',
  lessons: [
    {
      id: 'switches',
      title: 'Switches learn addresses',
      summary: 'Sending each frame only where it needs to go',
      points: [
        'A switch connects devices on one network. It learns which MAC address lives on which port by watching the source of every frame.',
        'Once it knows, it sends each frame only out of the right port. Until then, it floods the frame to every port.',
        'That keeps traffic private between the two devices talking, and lets many pairs talk at full speed at the same time.',
      ],
      steps: () => [
        at(sw, 'A sends to the printer. The switch learns that aa:01 is on A’s port, but does not know the printer yet, so it floods.', { tone: { a: 'active', s: 'compare' }, sub: { s: 'aa:01 → port 1' }, packets: [pk('a', 's', 'to dd:04'), evt('s', 'b', 'flood'), evt('s', 'c', 'flood'), pk('s', 'd', 'to dd:04')] }),
        at(sw, 'The printer replies. Now the switch knows both and sends the reply only to A.', { tone: { d: 'active', s: 'done' }, sub: { s: '2 addresses known' }, packets: [res('d', 's', 'to aa:01'), res('s', 'a', 'to aa:01')] }),
        at(sw, 'B and C can talk at the same moment without getting in the way.', { tone: { b: 'found', c: 'found' }, packets: [pk('b', 's', 'to cc:03'), pk('s', 'c', 'to cc:03')] }),
      ],
    },
    {
      id: 'wifi',
      title: 'Wi-Fi',
      summary: 'Sharing the air, one speaker at a time',
      points: [
        'Wi-Fi devices share radio channels. Only one can transmit on a channel at a time, so each listens first and waits for a quiet moment.',
        'The 2.4 GHz band reaches further through walls; 5 and 6 GHz are faster but shorter range.',
        'Speed drops with distance and walls, and with every device and neighbour sharing your channel. A wired connection avoids both.',
      ],
      steps: () => [
        step('Bands compared.', tbl([['2.4 GHz', 'longest', 'slowest', 'crowded'], ['5 GHz', 'medium', 'fast', 'many channels'], ['6 GHz', 'shortest', 'fastest', 'newest devices only']], ['band', 'range', 'speed', 'note'])),
        step('Typical real speed as you move away from the router (5 GHz).', meter([{ label: 'same room', value: 600, display: '600 Mb/s', tone: 'found' }, { label: 'one wall', value: 350, display: '350 Mb/s', tone: 'active' }, { label: 'two floors', value: 80, display: '80 Mb/s', tone: 'compare' }], { max: 600 })),
      ],
    },
    {
      id: 'speed',
      title: 'Bandwidth and latency',
      summary: 'How much fits through, and how long it takes',
      points: [
        'Bandwidth is how many bits per second a link carries. Latency is how long one bit takes to arrive. They are different, and both matter.',
        'Downloading a big file depends on bandwidth. Loading a web page, made of many small round trips, depends mostly on latency.',
        'Light in fibre takes about 5 ms per 1,000 km, so a round trip across an ocean always costs tens of milliseconds, however fast the connection.',
      ],
      code: 'time = latency + size ÷ bandwidth\n100 MB at 100 Mb/s ≈ 8 s\n10 KB at 100 Mb/s ≈ 1 ms + latency',
      steps: () => [
        step('Round-trip times you can expect.', meter([{ label: 'same Wi-Fi', value: 3, display: '1–5 ms', tone: 'found' }, { label: 'same city', value: 10, display: '5–15 ms', tone: 'done' }, { label: 'across a continent', value: 70, display: '50–90 ms', tone: 'active' }, { label: 'across the world', value: 250, display: '200–300 ms', tone: 'swap' }], { max: 250 })),
        step('A 100 MB download: bandwidth decides it.', tbl([['10 Mb/s', '80 s'], ['100 Mb/s', '8 s'], ['1 Gb/s', '0.8 s']], ['bandwidth', 'time'])),
      ],
    },
    {
      id: 'firewalls',
      title: 'Firewalls',
      summary: 'Rules about which traffic may pass',
      points: [
        'A firewall checks each connection against rules: addresses, ports and direction, and lets it through or drops it.',
        'A good default is to deny everything incoming, then allow only what a service needs, such as port 443 to a web server.',
        'Firewalls track connections, so replies to traffic you started are allowed back in automatically.',
      ],
      steps: () => [
        step('Rules for a web server.', tbl([['allow', 'in', '443', 'HTTPS'], ['allow', 'in', '22', 'SSH, office IP only'], ['deny', 'in', 'any', 'everything else']], ['action', 'direction', 'port', 'note'])),
        at(fw, 'A request to port 443 matches the first rule and is let through.', { tone: { fw: 'done', srv: 'found' }, packets: [pk('net', 'fw', ':443'), pk('fw', 'srv', ':443')] }),
        at(fw, 'A probe to port 3306 (a database) matches no allow rule and is dropped.', { tone: { fw: 'swap' }, packets: [err('net', 'fw', ':3306')] }),
      ],
    },
  ],
};

export const chapters: Chapter[] = [ch1, ch2, ch3, ch4, ch5];
