/**
 * Cross-checks the in-app solver against ngspice (circuit-sim skill: one
 * parametric source of truth, the other view generated from it). Each SimConfig
 * is turned into a SPICE deck with the same LED model, solved with `.op`, and
 * every element current is compared.
 *
 *   npx tsx scripts/spice-check.ts content-src
 */
import { execFileSync } from 'child_process';
import { readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { SimConfig } from '../src/content/schema';
import { solve } from '../src/content/sim';

function deck(cfg: SimConfig, choice: Record<string, number>): string {
  const s = solve(cfg, choice, true);
  const lines = ['* generated from SimConfig', '.model DI D(IS=1e-14 N=0.005)'];
  const node = (n: string) => (n === '0' ? '0' : `n_${n.replace(/\W/g, '_')}`);
  for (const e of cfg.elements) {
    const p = s.val[e.id];
    if (e.kind === 'V') lines.push(`V${e.id} ${node(e.a)} ${node(e.b)} DC ${p.volts}`);
    if (e.kind === 'R') lines.push(`R${e.id} ${node(e.a)} ${node(e.b)} ${p.ohms}`);
    if (e.kind === 'SW') lines.push(p.closed ? `R${e.id} ${node(e.a)} ${node(e.b)} 0.01` : `R${e.id} ${node(e.a)} ${node(e.b)} 1e12`);
    if (e.kind === 'POT') {
      const pos = Math.min(0.999, Math.max(0.001, p.pos as number));
      lines.push(`R${e.id}aw ${node(e.a)} ${node(e.w)} ${(p.ohms as number) * pos}`, `R${e.id}wb ${node(e.w)} ${node(e.b)} ${(p.ohms as number) * (1 - pos)}`);
    }
    if (e.kind === 'LED') {
      // Ideal-ish diode, then the forward drop and series resistance.
      lines.push(`D${e.id} ${node(e.a)} ${node(e.id + '_d')} DI`, `VF${e.id} ${node(e.id + '_d')} ${node(e.id + '_k')} DC ${p.vf}`, `RL${e.id} ${node(e.id + '_k')} ${node(e.b)} 12`);
    }
  }
  lines.push('.op', '.control', 'op', 'print all', ...cfg.elements.filter((e) => e.kind === 'V').map((e) => `print i(V${e.id})`), ...cfg.elements.filter((e) => e.kind === 'LED').map((e) => `print i(VF${e.id})`), '.endc', '.end');
  return lines.join('\n');
}

const dir = process.argv[2] ?? 'content-src';
const sims: { name: string; cfg: SimConfig }[] = [];
const walk = (o: unknown, name: string) => {
  if (!o || typeof o !== 'object') return;
  const r = o as Record<string, unknown>;
  if (r.sim && typeof r.sim === 'object' && (r.sim as SimConfig).elements) sims.push({ name: `${name}:${String(r.id ?? '')}`, cfg: r.sim as SimConfig });
  for (const v of Object.values(r)) walk(v, typeof r.id === 'string' ? r.id : name);
};
const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.json'));
for (const f of files) walk(JSON.parse(readFileSync(join(dir, f), 'utf8')), f);

let worst = 0;
let cases = 0;
for (const { name, cfg } of sims) {
  const keys = Object.keys(cfg.values);
  let combos: Record<string, number>[] = [{}];
  for (const k of keys) combos = combos.flatMap((c) => cfg.values[k].map((_, i) => ({ ...c, [k]: i })));
  for (const c of combos) {
    writeFileSync('/tmp/check.cir', deck(cfg, c));
    const out = execFileSync('ngspice', ['-b', '/tmp/check.cir'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const s = solve(cfg, c, true);
    for (const e of cfg.elements) {
      if (e.kind !== 'V' && e.kind !== 'LED') continue;
      const tag = e.kind === 'V' ? `i(v${e.id.toLowerCase()})` : `i(vf${e.id.toLowerCase()})`;
      const m = new RegExp(`${tag.replace(/[()]/g, '\\$&')} = ([-0-9.e+]+)`).exec(out);
      if (!m) throw new Error(`no ${tag} in ngspice output for ${name}`);
      const spice = Math.abs(parseFloat(m[1]));
      const mine = Math.abs(s.i[e.id]);
      const err = Math.abs(spice - mine);
      worst = Math.max(worst, err);
      cases++;
      if (err > 0.0015) console.log('MISMATCH', name, JSON.stringify(c), e.id, 'spice', spice.toExponential(3), 'app', mine.toExponential(3));
    }
  }
}
console.log(`${sims.length} simulations, ${cases} currents compared, worst difference ${(worst * 1000).toFixed(3)} mA`);
