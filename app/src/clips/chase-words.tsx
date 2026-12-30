import { kmLeft } from '@trust-no-sole/art';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useLayout } from '@/theme';
import { Body, Display } from '@/ui/text';
import { arrival, CLIP, LEFT_TO_ROME, thousands, toRome } from '@/words/words';

import { Timed } from './stage';
import type { Playing } from './use-clip';

const WHITE = '#FFFFFF';

/** The words over the run to Rome and the light. `from` is what the last Headline left, before the last day. */
export function ChaseWords({ clip: { t }, from, spare }: { clip: Pick<Playing, 't'>; from: number; spare: number }) {
  const { width, height, insets } = useLayout();
  const [km, setKm] = useState(from);
  const to = Math.max(0, -spare);
  useAnimatedReaction(() => kmLeft(t.get(), from, to), (now, before) => {
    if (now !== before) scheduleOnRN(setKm, now);
  });
  const [title, about] = arrival(spare);
  const short = spare < 0;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Timed id="road" style={StyleSheet.absoluteFill}>
        <Timed id="count" style={[styles.words, { top: insets.top + 14 }]}>
          {from === 0 ? (
            <Display size={31} line={1.05} spacing={-0.03} colour={WHITE}>{toRome(0)}</Display>
          ) : (
            <>
              <Display size={Math.min(60, width * 0.16)} line={1.05} spacing={-0.03} colour={WHITE}>{`${thousands(km)} km`}</Display>
              <Body weight={800} size={18} colour={WHITE}>{LEFT_TO_ROME}</Body>
            </>
          )}
        </Timed>
        <Timed id="arrive" style={[styles.words, { top: Math.max(insets.top + 8, height * 0.085) }]}>
          <Display size={short ? Math.min(44, width * 0.115) : Math.min(74, width * 0.19)} line={1.12} colour={WHITE} center>{title}</Display>
          <Body weight={600} line={1.3} colour={WHITE} center>{about}</Body>
        </Timed>
      </Timed>
      <Timed id="dark" style={StyleSheet.absoluteFill}>
        <Timed id="hiding" style={[styles.words, { top: height * 0.16 }]}>
          <Display size={Math.min(27, width * 0.074)} line={1.12} colour={WHITE} center>{CLIP.hiding}</Display>
        </Timed>
      </Timed>
    </View>
  );
}

const styles = StyleSheet.create({ words: { position: 'absolute', left: 24, right: 24 } });
