import { maps, place, travellers, type Drawing } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout } from '@/theme';
import { Button } from '@/ui/controls';
import { Body, Display } from '@/ui/text';

const { drawing, here, towns } = maps.romeNight;
const LEFT = { start: 0, middle: -60, end: -120 } as const;
const SIDE = { start: 'left', middle: 'center', end: 'right' } as const;

/** The group reached Rome before the last day. */
export function Early({ game: { view } }: { game: Seen }) {
  const c = useColours();
  const { width, height, insets, side, stacked, small } = useLayout();
  const next = useNext('early');
  const { scale, x, y } = place(drawing.box, width, height, 'slice');
  const spot = (a: number, b: number) => ({ left: x + a * scale, top: y + b * scale });
  const face: Drawing = travellers[view.players[view.seat]!.shoe].portrait.neutral;
  const mark = spot(here[0] - 24, here[1] - 66);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Picture drawing={drawing} width={width} height={height} fit="slice" />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        {towns.map((town) => {
          const at = spot(town.x, town.y);
          return <Body key={town.name} weight={700} size={15 * scale} line={1.2} colour={town.fill} style={{ position: 'absolute', width: 120, left: at.left + LEFT[town.anchor], top: at.top - 15 * scale, textAlign: SIDE[town.anchor], fontSize: 15 * scale, lineHeight: 18 * scale }}>{town.name}</Body>;
        })}
        <View style={{ position: 'absolute', ...mark, width: 48 * scale, height: 66 * scale }}>
          <Svg style={{ position: 'absolute' }} width={48 * scale} height={66 * scale} viewBox="0 0 48 66"><Path d="M13 0h22a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13h-22a13 13 0 0 1-13-13v-22a13 13 0 0 1 13-13ZM24 63L13 46H35Z" fill={c.ink} /></Svg>
          <View style={{ position: 'absolute', left: 3 * scale, top: 3 * scale, backgroundColor: c.tile, borderRadius: 10 * scale, overflow: 'hidden' }}><Picture drawing={face} width={42 * scale} height={42 * scale} /></View>
        </View>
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
        <View style={{ paddingHorizontal: side }}><Button label="Continue" onPress={() => next()} /></View>
      </ScrollView>
    </View>
  );
}
