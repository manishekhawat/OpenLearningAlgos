import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import { font, ink, packetColors, packetLegend, radius, sheet, toneLegend, tones, type PacketKind, type Tone } from '../theme';
import { PanelTitle } from './atoms';
import { ArrayView } from './panels/ArrayView';
import { CircuitView } from './panels/CircuitView';
import { FlowView } from './panels/FlowView';
import { GraphView } from './panels/GraphView';
import { ListView } from './panels/ListView';
import { StackView } from './panels/StackView';
import { BucketsView, CodeView, GridView, MeterView, SpansView } from './panels/TableViews';
import { TreeView } from './panels/TreeView';
import type { Panel, Step } from './types';

export const STAGE_PAD = 16;

function PanelView({ p, width, stepKey }: { p: Panel; width: number; stepKey: string }) {
  switch (p.type) {
    case 'circuit':
      return <CircuitView p={p} width={width} />;
    case 'flow':
      return <FlowView p={p} width={width} stepKey={stepKey} />;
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
    if (p.type === 'flow') p.nodes.forEach((i) => add(i.tone));
    if (p.type === 'circuit') p.parts.forEach((i) => add('tone' in i ? i.tone : undefined));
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

function packetsIn(step: Step): PacketKind[] {
  const seen = new Set<PacketKind>();
  for (const p of step.panels) if (p.type === 'flow') (p.packets ?? []).forEach((k) => seen.add(k.kind ?? 'req'));
  return (['req', 'res', 'evt', 'err'] as PacketKind[]).filter((k) => seen.has(k));
}

/** The schematic sheet the diagrams sit on. */
export function Stage({ step, width, stepKey = '' }: { step: Step; width: number; stepKey?: string }) {
  const inner = width - STAGE_PAD * 2;
  const [h, setH] = useState(200);
  const legend = tonesIn(step);
  const packets = packetsIn(step);
  return (
    <View
      onLayout={(e) => setH(e.nativeEvent.layout.height)}
      style={{ width, borderRadius: radius.stage, backgroundColor: ink.paper, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' }}
    >
      <Svg width={width} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          {sheet.pattern === 'grid' ? (
            <Pattern id="dots" x={0} y={0} width={16} height={16} patternUnits="userSpaceOnUse">
              <Path d="M16 0 L0 0 L0 16" stroke={ink.paperDot} strokeWidth={1} fill="none" />
            </Pattern>
          ) : (
            <Pattern id="dots" x={0} y={0} width={14} height={14} patternUnits="userSpaceOnUse">
              <Circle cx={7} cy={7} r={0.9} fill={ink.paperDot} />
            </Pattern>
          )}
        </Defs>
        <Rect x={0} y={0} width={width} height={h} fill="url(#dots)" />
      </Svg>
      <View style={{ padding: STAGE_PAD, gap: 20 }}>
        {step.panels.map((p, i) => (
          <View key={i}>
            {p.title ? <PanelTitle>{p.title}</PanelTitle> : null}
            <PanelView p={p} width={inner} stepKey={stepKey} />
          </View>
        ))}
      </View>
      {legend.length + packets.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: STAGE_PAD, paddingBottom: 12, marginTop: -4 }}>
          {packets.map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 14, height: 8, borderRadius: 4, backgroundColor: packetColors[k] }} />
              <Text style={{ fontFamily: font.regular, fontSize: 12, color: ink.secondary }}>{packetLegend[k]}</Text>
            </View>
          ))}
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
