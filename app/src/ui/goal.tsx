import { useCallback, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { trip } from '@/samples';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { useLeavingApp } from '@/use-holding';

import { Card, Tap } from './controls';
import { Body, Small } from './text';

const HOLES = 9;
const GOAL_AT = 5;
const GAP = 304 / (HOLES - 1);

/** A shoe being laced up. The sixth pair of holes is the goal, the last is the extra mile. */
function Lace({ share, width }: { share: number; width: number }) {
  const c = useColours();
  const night = useNight();
  const laced = share <= 1 ? share * GOAL_AT : GOAL_AT + (share - 1) * (HOLES - 1 - GOAL_AT);
  const [on, off] = night ? ['#FFFFFF', '#7E5CA0'] : ['#6B3FA0', c.soft];
  const line = { fill: 'none', strokeWidth: 6.5, strokeLinecap: 'round' } as const;
  return (
    <Svg width={width} height={(width * 64) / 328} viewBox="0 0 328 64" accessible={false}>
      {Array.from({ length: HOLES - 1 }, (_, i) => {
        const x = 12 + i * GAP;
        const k = Math.max(0, Math.min(1, laced - i));
        const cross = `M${x} 11L${x + GAP} 39M${x} 39L${x + GAP} 11`;
        return [
          <Path key={`${i}all`} d={cross} stroke={k >= 1 ? on : off} {...line} />,
          k > 0 && k < 1 && <Path key={`${i}part`} d={`M${x} 11L${x + GAP * k} ${11 + 28 * k}`} stroke={on} {...line} />,
        ];
      })}
      {Array.from({ length: HOLES }, (_, i) => [11, 39].map((y) => <Circle key={`${i}-${y}`} cx={12 + i * GAP} cy={y} r={i === GOAL_AT || i === HOLES - 1 ? 8 : 5.5} fill={c.t} />))}
      <SvgText x={12 + GOAL_AT * GAP} y={62} textAnchor="middle" fontFamily="Figtree-ExtraBold" fontSize={13} fill={c.t}>Goal</SvgText>
      <SvgText x={326} y={62} textAnchor="end" fontFamily="Figtree-ExtraBold" fontSize={13} fill={c.t}>Extra mile</SvgText>
    </Svg>
  );
}

/** Progress and both numbers start hidden, and hide again when you leave. */
export function Goal() {
  const { width, side } = useLayout();
  const [open, setOpen] = useState(false);
  useLeavingApp(useCallback(() => setOpen(false), []));
  const { share, target, extra } = trip.goal;
  const row = (a: string, b: string) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 12 }}>
      <Body weight={700}>{a}</Body>
      <Small>{b}</Small>
    </View>
  );
  return (
    <Card style={{ gap: 3, paddingTop: 5, paddingBottom: 9 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 12 }}>
        <Body weight={700}>{"Today's goal"}</Body>
        <Tap onPress={() => setOpen(!open)} accessibilityLabel={`${open ? 'Hide' : 'Show'} today's goal`} accessibilityState={{ expanded: open }} style={{ minHeight: tokens.height.tap, minWidth: 52, justifyContent: 'center', alignItems: 'flex-end' }}>
          <Body weight={800} style={{ textDecorationLine: 'underline' }}>{open ? 'Hide' : 'Show'}</Body>
        </Tap>
      </View>
      {open && (
        <>
          <Lace share={share} width={width - 2 * side - 32} />
          {row(`Your goal: ${target}`, `${Math.round(share * 100)}% there`)}
          {row(`Extra mile: ${extra}`, 'Optional, counts double')}
        </>
      )}
    </Card>
  );
}
