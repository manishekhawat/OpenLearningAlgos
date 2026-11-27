import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { font, ink, radius, toneLegend, tones, type Tone } from '../theme';
import { PanelTitle } from './atoms';
import { ArrayView } from './panels/ArrayView';
import { GraphView } from './panels/GraphView';
import { ListView } from './panels/ListView';
import { StackView } from './panels/StackView';
import { BucketsView, CodeView, GridView, MeterView, SpansView } from './panels/TableViews';
import { TreeView } from './panels/TreeView';
import type { Panel, Step } from './types';

export const STAGE_PAD = 16;

function PanelView({ p, width }: { p: Panel; width: number }) {
  switch (p.type) {
    case 'array':
      return <ArrayView p={p} width={width} />;
    case 'list':
      return <ListView p={p} width={width} />;
    case 'stack':
      return <StackView p={p} width={width} />;
    case 'tree':
      return <TreeView p={p} width={width} />;
    case 'graph':
      return <GraphView p={p} width={width} />;
    case 'grid':
      return <GridView p={p} width={width} />;
    case 'buckets':
      return <BucketsView p={p} width={width} />;
    case 'meter':
      return <MeterView p={p} width={width} />;
    case 'spans':
      return <SpansView p={p} width={width} />;
    case 'code':
      return <CodeView p={p} width={width} />;
  }
}

export function tonesIn(step: Step): Tone[] {
  const seen = new Set<Tone>();
  const add = (t?: Tone) => t && t !== 'idle' && seen.add(t);
  for (const p of step.panels) {
    if (p.type === 'array') p.items.forEach((i) => add(i.tone));
    if (p.type === 'list') p.nodes.forEach((i) => add(i.tone));
    if (p.type === 'stack') p.items.forEach((i) => add(i.tone));
    if (p.type === 'tree') p.nodes.forEach((i) => add(i.tone));
    if (p.type === 'graph') p.nodes.forEach((i) => add(i.tone));
    if (p.type === 'grid') p.cells.forEach((r) => r.forEach((c) => add(c?.tone)));
    if (p.type === 'buckets') p.buckets.forEach((b) => b.items.forEach((i) => add(i.tone)));
    if (p.type === 'spans') p.rows.forEach((r) => add(r.tone));
  }
  const order: Tone[] = ['active', 'compare', 'swap', 'visited', 'done', 'found', 'muted'];
  return order.filter((t) => seen.has(t));
}

/** The dot-grid sheet the diagrams sit on. */
export function Stage({ step, width }: { step: Step; width: number }) {
  const inner = width - STAGE_PAD * 2;
  const [h, setH] = useState(200);
  const legend = tonesIn(step);
  return (
    <View
      onLayout={(e) => setH(e.nativeEvent.layout.height)}
      style={{ width, borderRadius: radius.stage, backgroundColor: ink.paper, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' }}
    >
      <Svg width={width} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <Pattern id="dots" x={0} y={0} width={14} height={14} patternUnits="userSpaceOnUse">
            <Circle cx={7} cy={7} r={0.9} fill={ink.paperDot} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width={width} height={h} fill="url(#dots)" />
      </Svg>
      <View style={{ padding: STAGE_PAD, gap: 20 }}>
        {step.panels.map((p, i) => (
          <View key={i}>
            {p.title ? <PanelTitle>{p.title}</PanelTitle> : null}
            <PanelView p={p} width={inner} />
          </View>
        ))}
      </View>
      {legend.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: STAGE_PAD, paddingBottom: 12, marginTop: -4 }}>
          {legend.map((t) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: t === 'found' ? tones[t].bg : tones[t].edge }} />
              <Text style={{ fontFamily: font.regular, fontSize: 12, color: ink.secondary }}>{toneLegend[t]}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
