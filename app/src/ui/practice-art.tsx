// The practice mystery's own small pictures: a road of five days to Rome, and a sign for each turn.
import Svg, { G, Line, Path, Rect } from 'react-native-svg';
import { View } from 'react-native';

import { tokens, useColours, useLayout } from '@/theme';
import { PRACTICE } from '@/words/practice';

import { Body } from './text';

/** Stopped is a square, as on a player; kept going is two arrows. The shapes differ, so colour is never the only sign. */
export function TurnSign({ stopped, size = 18, colour }: { stopped: boolean; size?: number; colour: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {stopped ? <Rect x={5} y={5} width={14} height={14} rx={3} fill={colour} /> : <Path d="M5 5L12 12L5 19M13 5L20 12L13 19" fill="none" stroke={colour} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
    </Svg>
  );
}

/** Who suspects whom. A single line, so it never reads as "kept going". */
export function Points({ size = 18, colour }: { size?: number; colour: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 12H20M13 5L20 12L13 19" fill="none" stroke={colour} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export type DayLook = 'ahead' | 'lit' | 'lost';
const DAY = 58;
/** Each day of road rises or falls to the next town. */
const HIGH = [26, 16, 26, 16, 26, 16];
const along = (i: number, part: number) => {
  const [x, a, b] = [8 + i * DAY, HIGH[i]!, HIGH[i + 1]!];
  // A smooth bend, cut at `part` of the way.
  const at = (t: number) => [x + t * DAY, a + (b - a) * (3 * t * t - 2 * t * t * t)] as const;
  return `M${Array.from({ length: 9 }, (_, n) => at((part * n) / 8).join(' ')).join('L')}`;
};
const rest = (i: number, from: number) => {
  const [x, a, b] = [8 + i * DAY, HIGH[i]!, HIGH[i + 1]!];
  const at = (t: number) => [x + t * DAY, a + (b - a) * (3 * t * t - 2 * t * t * t)] as const;
  return `M${Array.from({ length: 9 }, (_, n) => at(from + ((1 - from) * n) / 8).join(' ')).join('L')}`;
};

/** The journey: no distances. A day the mole struck keeps a quarter, and the rest is broken. */
export function RomeRoad({ days, caption }: { days: readonly DayLook[]; caption?: string }) {
  const c = useColours();
  const { width, side } = useLayout();
  const w = Math.min(width - 2 * side, 420);
  const said = `${PRACTICE.road.title}. ${days.map((look, i) => `Day ${i + 1}: ${look === 'lit' ? 'in this practice' : look === 'lost' ? 'mostly lost' : 'still ahead'}`).join('. ')}.`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={caption ? `${said} ${caption}` : said} style={{ alignItems: 'center', gap: 4 }}>
      <Svg width={w} height={(w * 52) / 340} viewBox="0 0 340 52">
        {days.map((look, i) => (
          <G key={i}>
            {look === 'lost' ? (
              <>
                <Path d={along(i, 0.25)} fill="none" stroke={c.t} strokeWidth={9} strokeLinecap="round" />
                <Path d={rest(i, 0.4)} fill="none" stroke={c.orange} strokeWidth={9} strokeDasharray="7 9" />
              </>
            ) : (
              <Path d={along(i, 1)} fill="none" stroke={look === 'lit' ? c.t : c.line} strokeWidth={look === 'lit' ? 9 : 5} strokeDasharray={look === 'lit' ? undefined : '2 9'} strokeLinecap="round" />
            )}
          </G>
        ))}
        {days.map((_, i) => <Line key={i} x1={8 + i * DAY} x2={8 + i * DAY} y1={HIGH[i]! - 9} y2={HIGH[i]! + 9} stroke={c.t} strokeWidth={3} strokeLinecap="round" />)}
        {/* Rome: the Colosseum. */}
        <Path d="M300 30V12Q300 7 306 7H326V13H336V30Z" fill={tokens.colour.always.sole} />
        <Path d="M304 30V24a3 3 0 0 1 6 0V30M313 30V24a3 3 0 0 1 6 0V30M322 30V24a3 3 0 0 1 6 0V30M306 17v-2a2 2 0 0 1 4 0v2M315 17v-2a2 2 0 0 1 4 0v2" fill={tokens.colour.always.ink} />
        {days.map((_, i) => (
          <Path key={i} d={DIGITS[i]!} transform={`translate(${8 + i * DAY + DAY / 2 - 4} 38)`} fill="none" stroke={c.mut} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: w }}>
        <Body size={13} weight={700} colour={c.mut}>{PRACTICE.road.title}</Body>
        <Body size={13} weight={700} colour={c.mut}>{PRACTICE.road.rome}</Body>
      </View>
      {caption !== undefined && <Body size={14} weight={700} center>{caption}</Body>}
    </View>
  );
}
/** 1 to 5 as strokes, so they don't depend on a font inside the picture. */
const DIGITS = ['M2 3L5 1V12', 'M1 3Q4 0 7 3Q7 6 1 12H8', 'M1 1H7L3 6Q8 6 7 10Q5 13 1 11', 'M6 12V1L1 8H8', 'M7 1H2L1 6Q8 4 7 10Q5 13 1 11'];
