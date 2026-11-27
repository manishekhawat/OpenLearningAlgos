import type { Pt } from './types';

/** Terminal positions for a transistor placed at `at`: base, collector, emitter. */
export const tPins = (at: Pt) => ({ b: [at[0] - 1, at[1]] as Pt, c: [at[0] + 0.35, at[1] - 1] as Pt, e: [at[0] + 0.35, at[1] + 1] as Pt });
