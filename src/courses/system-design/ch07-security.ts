import { code, grid, step } from '../../engine/build';
import type { Cell, Chapter } from '../../engine/types';
import type { Tone } from '../../theme';
import { err, link, node, pk, res, scene } from './kit';

export const security: Chapter = {
  id: 'security',
  title: 'Security',
  blurb: 'Proving who someone is, deciding what they may do, and keeping traffic private on the way.',
  lessons: [
    {
      id: 'authentication',
      title: 'Sessions and tokens',
      summary: 'After login, every request must prove who sent it',
      points: [
        'Authentication answers "who are you?" After a successful login, the server hands the client something to send with every later request, so the password is used once.',
        'With sessions, that is a random ID in a cookie, and the server looks it up in its session store. Easy to revoke: delete the session.',
        'With signed tokens such as JWTs, the token itself carries the user ID and an expiry, signed by the server. Any service can verify the signature without a lookup, but a token cannot easily be revoked before it expires, so keep lifetimes short.',
      ],
      steps: () => {
        const sc = scene([node('c', 'Browser', 'client', 0, 0.5, { w: 84 }), node('api', 'API', 'server', 0.55, 0.5, { w: 72 }), node('st', 'Sessions', 'key', 1, 0.5, { w: 90 })], [link('c', 'api'), link('api', 'st')], 0.34);
        return [
          step('You log in with your password. The server checks it against the stored hash, never the plain password.', sc({ hide: ['st'], tone: { api: 'active' }, packets: [pk('c', 'api', 'login')], links: { 'c-api': 'active' } })),
          step('Session style: the server creates a random session ID, stores it, and sets it as a cookie.', sc({ tone: { api: 'done', st: 'active' }, sub: { st: 'a91f → you' }, packets: [pk('api', 'st', 'save'), res('api', 'c', 'cookie')], links: { 'api-st': 'active', 'c-api': 'done' } })),
          step('Each request sends the cookie, and the server looks it up. Logging out deletes the entry, and the cookie becomes useless.', sc({ tone: { api: 'active', st: 'done' }, sub: { st: 'a91f → you' }, packets: [pk('c', 'api', 'a91f'), pk('api', 'st', 'who?'), res('st', 'api', 'you')], links: { 'c-api': 'active', 'api-st': 'done' } })),
          step('Token style: instead, the server returns a signed token that holds your ID and an expiry.', code(['header   { "alg": "HS256" }', 'payload  { "sub": "user_1", "exp": 1767225600 }', 'signature  HMAC(header + payload, server secret)'], 1, 'A JWT has three parts')),
          step('Any service can check the signature with the shared key and trust the payload. No lookup, which suits many services.', sc({ hide: ['st'], tone: { api: 'found' }, sub: { api: 'signature ✓' }, packets: [pk('c', 'api', 'token'), res('api', 'c', '200')], links: { 'c-api': 'done' } })),
          step('Change one character of the payload and the signature no longer matches, so the token is rejected.', sc({ hide: ['st'], tone: { api: 'swap' }, sub: { api: 'signature ✗' }, packets: [pk('c', 'api', 'forged'), err('api', 'c', '401')], links: { 'c-api': 'swap' } })),
        ];
      },
    },
    {
      id: 'authorization',
      title: 'Permissions and roles',
      summary: 'Knowing who someone is does not decide what they may do',
      points: [
        'Authorization answers "may you do this?" It is checked on the server for every action, after authentication, never only by hiding buttons in the app.',
        'Role-based access control gives each user roles, such as viewer, editor or admin, and grants permissions to roles rather than to individuals.',
        'Also check ownership: an editor may edit documents, but only documents in their own workspace. Missing ownership checks are one of the most common security bugs.',
      ],
      steps: () => {
        const perms = ['read', 'edit', 'delete', 'billing'];
        const roles: [string, boolean[]][] = [
          ['viewer', [true, false, false, false]],
          ['editor', [true, true, false, false]],
          ['admin', [true, true, true, true]],
        ];
        const table = (hr?: number, hc?: number) =>
          grid(
            roles.map(([, can], r) => can.map((ok, c): Cell => ({ v: ok ? '✓' : '–', tone: (r === hr && c === hc ? (ok ? 'found' : 'swap') : r === hr ? 'visited' : ok ? 'done' : 'muted') as Tone }))),
            { rowHead: roles.map(([r]) => r), colHead: perms, title: 'Role → permission' },
          );
        return [
          step('Permissions belong to roles, and users get roles. Adding a new editor means giving one role, not ten permissions.', table()),
          step('Mira is an editor and tries to edit a document. Editors have "edit", so it is allowed.', table(1, 1), { user: 'Mira', role: 'editor' }),
          step('Mira tries to delete it. Editors lack "delete", so the server refuses with 403 Forbidden, even if someone re-enabled the hidden button.', table(1, 2), { user: 'Mira', role: 'editor' }),
          step('Raj, a viewer, can only read.', table(0, 0), { user: 'Raj', role: 'viewer' }),
          step('One more check: Mira may edit, but only documents in her workspace. Asking for /docs/991 in another team must fail, even with the right role.', table(1, 1), { user: 'Mira', doc: 'other team', result: '403' }),
        ];
      },
    },
    {
      id: 'https-tls',
      title: 'HTTPS and TLS',
      summary: 'Prove the server’s identity, agree on a secret key, then encrypt everything',
      points: [
        'Plain HTTP travels as readable text. Anyone on the path, like a café Wi-Fi or a compromised router, can read or change it.',
        'TLS fixes that. The server presents a certificate signed by an authority the browser already trusts, proving it really is shop.example. The two sides then agree on a fresh secret key that eavesdroppers cannot work out.',
        'Everything after that is encrypted with the shared key. Modern TLS 1.3 needs only one round trip to set this up.',
      ],
      steps: () => {
        const sc = scene([node('c', 'Browser', 'client', 0, 0.5, { w: 84 }), node('eve', 'Café Wi-Fi', 'globe', 0.5, 0.0, { w: 96 }), node('s', 'shop.example', 'server', 1, 0.5, { w: 108 })], [link('c', 's'), link('eve', 'c', { dashed: true }), link('eve', 's', { dashed: true })], 0.5);
        return [
          step('Over plain HTTP, your password travels as readable text, and anyone on the network path can see it.', sc({ tone: { eve: 'swap' }, sub: { eve: 'sees: hunter2' }, packets: [pk('c', 's', 'pw=hunter2')], links: { 'c-s': 'swap' } })),
          step('With TLS, the browser starts with a hello listing what it supports, plus its half of a key exchange.', sc({ tone: { s: 'active' }, packets: [pk('c', 's', 'hello')], links: { 'c-s': 'active' } })),
          step('The server replies with its half of the key exchange and its certificate, signed by an authority the browser trusts.', sc({ tone: { s: 'active', c: 'compare' }, packets: [res('s', 'c', 'cert')], links: { 'c-s': 'active' } })),
          step('The browser checks the signature, the name and the expiry. A fake server cannot produce a valid certificate for shop.example.', sc({ tone: { c: 'found' }, sub: { c: 'cert ✓' } })),
          step('Both sides now derive the same secret key from the exchange. The eavesdropper saw both halves but cannot compute the key.', sc({ tone: { c: 'done', s: 'done', eve: 'muted' }, sub: { c: 'key', s: 'key', eve: 'no key' } })),
          step('Every byte from here on is encrypted. The Wi-Fi sees only scrambled data.', sc({ tone: { c: 'done', s: 'done', eve: 'muted' }, sub: { eve: 'sees: 8f#Q…' }, packets: [pk('c', 's', '••••'), res('s', 'c', '••••')], links: { 'c-s': 'done' } })),
        ];
      },
    },
  ],
};
