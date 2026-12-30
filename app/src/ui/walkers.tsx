import { FEET, travellers, walkPose, WALKS, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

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

/** Shoes on the road, in a row. */
export function Walkers({ shoes, walking, width }: { shoes: readonly ShoeId[]; walking: boolean; width: number }) {
  const { seconds, moving } = useWalkClock(walking);
  const cell = width / shoes.length;
  const size = cell * 1.18;
  return (
    <View style={{ width, flexDirection: 'row' }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {shoes.map((shoe) => (
        <View key={shoe} style={{ width: cell, height: size, alignItems: 'center' }}>
          <View style={{ width: size }}><Walker shoe={shoe} size={size} seconds={seconds} moving={moving} /></View>
        </View>
      ))}
    </View>
  );
}
