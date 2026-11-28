import type { RichLesson } from '../courses';
import { modelFor, sceneDef, type ModelDef } from './catalog';

export type Source3D = { label: string; def: ModelDef };

const memo = new Map<string, Source3D[]>();

/** The 3D views a lesson offers: its own scene first, then workbench models. Stable per lesson object. */
export function sources3d(lesson: RichLesson): Source3D[] {
  const key = lesson.id + '|' + JSON.stringify(lesson.doc.views.model ?? null).length;
  const hit = memo.get(key);
  if (hit) return hit;
  const out: Source3D[] = [];
  const mv = lesson.doc.views.model;
  if (mv?.scene) out.push({ label: 'This circuit', def: sceneDef(`scene:${lesson.id}`, lesson.title, mv.scene) });
  for (const k of mv?.models ?? []) {
    const d = modelFor(k);
    if (d) out.push({ label: d.name, def: d });
  }
  memo.set(key, out);
  return out;
}
