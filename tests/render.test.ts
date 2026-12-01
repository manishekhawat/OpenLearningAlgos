import { describe, expect, it } from 'vitest';
import { fitZoom, prepare, render } from '../src/three/geo';
import { models } from '../src/three/catalog';

// Each frame is drawn as SVG on the phone, so the number of shapes is the frame budget.
const MAX_PATHS = 1500;

describe('3D models', () => {
  for (const def of models)
    it(`${def.key} renders within budget`, () => {
      const p = prepare(def.build(true));
      const cam = { yaw: def.yaw ?? -0.5, el: def.el ?? 0.8, w: 390, h: 320 };
      const z = def.zoom ?? fitZoom(p, cam);
      expect(z).toBeGreaterThan(0.5);
      const t0 = performance.now();
      const f = render(p, { ...cam, zoom: z });
      const ms = performance.now() - t0;
      expect(f.items.filter((i) => i.kind === 'path').length).toBeLessThan(MAX_PATHS);
      expect(ms).toBeLessThan(250);
      for (const c of f.callouts) expect(Number.isFinite(c.x) && Number.isFinite(c.y)).toBe(true);
      if (def.steps) for (const s of def.steps) expect(() => prepare(def.build(false, s.upto))).not.toThrow();
    });
});
