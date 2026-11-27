import { Text, View } from 'react-native';
import Svg, { G, Line, Path } from 'react-native-svg';

import { font, ink, tones } from '../../theme';
import { Tile } from '../atoms';
import type { GraphPanel } from '../types';

export function GraphView({ p, width }: { p: GraphPanel; width: number }) {
  const height = Math.round(width * (p.aspect ?? 0.62));
  const size = 32;
  const pad = size / 2 + 6;
  const X = (x: number) => pad + x * (width - pad * 2);
  const Y = (y: number) => pad + y * (height - pad * 2);
  const at = new Map(p.nodes.map((n) => [n.id, { x: X(n.x), y: Y(n.y) }]));
  const hasBadges = p.nodes.some((n) => n.badge);

  return (
    <View style={{ width, height: height + (hasBadges ? 12 : 0) }}>
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
        {p.edges.map((e, i) => {
          const a = at.get(e.a);
          const b = at.get(e.b);
          if (!a || !b) return null;
          const color = e.tone ? tones[e.tone].edge : '#c4c4ca';
          const sw = e.tone && e.tone !== 'muted' ? 2.5 : 1.5;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const r = size / 2 + 3;
          const x1 = a.x + ux * r;
          const y1 = a.y + uy * r;
          const x2 = b.x - ux * r;
          const y2 = b.y - uy * r;
          return (
            <G key={i}>
              <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={sw} strokeLinecap="round" />
              {e.dir && (
                <Path
                  d={`M${x2 - ux * 8 - uy * 4.5} ${y2 - uy * 8 + ux * 4.5} L${x2} ${y2} L${x2 - ux * 8 + uy * 4.5} ${y2 - uy * 8 - ux * 4.5}`}
                  stroke={color}
                  strokeWidth={sw}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </G>
          );
        })}
      </Svg>
      {p.edges.map((e, i) => {
        if (e.w === undefined) return null;
        const a = at.get(e.a);
        const b = at.get(e.b);
        if (!a || !b) return null;
        const color = e.tone ? tones[e.tone].text : ink.secondary;
        return (
          <View
            key={'w' + i}
            style={{
              position: 'absolute',
              left: (a.x + b.x) / 2 - 11,
              top: (a.y + b.y) / 2 - 9,
              minWidth: 22,
              height: 18,
              borderRadius: 4,
              backgroundColor: ink.paper,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontFamily: font.monoMedium, fontSize: 11, color }}>{e.w}</Text>
          </View>
        );
      })}
      {p.nodes.map((n) => {
        const c = at.get(n.id)!;
        return <Tile key={n.id} x={c.x - size / 2} y={c.y - size / 2} w={size} h={size} round tone={n.tone} label={n.v} />;
      })}
      {p.nodes
        .filter((n) => n.badge !== undefined)
        .map((n) => {
          const c = at.get(n.id)!;
          return (
            <Text
              key={'b' + n.id}
              style={{
                position: 'absolute',
                left: c.x - 20,
                width: 40,
                top: c.y + size / 2 + 5,
                textAlign: 'center',
                backgroundColor: ink.paper,
                borderRadius: 4,
                overflow: 'hidden',
                fontFamily: font.monoMedium,
                fontSize: 11,
                color: ink.secondary,
              }}
            >
              {n.badge}
            </Text>
          );
        })}
    </View>
  );
}
