// What the mole took on the last day, between your vote and the unmasking's clip. Only after a sabotage that day.
import { bridgeWhole, dayBar, pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { useMemo } from 'react';
import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, HomeButton } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Body, Display } from '@/ui/text';
import { lossWords } from '@/words/words';

import { approvedHeight } from './headline-height';

export function Loss({ game: { view } }: { game: Seen }) {
  const c = useColours();
  const { width, small, stacked, side, insets, display } = useLayout();
  const next = useNext('loss');
  const today = view.days.at(-1)!;
  const [lost, of] = [today.lost!, today.covered!];
  const words = lossWords(lost, of);
  const all = lost === of;
  // The Headline's picture of the night.
  const top = insets.top + (small ? 26 : 32);
  const tall = stacked ? 290 : approvedHeight(width, top, small);
  const bridge = useMemo(() => bridgeWhole(pictures.bridgeBlownNight, width, tall - top), [width, tall, top]);
  const bar = useMemo(() => dayBar(lost, of, c), [lost, of, c]);
  // The bar's picture has room around it, for the corners of the dropped piece.
  const [, , boxWide, boxHigh] = bar.box;
  const scale = (width - 2 * side) / (boxWide - 8);
  // The number is as large as one line allows.
  const much = Math.min(all ? 52 : 62, (width * (all ? 0.14 : 0.17)) / display);
  return (
    <Page scrollButtons={small} buttons={<Button label="Continue" onPress={() => next()} />}>
      <View style={{ height: tall, backgroundColor: tokens.colour.sceneNight.sky, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top, left: 0 }}><Picture drawing={bridge} width={width} height={tall - top} fit="slice-top" /></View>
        <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ paddingTop: insets.top, paddingHorizontal: stacked ? 58 : 0 }}>{words.title}</Display>
        <View style={{ position: 'absolute', left: 10, top: insets.top + 2 }}><HomeButton round /></View>
      </View>
      <Content middle gap={small ? 12 : 22} style={{ paddingTop: 16 }}>
        <View accessible accessibilityLabel={`${words.took} ${words.much}`} style={{ backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingTop: 16, paddingHorizontal: 18, paddingBottom: 18, transform: [{ rotate: '-1.5deg' }] }}>
          <Body weight={800} size={22} line={1.2} center colour={c.ink}>{words.took}</Body>
          <Display size={much} line={1.05} spacing={-0.03} center colour={c.ink} numberOfLines={1} adjustsFontSizeToFit>{words.much}</Display>
        </View>
        <View>
          <Body weight={700} size={18} center style={{ marginBottom: 4 }}>{words.counts}</Body>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginHorizontal: -4 * scale }}>
            <Picture drawing={bar} width={boxWide * scale} height={boxHigh * scale} />
          </View>
        </View>
      </Content>
    </Page>
  );
}
