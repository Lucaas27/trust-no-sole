import { arrivedAt, barEnd, barFrame, barLayers, barLong, barTall, leftCounted, planEnd, type DayMoved } from '@trust-no-sole/art';
import { SvgScene } from '@trust-no-sole/art/svg';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAnimatedReaction, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { isCalm } from '@/clips/calm';
import { Timed } from '@/clips/stage';
import type { Playing } from '@/clips/use-clip';
import { useColours, useLayout } from '@/theme';
import { inRome, LEFT_TO_ROME, planSpoken, thousands } from '@/words/words';
import { lostWords, type Road } from '@/words/road';

import { useReturnTo } from './cover';
import { useMap } from './map-open';
import { Body } from './text';

const THICK = 16;
/** How much room the lost distance needs beside the words on the left. */
const LOST_WIDE = 150;
/** What's under your own piece of the bar. */
const [YOU, YOU_WIDE] = ['You', 60];

/**
 * The road to Rome, under a page's title. All of it is a button that opens the map. `road` holds public facts only: see words/road.ts.
 * On a day's own Headline `news` makes it grow, and break, in that page's clip. A tap skips the clip then, and opens the map after it.
 * `bare` leaves the words out, where the page's title says them already.
 * `plan` is the km you'd add, only on a day's own page while you choose. It goes on from the bar, and never says anything about the others.
 */
export function RoadBar({ road, rome, news, bare, plan: yours = 0 }: { road: Road; rome: number; bare?: boolean; plan?: number; news?: { clip: Playing; day: DayMoved } }) {
  const { left, lost, of, fog, words, right, spoken } = road;
  const c = useColours();
  const { open, show } = useMap();
  const button = useReturnTo(open);
  const { width, side, small, stacked, body } = useLayout();
  const w = width - 2 * side;
  const high = stacked ? THICK * 1.35 : THICK;
  // Nothing more to add once the group is there.
  const plan = left > 0 ? yours : 0;
  const options = useMemo(() => ({ w, high, rome, left, lost, fog, plan }), [w, high, rome, left, lost, fog, plan]);
  const layers = useMemo(() => barLayers(options, { on: c.on, plan: c.plan, soft: c.soft, fog: c.fog, orange: c.orange, sign: c.t }), [options, c.on, c.plan, c.soft, c.fog, c.orange, c.t]);
  // Without a clip it stands where a clip would end.
  const ended = useSharedValue(Infinity);
  const t = news?.clip.t ?? ended;
  const day = useMemo(() => news?.day ?? { from: left, covered: null, lost: 0 }, [news?.day, left]);
  const frame = useDerivedValue(() => barFrame(t.get(), options, day));

  const playing = news?.clip.on === true && day.covered !== null;
  const [now, setNow] = useState({ km: day.from, there: day.from === 0 });
  useAnimatedReaction(() => ({ km: leftCounted(t.get(), day), there: arrivedAt(t.get(), day) }), (next, before) => {
    if (playing && (next.km !== before?.km || next.there !== before.there)) scheduleOnRN(setNow, next);
  }, [playing, day]);
  const said = !playing ? words : now.there ? inRome : `${thousands(now.km)} km ${LEFT_TO_ROME}`;

  // The lost distance stands over the broken piece, as far as the words beside it leave room.
  const over = w - ((rome - left + lost / 2) / rome) * barLong(w, high) - LOST_WIDE / 2;
  const free = w - (thousands(left).length * 9 + 118) - 14 - LOST_WIDE;
  return (
    <Pressable ref={button} onPress={show} accessibilityRole="button" accessibilityLabel={plan ? `${spoken} ${planSpoken(plan)}` : spoken} accessibilityHint="Opens the map" style={({ pressed }) => [{ gap: 5, marginBottom: small || news ? 0 : 4 }, pressed && !isCalm() && { transform: [{ scale: 0.96 }] }]}>
      {!bare && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}>
        <Body weight={800} line={1.25}>{said}</Body>
        {of > 0 ? (
          <Timed id="lost" style={{ marginRight: stacked ? 0 : Math.max(0, Math.min(over, free)) }}><Body weight={800} line={1.25} colour={c.orange}>{lostWords(lost, of)}</Body></Timed>
        ) : (
          right !== '' && <Body weight={600} line={1.25}>{right}</Body>
        )}
      </View>}
      <View>
        <SvgScene layers={layers} frame={frame} width={w} height={barTall(high)} spills />
        {/* Under your piece. It lies over the space below the bar, so it takes none of its own. */}
        {plan > 0 && <Body weight={800} size={(12 * Math.min(body, 1.3)) / body} line={1.2} center style={{ position: 'absolute', width: YOU_WIDE, left: (barEnd(left, options) + planEnd(left, plan, options)) / 2 - YOU_WIDE / 2, top: barTall(high) - 4 }}>{YOU}</Body>}
      </View>
    </Pressable>
  );
}
