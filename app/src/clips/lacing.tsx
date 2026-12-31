import { slipFrame, slipLayers, type ShoeId } from '@trust-no-sole/art';
import { SvgScene } from '@trust-no-sole/art/svg';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';

import { useLayout } from '@/theme';
import { COVER_LAYER } from '@/ui/cover';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display } from '@/ui/text';
import { CLIP } from '@/words/words';

import { slipClip } from './book';
import { Stage, Timed } from './stage';
import { useClip, useReached } from './use-clip';

/** Ties up a turn, over the page it was chosen on. It knows your shoe and nothing about the turn. */
export function Lacing({ shoe, then }: { shoe: ShoeId; then: () => void }) {
  const { width, height } = useLayout();
  const clip = useClip(slipClip, true, then);
  const { t } = clip;
  const frame = useDerivedValue(() => slipFrame(t.get(), width, height));
  const layers = useMemo(() => slipLayers(width, height, shoe), [width, height, shoe]);
  const green = useReached(clip, 0.6);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: COVER_LAYER + 1 }]} accessibilityViewIsModal>
      <StatusBar night={green} />
      <Stage clip={clip} frame={frame} colour="transparent">
        <SvgScene layers={layers} frame={frame} width={width} height={height} />
        <Timed id="tied" style={{ position: 'absolute', left: 24, right: 24, bottom: '3%', gap: 6 }}>
          <Display size={Math.min(27, width * 0.074)} line={1.12} colour="#FFFFFF" center>{CLIP.tied}</Display>
          <Body weight={600} line={1.3} colour="#FFFFFF" center>{CLIP.nobody}</Body>
        </Timed>
      </Stage>
    </View>
  );
}
