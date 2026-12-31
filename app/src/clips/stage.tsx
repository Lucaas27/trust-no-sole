import type { Frame } from '@trust-no-sole/art';
import { Stack } from 'expo-router';
import { createContext, use, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { hasReader } from './calm';
import { useMap } from '@/ui/map-open';

import type { Playing } from './use-clip';

/** Where everything is at this moment of the clip. Null on a page that opened without one. */
export const FrameContext = createContext<SharedValue<Frame> | null>(null);

function Moving({ frame, id, style, children }: { frame: SharedValue<Frame>; id: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const moving = useAnimatedStyle(() => {
    const at = frame.get()[id];
    return at ? { opacity: at[5], transform: [{ translateX: at[0] }, { translateY: at[1] }, { rotate: `${at[2]}deg` }, { scaleX: at[3] }, { scaleY: at[4] }] } : {};
  });
  return <Animated.View style={[style, moving]}>{children}</Animated.View>;
}

/** A part of the page that the clip moves. Without a clip it's an ordinary view. */
export function Timed(props: { id: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const frame = use(FrameContext);
  return frame ? <Moving frame={frame} {...props} /> : <View style={props.style}>{props.children}</View>;
}

/**
 * A page with its clip. The clip's own pictures, `cover`, lie over the page and go when it ends, so the page is
 * ready to use. Until then a tap anywhere skips, and a screen reader finds nothing else.
 */
export function Stage({ clip, frame, cover, colour, children }: { clip: Playing; frame: SharedValue<Frame> | null; cover?: ReactNode; colour: string; children?: ReactNode }) {
  const { on, skip, fade } = clip;
  const map = useMap();
  const fading = useAnimatedStyle(() => ({ opacity: fade.get() }));
  useEffect(() => {
    if (!on) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      skip();
      return true;
    });
    return () => back.remove();
  }, [on, skip]);
  // When it ends, a screen reader starts at the top of the page.
  const page = useRef<ComponentRef<typeof View>>(null);
  const played = useRef(on);
  useEffect(() => {
    if (on || !played.current) return;
    played.current = false;
    if (hasReader() && page.current) AccessibilityInfo.sendAccessibilityEvent(page.current, 'focus');
  }, [on]);
  return (
    <FrameContext value={frame}>
      <View style={[styles.fill, { backgroundColor: colour }]}>
        <Stack.Screen options={{ gestureEnabled: !on && !map.open }} />
        <Animated.View style={[styles.fill, fading]} accessibilityElementsHidden={on} importantForAccessibility={on ? 'no-hide-descendants' : 'auto'}>
          <View ref={page} style={styles.fill}>{children}</View>
          {on && cover && <View style={StyleSheet.absoluteFill} pointerEvents="none">{cover}</View>}
        </Animated.View>
        {on && <Pressable onPress={skip} accessibilityRole="button" accessibilityLabel="Skip" style={StyleSheet.absoluteFill} />}
      </View>
    </FrameContext>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
