// The map that opens each new day but the first. The group moves from where it was yesterday to where it is now, and then nothing moves any more.
import { kmOnMap, MAP_SECONDS, maps, roadAt, roadTo, type Box, type Drawing } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import type { Clip } from '@/clips/book';
import { isCalm } from '@/clips/calm';
import { useClip } from '@/clips/use-clip';
import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout } from '@/theme';
import { Button } from '@/ui/controls';
import { Marker, TIP, TownNames } from '@/ui/map';
import { Body, Display } from '@/ui/text';
import { LEFT_TO_ROME, newDay, thousands, toRome } from '@/words/words';

import { placeMap, shortest } from './new-day-place';

const { day, road } = maps;
/** No sound, no vibration and no short version. With Reduce Motion or a screen reader on, it doesn't play. */
const MOVE: Clip = { seconds: MAP_SECONDS, cues: [], stills: [] };
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The white lace, from Calais to where the group is. */
function Lace({ t, from, to, box, width, height }: { t: SharedValue<number>; from: number; to: number; box: Box; width: number; height: number }) {
  const sofar = useAnimatedProps(() => ({ d: roadTo(kmOnMap(t.get(), from, to)) }));
  const { stroke, width: thick, cap, join } = day.lace;
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} viewBox={box.join(' ')}>
      <AnimatedPath animatedProps={sofar} fill="none" stroke={stroke} strokeWidth={thick} strokeLinecap={cap} strokeLinejoin={join} />
    </Svg>
  );
}

/** `km` is what's left at this moment, in tens. A town turns white and Rome wakes up as they get there. */
function Map({ t, km, from, to, fog, shoe, width, height, stacked }: { t: SharedValue<number>; km: number; from: number; to: number; fog: boolean; shoe: Seen['view']['players'][0]['shoe']; width: number; height: number; stacked: boolean }) {
  const { scale, x, y, box } = useMemo(() => placeMap(width, height, stacked), [width, height, stacked]);
  const reached = road.filter((town) => town.km >= km).length;
  const awake = km === 0;
  const seen = useMemo(() => (...parts: Drawing[]): Drawing => ({ box, shapes: parts.flatMap(({ shapes }) => shapes) }), [box]);
  const ground = useMemo(() => seen(day.ground, awake ? day.awake : day.asleep, day.road), [seen, awake]);
  const eyelets = useMemo(() => seen({ box, shapes: [...day.reached.shapes.slice(0, reached * 2), ...day.ahead.shapes.slice(reached * 2)] }), [seen, box, reached]);
  const mist = useMemo(() => seen(day.fog), [seen]);
  const here = useAnimatedStyle(() => {
    const [a, b] = roadAt(kmOnMap(t.get(), from, to));
    return { transform: [{ translateX: x + (a - TIP[0]) * scale }, { translateY: y + (b - TIP[1]) * scale }] };
  });
  return (
    <View style={{ width, height, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Picture drawing={ground} width={width} height={height} />
      <Lace t={t} from={from} to={to} box={box} width={width} height={height} />
      <View style={StyleSheet.absoluteFill}><Picture drawing={eyelets} width={width} height={height} /></View>
      <TownNames towns={day.towns} scale={scale} x={x} y={y} />
      {fog && <View style={StyleSheet.absoluteFill}><Picture drawing={mist} width={width} height={height} /></View>}
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 48 * scale, height: 66 * scale }, here]}><Marker shoe={shoe} scale={scale} /></Animated.View>
    </View>
  );
}

export function NewDay({ game: { view }, clip: plays }: { game: Seen; clip: boolean }) {
  const c = useColours();
  const { width, height, insets, side, stacked, small, body, display } = useLayout();
  /** Large text and the narrowest phones put the words above the map. On the map they would cover the marker. */
  const above = stacked || width < tokens.smallPhone.widthUnder;
  const next = useNext('map');
  const { title, from, to, line, fog } = newDay(view);
  const [moves] = useState(() => plays && from !== to && !isCalm());
  const { t } = useClip(MOVE, moves);
  const [km, setKm] = useState(moves ? from : to);
  useAnimatedReaction(() => Math.round(kmOnMap(t.get(), from, to) / 10) * 10, (now, before) => {
    if (now !== before) scheduleOnRN(setKm, now);
  });
  const [room, setRoom] = useState(0);
  const map = { t, km, from, to, fog, shoe: view.players[view.seat]!.shoe, width, stacked: above };
  const align = above ? 'left' : 'right';
  const words = (
    <View style={[{ borderRadius: 20, backgroundColor: c.card, paddingVertical: 10, paddingHorizontal: 16 }, above ? { marginHorizontal: tokens.space.sideStacked } : { alignSelf: 'flex-end', marginRight: 16 }]}>
      <Display size={27} accessibilityRole="header" style={{ textAlign: align }}>{title}</Display>
      {/* A screen reader hears where the group ends up, not the numbers on the way. Above the map the second line keeps its room when they arrive, so the map under it doesn't jump. */}
      <View accessible accessibilityLabel={toRome(to)} style={{ marginTop: 7, minHeight: above && moves && !to ? 21 * display * 1.15 + tokens.size.body * body * tokens.lineHeight.body : undefined }}>
        <Display size={21} line={1.15} spacing={0} style={{ textAlign: align }}>{km ? `${thousands(km)} km` : toRome(0)}</Display>
        {km > 0 && <Body style={{ textAlign: align }}>{LEFT_TO_ROME}</Body>}
      </View>
      <View style={{ marginTop: 8, marginBottom: 2, paddingTop: 8, borderTopWidth: 2, borderColor: c.soft, alignItems: above ? 'flex-start' : 'flex-end' }}>
        <Body weight={700} line={1.2} style={{ textAlign: align, maxWidth: above ? undefined : 11 * tokens.size.body * body }}>{line}</Body>
      </View>
    </View>
  );
  const top = insets.top + 4;
  const bottom = Math.max(insets.bottom, small ? 12 : tokens.space.block);
  const go = <View style={{ paddingHorizontal: side }}><Button label="Continue" onPress={() => next()} /></View>;

  const space = { flexGrow: 1, justifyContent: 'space-between', gap: above ? 10 : 14, paddingTop: top, paddingBottom: bottom } as const;

  // Only words above the map can need more than the screen. Otherwise nothing scrolls, so an iPhone doesn't blur the map under the clock.
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {above ? (
        <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={space} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
          {words}
          <View style={{ flexGrow: 1, minHeight: shortest(width) }} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}>
            {room > 0 && <View style={{ position: 'absolute' }}><Map {...map} height={room} /></View>}
          </View>
          {go}
        </ScrollView>
      ) : (
        <>
          <Map {...map} height={height} />
          <View style={[StyleSheet.absoluteFill, space]} pointerEvents="box-none">
            {words}
            {go}
          </View>
        </>
      )}
    </View>
  );
}
