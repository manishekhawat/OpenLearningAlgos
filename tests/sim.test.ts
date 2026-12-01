import { describe, expect, it } from 'vitest';
import { solve } from '../src/content/sim';
import type { SimConfig } from '../src/content/schema';

const panel = { type: 'circuit', parts: [], wires: [], cols: 4, rows: 4 } as unknown as SimConfig['panel'];

describe('circuit solver', () => {
  it('splits a voltage across two resistors', () => {
    const cfg = {
      elements: [
        { id: 'V1', kind: 'V', a: 'p', b: '0', volts: 9 },
        { id: 'R1', kind: 'R', a: 'p', b: 'm', ohms: 10000 },
        { id: 'R2', kind: 'R', a: 'm', b: '0', ohms: 5000 },
      ],
      values: {},
      panel,
    } as unknown as SimConfig;
    const s = solve(cfg, {}, true);
    expect(s.v.m).toBeCloseTo(3, 3);
    expect(s.i.R1).toBeCloseTo(9 / 15000, 6);
  });

  it('reads a pull-up as HIGH when open and LOW when the switch closes', () => {
    const cfg = {
      elements: [
        { id: 'V1', kind: 'V', a: 'p', b: '0', volts: 5 },
        { id: 'R1', kind: 'R', a: 'p', b: 'pin', ohms: 10000 },
        { id: 'SW1', kind: 'SW', a: 'pin', b: '0', closed: '$b' },
      ],
      values: { b: [false, true] },
      panel,
    } as unknown as SimConfig;
    expect(solve(cfg, { b: 0 }, true).v.pin).toBeCloseTo(5, 2);
    expect(solve(cfg, { b: 1 }, true).v.pin).toBeLessThan(0.01);
  });

  it('gives no current with the power off', () => {
    const cfg = {
      elements: [
        { id: 'V1', kind: 'V', a: 'p', b: '0', volts: 9 },
        { id: 'R1', kind: 'R', a: 'p', b: '0', ohms: 450 },
      ],
      values: {},
      panel,
    } as unknown as SimConfig;
    expect(Math.abs(solve(cfg, {}, false).i.R1 ?? 0)).toBeLessThan(1e-6);
    expect(solve(cfg, {}, true).i.R1).toBeCloseTo(0.02, 5);
  });
});
