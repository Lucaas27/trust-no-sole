import { maps, place } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, HomeButton } from '@/ui/controls';
import { Marker, TownNames } from '@/ui/map';
import { TIP } from '@/ui/marker';
import { Body, Display } from '@/ui/text';

const { drawing, here, towns } = maps.romeNight;

/** The group reached Rome before the last day. */
export function Early({ game: { view } }: { game: Seen }) {
  const c = useColours();
  const { width, height, insets, side, stacked, small } = useLayout();
  const next = useNext('early');
  const { scale, x, y } = place(drawing.box, width, height, 'slice');
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Picture drawing={drawing} width={width} height={height} fit="slice" />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        <TownNames towns={towns} scale={scale} x={x} y={y} />
        <View style={{ position: 'absolute', left: x + (here[0] - TIP[0]) * scale, top: y + (here[1] - TIP[1]) * scale, width: 48 * scale, height: 66 * scale }}><Marker shoe={view.players[view.seat]!.shoe} scale={scale} /></View>
      </View>
      {/* Scrolls only when large text needs it. */}
      <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', gap: 14, paddingTop: insets.top + 4, paddingBottom: Math.max(insets.bottom, small ? 12 : tokens.space.block) }} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
        <View style={{ alignSelf: stacked ? 'stretch' : 'flex-end', marginRight: stacked ? 12 : 16, marginLeft: stacked ? 70 : 0, borderRadius: 20, backgroundColor: c.card, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'flex-end' }}>
          <Display size={27} accessibilityRole="header">Rome</Display>
          <Body style={{ textAlign: 'right' }}>{"You're here"}</Body>
          <View style={{ maxWidth: stacked ? undefined : 152, marginTop: 8, marginBottom: 2, paddingTop: 8, borderTopWidth: 2, borderColor: c.soft }}>
            <Body weight={700} line={1.2} style={{ textAlign: 'right' }}>{"Nothing can take that away. Name the mole too, and it's a perfect win."}</Body>
          </View>
        </View>
        <View style={{ paddingHorizontal: side, gap: tokens.space.block + 2 }}>
          <HomeButton round />
          <Button label="Continue" onPress={() => next()} />
        </View>
      </ScrollView>
    </View>
  );
}
