// The map that opens each day. The group moves from where it was yesterday to where it is now, and then nothing moves any more.
// On day 1 everyone stands at the start, and nothing moves at all.
import { kmOnMap, MAP_SECONDS } from '@trust-no-sole/art';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Clip } from '@/clips/book';
import { isCalm } from '@/clips/calm';
import { useClip } from '@/clips/use-clip';
import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, HomeButton } from '@/ui/controls';
import { shortest, touchesShoes, WORDS } from '@/ui/map-place';
import { others } from '@/ui/players';
import { RoadMap } from '@/ui/road-map';
import { Body, Display } from '@/ui/text';
import { newDay, thousands, toRome } from '@/words/words';

/** No sound, no vibration and no short version. With Reduce Motion or a screen reader on, it doesn't play. */
const MOVE: Clip = { seconds: MAP_SECONDS, cues: [], stills: [] };

/** Between what lies on the map: the words, the house and the button. */
const GAP = 14;

export function NewDay({ game: { view }, clip: plays }: { game: Seen; clip: boolean }) {
  const c = useColours();
  const { width, height, insets, side, stacked, small, body, display } = useLayout();
  /** Large text and the narrowest phones put the words above the map. On the map they would cover the marker. */
  const { title, from, to, under, line, fog, first } = newDay(view);
  const above = stacked || width < tokens.smallPhone.widthUnder || (first && touchesShoes(width, height, body));
  const next = useNext('map');
  const shoes = useMemo(() => [view.players[view.seat]!, ...others(view.players, view.seat)].map(({ shoe }) => shoe), [view.players, view.seat]);
  const [moves] = useState(() => plays && from !== to && !isCalm());
  const { t } = useClip(MOVE, moves);
  const [km, setKm] = useState(moves ? from : to);
  useAnimatedReaction(() => Math.round(kmOnMap(t.get(), from, to) / 10) * 10, (now, before) => {
    if (now !== before) scheduleOnRN(setKm, now);
  });
  const [room, setRoom] = useState(0);
  const map = { t, km, from, to, rome: view.balance.rome, fog, shoes, first, width, stacked: above };
  const align = above ? 'left' : 'right';
  const words = (
    <View style={[{ borderRadius: 20, backgroundColor: c.card, paddingVertical: 10, paddingHorizontal: 16 }, above ? { marginHorizontal: tokens.space.sideStacked } : { alignSelf: 'flex-end', marginRight: 16 }]}>
      <Display size={first ? 21 : 27} line={first ? 1.12 : undefined} accessibilityRole="header" style={{ textAlign: align, ...(first && !above && { alignSelf: 'flex-end', maxWidth: WORDS * body }) }}>{title}</Display>
      {/* A screen reader hears where the group ends up, not the numbers on the way. Above the map the second line keeps its room when they arrive, so the map under it doesn't jump. */}
      <View accessible accessibilityLabel={first ? `${thousands(to)} km ${under}` : toRome(to)} style={{ marginTop: 7, minHeight: above && moves && !to ? 21 * display * 1.15 + tokens.size.body * body * tokens.lineHeight.body : undefined }}>
        <Display size={first ? 27 : 21} line={first ? 1.1 : 1.15} spacing={0} style={{ textAlign: align }}>{km ? `${thousands(km)} km` : toRome(0)}</Display>
        {km > 0 && <Body style={{ textAlign: align }}>{under}</Body>}
      </View>
      <View style={{ marginTop: 8, marginBottom: 2, paddingTop: 8, borderTopWidth: 2, borderColor: c.soft, alignItems: above ? 'flex-start' : 'flex-end' }}>
        <Body weight={700} line={1.2} style={{ textAlign: align, maxWidth: above ? undefined : (first ? 9.5 : 11) * tokens.size.body * body }}>{line}</Body>
      </View>
    </View>
  );
  const top = insets.top + 4;
  const bottom = Math.max(insets.bottom, small ? 12 : tokens.space.block);
  const go = <View style={{ paddingHorizontal: side }}><Button label="Continue" onPress={() => next()} /></View>;
  // In the sea at the bottom left. On day 1 everyone's shoes can stand at the top left.
  const house = <View style={{ position: 'absolute', left: side, bottom: 0 }}><HomeButton round /></View>;

  const space = { flexGrow: 1, justifyContent: 'space-between', gap: above ? 10 : GAP, paddingTop: top, paddingBottom: bottom } as const;

  // Only words above the map can need more than the screen. Otherwise nothing scrolls, so an iPhone doesn't blur the map under the clock.
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {above ? (
        <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={space} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
          {words}
          <View style={{ flexGrow: 1, minHeight: shortest(width) }} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}>
            {room > 0 && <View style={{ position: 'absolute' }}><RoadMap {...map} height={room} /></View>}
            {house}
          </View>
          {go}
        </ScrollView>
      ) : (
        <>
          <RoadMap {...map} height={height} />
          <View style={[StyleSheet.absoluteFill, space]} pointerEvents="box-none">
            {words}
            <View style={{ gap: GAP }}>
              <View style={{ height: tokens.height.tap }} pointerEvents="box-none">{house}</View>
              {go}
            </View>
          </View>
        </>
      )}
    </View>
  );
}
