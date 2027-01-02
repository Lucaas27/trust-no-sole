// The practice mystery's pictures: shoes, towns, the mole (worried when caught), confetti and the road to Rome.
// The designs are drawn on a page 375 wide, and `Art` places a slice of it on whatever phone this is.
import { towns, travellers, unmasking, type Drawing, type Mood, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { memo, useState, type ReactNode } from 'react';
import { View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

export const INK = '#2A1238';
export const LILAC = '#CDB6F5';
export const NIGHT = '#2A0B35';
export const GREEN = '#0F6B4F';
export const CREAM = '#FFF3E0';
export const YELLOW = '#FFE07A';
export const FLOOR = '#A384D6';

/** Each shoe's own colour, behind it. */
export const HUE: Record<ShoeId, string> = { juno: '#A6EFDF', otto: '#A9C8FF', magda: '#FFB0CF', stan: '#F3CF9B', pip: '#FFE07A', bramble: '#E3D6FB', duchess: '#FFF3E0', rufus: '#BDEFD0' };

/** A drawing's own box is square, with the soles this far down it. */
const FOOT = 0.883;

export function Shoe({ id, mood = 'neutral', size, flip, style }: { id: ShoeId; mood?: Mood; size: number; flip?: boolean; style?: StyleProp<ViewStyle> }) {
  const stand = travellers[id].stand;
  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, flip && { transform: [{ scaleX: -1 }] }, style]}>
      <Picture drawing={stand[mood] ?? stand.neutral} width={size} height={size} />
    </View>
  );
}

/** A shoe standing with the middle of its soles at `x`, `y`. */
export function Stood({ x, y, size, ...shoe }: { x: number; y: number; size: number; id: ShoeId; mood?: Mood; flip?: boolean }) {
  return <Shoe {...shoe} size={size} style={{ position: 'absolute', left: x - size / 2, top: y - size * FOOT }} />;
}

export type Place = { w: number; h: number; k: number; x: (x: number) => number; y: (y: number) => number };

/**
 * The part of the design between the heights `from` and `to`, made to fit the space there is, with nothing cut.
 * Backgrounds may reach past it to fill a taller or wider phone. It sits at the bottom, or in the middle.
 */
export function Art({ from, to, middle, children, style }: { from: number; to: number; middle?: boolean; children: (place: Place) => ReactNode; style?: StyleProp<ViewStyle> }) {
  const window = useWindowDimensions();
  const guess = { w: window.width, h: (to - from) * Math.min(1, window.width / 375) };
  const [size, setSize] = useState<typeof guess | null>(null);
  const { w, h } = size ?? guess;
  const k = Math.min(w / 375, h / (to - from));
  // Large text takes the room it needs and the page scrolls: the picture keeps its size.
  const large = window.fontScale > 1.3;
  const left = (w - 375 * k) / 2;
  const top = (h - (to - from) * k) / (middle ? 2 : 1);
  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent: { layout } }) => setSize({ w: layout.width, h: layout.height })}
      style={[{ flexGrow: 1, minHeight: large ? guess.h : guess.h * 0.6, overflow: 'hidden' }, style]}>
      {children({ w, h, k, x: (x) => left + x * k, y: (y) => top + (y - from) * k })}
    </View>
  );
}

/** A town's hills and towers, with the ground from `road` down. */
export function Town({ i, night, road, place, width = 410, left = -25 }: { i: number; night?: boolean; road: number; place: Place; width?: number; left?: number }) {
  const town = towns[i]![night ? 'night' : 'day'];
  const wide = Math.max(width * place.k, place.w - left * place.k);
  const s = wide / 400;
  const top = place.y(road) - 360 * s;
  const x = Math.min(0, place.x(left));
  return (
    <>
      {[town.sky, town.land].map((drawing, n) => (
        <View key={n} style={{ position: 'absolute', left: x, top }}><Picture drawing={drawing} width={wide} height={420 * s} /></View>
      ))}
      <View style={{ position: 'absolute', left: 0, right: 0, top: place.y(road) + 4 * place.k, bottom: 0, backgroundColor: night ? '#8A68B5' : '#FFFFFF' }} />
    </>
  );
}

export const tint = (drawing: Drawing, colour: string): Drawing => ({ box: drawing.box, shapes: drawing.shapes.map((s) => ({ ...s, fill: s.fill && colour, stroke: s.stroke && colour })) });

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`;

/** The caught mole: the same drawing with worried brows, wide eyes, a frown and sweat. The places are those of the shapes in the unmasking's mole. */
export function worried(rise: Drawing): Drawing {
  const matrix = rise.shapes[0]!.matrix;
  const change: Record<number, string> = {
    4: 'M0 0', 5: 'M-30 -14Q6 -44 42 -14', 8: circle(-21, -92, 15), 9: circle(-20.5, -89, 4.5), 10: 'M0 0', 11: 'M-36 -110L-12 -120',
    12: circle(35, -92, 15), 13: circle(34.5, -89, 4.5), 14: 'M0 0', 15: 'M26 -120L50 -110',
  };
  const drop = (x: number, y: number) => ({ d: `M${x} ${y}C${x + 9} ${y + 11} ${x + 9} ${y + 22} ${x} ${y + 22}S${x - 9} ${y + 11} ${x} ${y}Z`, fill: '#8FD3FF', stroke: INK, width: 3, matrix });
  // The parts that are taken away get no size, so they aren't drawn.
  const shapes = rise.shapes.map((s, i) => (change[i] === undefined ? s : change[i] === 'M0 0' ? { d: 'M0 0' } : { ...s, d: change[i], matrix }));
  return { box: rise.box, shapes: [...shapes, drop(-74, -112), drop(82, -112), drop(-88, -82)] };
}

export const Mole = memo(function Mole({ id, width, caught }: { id: ShoeId; width: number; caught?: boolean }) {
  const who = unmasking.who[id];
  const height = (width * 356) / 288;
  return (
    <View style={{ width, height }}>
      {[who.behind, caught ? worried(who.rise) : who.rise, who.shoe, who.paws, who.face].map((drawing, i) => (
        <View key={i} style={{ position: 'absolute' }}><Picture drawing={drawing} width={width} height={height} /></View>
      ))}
    </View>
  );
});

// Confetti, the same every time, clear of the title and the mole.
const CONFETTI = (() => {
  let n = 7;
  const next = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const colours = ['#6B3FA0', '#FF8FBA', '#2F7DE8', '#1BA36B', '#FFFFFF'];
  return Array.from({ length: 90 }, (_, i) => ({ x: 12 + next() * 350, y: next() * 440, turn: next() * 180, w: 7 + next() * 5, h: 12 + next() * 6, fill: colours[i % 5]! }))
    .filter(({ x, y }) => !(y > 24 && y < 138 && x > 45 && x < 325) && !(y > 138 && x > 85 && x < 290));
})();

export const Confetti = memo(function Confetti() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 375 480" preserveAspectRatio="xMidYMid slice">
      {CONFETTI.map((one, i) => <Rect key={i} x={one.x} y={one.y} width={one.w} height={one.h} rx={2} fill={one.fill} transform={`rotate(${one.turn} ${one.x} ${one.y})`} />)}
    </Svg>
  );
});

/** The sunburst behind a reveal, in one colour. */
export function Rays({ colour, opacity }: { colour: string; opacity: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -420, left: 0, right: 0, height: 1400, alignItems: 'center', opacity }}>
      <View style={{ width: 1400, height: 1400 }}><Picture drawing={tint(unmasking.rays, colour)} width={1400} height={1400} /></View>
    </View>
  );
}

/** Someone unknown: a black shoe with a question mark. */
const UNKNOWN = tint(travellers.rufus.stand.neutral, INK);
export function Unknown({ size, colour = '#1D1226' }: { size: number; colour?: string }) {
  return (
    <View style={{ width: size, height: size }}>
      <Picture drawing={colour === INK ? UNKNOWN : tint(UNKNOWN, colour)} width={size} height={size} />
      <Svg style={{ position: 'absolute' }} width={size} height={size} viewBox="0 0 100 100">
        <Path d="M41 51a9 9 0 1 1 13 8Q50 61 50 66M50 75v.5" fill="none" stroke="#FFFFFF" strokeWidth={6.5} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** The slanted line at the top of a panel, with the panel above showing over it, and at the last one's foot the page below. */
export function Divider({ above, below, line }: { above?: string; below?: string; line: string }) {
  const strip = (side: 'top' | 'bottom', children: ReactNode) => (
    <View style={{ position: 'absolute', left: 0, right: 0, [side]: 0, height: 16 }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 16" preserveAspectRatio="none">{children}</Svg>
    </View>
  );
  return (
    <>
      {above !== undefined && strip('top', <><Polygon points="0,0 100,0 0,11" fill={above} /><Polygon points="0,11 100,0 100,5 0,16" fill={line} /></>)}
      {below !== undefined && strip('bottom', <Polygon points="0,16 100,5 100,16" fill={below} />)}
    </>
  );
}

/** A tick in a round badge: the sign that something is chosen, besides its colour. */
export function Chosen({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={11} fill={INK} stroke="#FFFFFF" strokeWidth={2} />
      <Path d="M6.5 12.5l3.8 3.8 7.2-8" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Where we are on the way to Rome, and where we'd be without the mole. No distances. */
export function RomeBar({ width }: { width: number }) {
  return (
    <Svg width={width} height={(width * 78) / 375} viewBox="0 0 375 78" accessible={false}>
      <Path d="M24 60H346" stroke={LILAC} strokeWidth={12} strokeLinecap="round" />
      <Path d="M58 60H100" stroke="#FF7A1A" strokeWidth={7} strokeDasharray="4 13" strokeLinecap="round" />
      <Path d="M24 60H42" stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <Circle cx={44} cy={60} r={11} fill={INK} />
      <Circle cx={112} cy={60} r={11} fill={CREAM} stroke="#FF7A1A" strokeWidth={5} />
      <G transform="translate(302 12)">
        <Path fillRule="evenodd" d="M0 42V12Q0 2 12 2H40V12H56V42ZM8 42H16V32A4 4 0 0 0 8 32ZM24 42H32V32A4 4 0 0 0 24 32ZM40 42H48V32A4 4 0 0 0 40 32ZM9 20H15V13H9ZM25 20H31V13H25Z" fill="#E59A00" />
      </G>
    </Svg>
  );
}
