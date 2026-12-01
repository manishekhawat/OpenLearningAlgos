/**
 * Content integrity. index.json is signed with an Ed25519 key held by the publisher
 * (scripts/build-content.ts signs it into index.sig); each module's `version` is the
 * first 16 hex digits of the SHA-512 of its exact file text. The app only accepts
 * downloads that match both, so a tampered or half-written file is never used.
 */
import nacl from 'tweetnacl';

/** Public half of the content signing key (base64, raw 32 bytes). */
export const CONTENT_PUBLIC_KEY = 'f3AfzuJAqN9wEOLSauB6iJRJe0TF8ZK06Lcxgl7mNOw=';

const enc = (s: string) => {
  // UTF-8 encode without TextEncoder (not on every Hermes build).
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00);
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(out);
};

const b64 = (s: string) => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const n = (A.indexOf(clean[i]) << 18) | (A.indexOf(clean[i + 1]) << 12) | ((A.indexOf(clean[i + 2]) & 63) << 6) | (A.indexOf(clean[i + 3]) & 63);
    out.push((n >> 16) & 255);
    if (clean[i + 2] !== undefined) out.push((n >> 8) & 255);
    if (clean[i + 3] !== undefined) out.push(n & 255);
  }
  return Uint8Array.from(out);
};

/** True when `sig` (base64) is a valid signature of `text` by the publisher. */
export function signedByPublisher(text: string, sig: string): boolean {
  try {
    return nacl.sign.detached.verify(enc(text), b64(sig.trim()), b64(CONTENT_PUBLIC_KEY));
  } catch {
    return false;
  }
}

/** The version string a module file must have: SHA-512 prefix of its text. */
export function versionOf(text: string): string {
  const h = nacl.hash(enc(text));
  let s = '';
  for (let i = 0; i < 8; i++) s += h[i].toString(16).padStart(2, '0');
  return s;
}
