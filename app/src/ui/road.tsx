import { arrivedAt, barFrame, barLayers, barTall, leftCounted, type DayMoved } from '@trust-no-sole/art';
import { SvgScene } from '@trust-no-sole/art/svg';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useAnimatedReaction, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Timed } from '@/clips/stage';
import type { Playing } from '@/clips/use-clip';
import { useColours, useLayout, useNight } from '@/theme';
import { inRome, LEFT_TO_ROME, thousands } from '@/words/words';
import { lostWords, type Road } from '@/words/road';

import { Body } from './text';

const THICK = 16;
/** How much room the lost distance needs beside the words on the left. */
const LOST_WIDE = 150;

/**
 * The road to Rome, under a page's title. `road` holds public facts only: see words/road.ts.
 * On a day's own Headline `news` makes it grow, and break, in that page's clip. A screen reader hears it there with the big number.
 * `bare` leaves the words out, where the page's title says them already.
 */
export function RoadBar({ road, rome, news, bare }: { road: Road; rome: number; bare?: boolean; news?: { clip: Playing; day: DayMoved } }) {
  const { left, lost, of, fog, words, right, spoken } = road;
  const c = useColours();
  const night = useNight();
  const { width, side, small, stacked } = useLayout();
  const w = width - 2 * side;
  const high = stacked ? THICK * 1.35 : THICK;
  const options = useMemo(() => ({ w, high, rome, left, lost, fog }), [w, high, rome, left, lost, fog]);
  const layers = useMemo(() => barLayers(options, night, { on: c.on, soft: c.soft, fog: c.fog, orange: c.orange }), [options, night, c.on, c.soft, c.fog, c.orange]);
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
  const over = w - ((rome - left + lost / 2) / rome) * (w - 40) - LOST_WIDE / 2;
  const free = w - (thousands(left).length * 9 + 118) - 14 - LOST_WIDE;
  return (
    <View accessible={!news} accessibilityLabel={news ? undefined : spoken} style={{ gap: 5, marginBottom: small || news ? 0 : 4 }}>
      {!bare && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}>
        <Body weight={800} line={1.25}>{said}</Body>
        {of > 0 ? (
          <Timed id="lost" style={{ marginRight: stacked ? 0 : Math.max(0, Math.min(over, free)) }}><Body weight={800} line={1.25} colour={c.orange}>{lostWords(lost, of)}</Body></Timed>
        ) : (
          right !== '' && <Body weight={600} line={1.25}>{right}</Body>
        )}
      </View>}
      <SvgScene layers={layers} frame={frame} width={w} height={barTall(high)} spills />
    </View>
  );
}
