// The map of the road to Rome, with the towns, the lace and the marker: each day's opening page, and the one that opens from the bar.
import { kmOnMap, maps, roadAt, roadFor, roadTo, type Box, type Drawing, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNight } from '@/theme';

import { CrewMarker, Marker, TownNames } from './map';
import { placeMap } from './map-place';
import { crewMarker, TIP } from './marker';

type Road = ReturnType<typeof roadFor>;
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The white lace, from Calais to where the group is. */
function Lace({ road, t, from, to, box, width, height }: { road: Road; t: SharedValue<number>; from: number; to: number; box: Box; width: number; height: number }) {
  const sofar = useAnimatedProps(() => ({ d: roadTo(road, kmOnMap(t.get(), from, to)) }));
  const { stroke, width: thick, cap, join } = maps.day.lace;
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} viewBox={box.join(' ')}>
      <AnimatedPath animatedProps={sofar} fill="none" stroke={stroke} strokeWidth={thick} strokeLinecap={cap} strokeLinejoin={join} />
    </Svg>
  );
}

type Props = {
  /** The movement's clock. At its end, or with Infinity, the group stands at `to`. */
  t: SharedValue<number>;
  /** What's left at this moment, in tens. A town turns white and Rome wakes up as they get there. */
  km: number;
  from: number;
  to: number;
  /** How far Rome is in this game. The towns stay in their places on the road. */
  rome: number;
  fog: boolean;
  /** Yours first. Only day 1 shows more than yours. */
  shoes: readonly ShoeId[];
  first?: boolean;
  /** Leaves out the white coast at the top left, where the cross is. */
  bare?: boolean;
  width: number;
  height: number;
  stacked: boolean;
};

/** A screen reader skips it: the words beside it say the same. */
export function RoadMap({ t, km, from, to, rome, fog, shoes, first = false, bare = false, width, height, stacked }: Props) {
  const parts = maps[useNight() ? 'night' : 'day'];
  const { scale, x, y, box } = useMemo(() => placeMap(width, height, stacked, first), [width, height, stacked, first]);
  const road = useMemo(() => roadFor(rome), [rome]);
  const reached = road.filter((town) => town.km >= km).length;
  const awake = km === 0;
  const seen = useMemo(() => (...drawings: Drawing[]): Drawing => ({ box, shapes: drawings.flatMap(({ shapes }) => shapes) }), [box]);
  const ground = useMemo(() => {
    const land = bare ? { box, shapes: parts.ground.shapes.filter((_, i) => i !== parts.coast) } : parts.ground;
    return seen(land, awake ? parts.awake : parts.asleep, parts.road);
  }, [seen, awake, parts, bare, box]);
  const eyelets = useMemo(() => seen({ box, shapes: [...parts.reached.shapes.slice(0, reached * 2), ...parts.ahead.shapes.slice(reached * 2)] }), [seen, box, reached, parts]);
  const mist = useMemo(() => seen(parts.fog), [seen, parts]);
  const tip = useMemo(() => {
    if (!first) return TIP;
    const { tip: across, up } = crewMarker(shoes);
    return [across, up] as const;
  }, [first, shoes]);
  const here = useAnimatedStyle(() => {
    const [a, b] = roadAt(road, kmOnMap(t.get(), from, to));
    return { transform: [{ translateX: x + (a - tip[0]) * scale }, { translateY: y + (b - tip[1]) * scale }] };
  });
  return (
    <View style={{ width, height, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Picture drawing={ground} width={width} height={height} />
      <Lace road={road} t={t} from={from} to={to} box={box} width={width} height={height} />
      <View style={StyleSheet.absoluteFill}><Picture drawing={eyelets} width={width} height={height} /></View>
      <TownNames towns={parts.towns} scale={scale} x={x} y={y} />
      {fog && <View style={StyleSheet.absoluteFill}><Picture drawing={mist} width={width} height={height} /></View>}
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 48 * scale, height: 66 * scale }, here]}>{first ? <CrewMarker shoes={shoes} scale={scale} /> : <Marker shoe={shoes[0]!} scale={scale} />}</Animated.View>
    </View>
  );
}
