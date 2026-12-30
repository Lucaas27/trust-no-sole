import { FEET, travellers, walkPose, WALKS, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { Player } from '@/samples';
import { useLayout } from '@/theme';

/** Seconds since the walk began. Stands still when it shouldn't move. */
export function useWalkClock(walking: boolean) {
  const reduced = useReducedMotion();
  const seconds = useSharedValue(0);
  useFrameCallback((f) => seconds.set(f.timeSinceFirstFrame / 1000), walking && !reduced);
  return { seconds, moving: walking && !reduced };
}

export function Walker({ shoe, size, seconds, moving }: { shoe: ShoeId; size: number; seconds: SharedValue<number>; moving: boolean }) {
  const walk = WALKS[shoe];
  const style = useAnimatedStyle(() => {
    if (!moving) return { transform: [] };
    const p = walkPose(walk, seconds.get());
    return { transform: [{ translateX: p.x * size }, { translateY: p.y * size }, { rotate: `${p.turn}deg` }, { scaleX: p.sx }, { scaleY: p.sy }] };
  });
  return (
    <Animated.View style={[{ width: size, height: size, transformOrigin: [size * FEET.x, size * FEET.y, 0] }, style]}>
      <Picture drawing={travellers[shoe].stand.neutral} width={size} height={size} />
    </Animated.View>
  );
}

/** Everyone on the road. They rest at night. */
export function Walkers({ players, walking }: { players: readonly Player[]; walking: boolean }) {
  const { width } = useLayout();
  const { seconds, moving } = useWalkClock(walking);
  const cell = (width - 6) / players.length;
  const size = cell * 1.18;
  return (
    <View style={{ position: 'absolute', left: 3, bottom: 9, flexDirection: 'row' }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {players.map((p) => (
        <View key={p.name} style={{ width: cell, height: size, alignItems: 'center' }}>
          <View style={{ width: size }}><Walker shoe={p.shoe} size={size} seconds={seconds} moving={moving} /></View>
        </View>
      ))}
    </View>
  );
}
