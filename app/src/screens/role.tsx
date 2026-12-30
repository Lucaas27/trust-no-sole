import { pictures, travellers } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { role } from '@/samples';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, TopBar } from '@/ui/controls';
import { Page } from '@/ui/page';
import { Body, Display } from '@/ui/text';
import { useHolding, useLeavingApp } from '@/use-holding';

/** The shoe that turns over while you hold it. The sole is only on the page while it can be seen. */
function Shoe({ holding, height }: { holding: ReturnType<typeof useHolding>; height: number }) {
  const { width: screen, small, stacked } = useLayout();
  const reduced = useReducedMotion();
  const { open, pressed } = holding;
  const width = height / 2;
  const turned = useSharedValue(0);
  const tremble = useSharedValue(0);
  const [soleShown, setSoleShown] = useState(false);
  if (open && !soleShown) setSoleShown(true);

  useEffect(() => {
    const done = () => setSoleShown(false);
    turned.set(
      withTiming(open ? 1 : 0, { duration: reduced ? 0 : tokens.seconds.flip * 1000, easing: Easing.bezier(0.4, 1.4, 0.5, 1) }, (finished) => {
        if (finished && !open) scheduleOnRN(done);
      }),
    );
  }, [open, reduced, turned]);
  // Leaving the app takes the sole away at once, without the half second of turning back.
  useLeavingApp(() => {
    turned.set(0);
    setSoleShown(false);
  });
  const shaking = pressed && !open && !reduced;
  useEffect(() => {
    tremble.set(shaking ? withRepeat(withTiming(1, { duration: 100, easing: Easing.linear }), -1, true) : 0);
  }, [shaking, tremble]);

  const flip = (from: number) => () => {
    'worklet';
    return { transform: [{ perspective: 1000 }, { rotateY: `${from + turned.get() * 180}deg` }] };
  };
  const front = useAnimatedStyle(flip(0));
  const back = useAnimatedStyle(flip(180));
  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${shaking ? interpolate(tremble.get(), [0, 1], [-1.5, 1.5]) : 0}deg` }] }));
  // Large text leaves no spare room, so there the pool stops short of the words above and below it.
  const shape = small ? 0.9 : 0.86;
  const pool = Math.min(small ? screen * 0.94 : Math.min(440, screen * 1.18), stacked ? (height + 16) * shape : Infinity);
  const poolHeight = pool / shape;
  const ring = Math.min(screen, pool);
  const shoe = width * 1.12;
  const words = small ? 12.5 : Math.min(14.5, height * 0.0431);
  const middle = (w: number, h: number) => ({ position: 'absolute', width: w, height: h, left: (screen - w) / 2, top: (height - h) / 2 }) as const;
  return (
    <View style={{ width: screen, height }}>
      <Svg style={middle(pool, poolHeight)} width={pool} height={poolHeight}><Ellipse cx={pool / 2} cy={poolHeight / 2} rx={pool / 2} ry={poolHeight / 2} fill={tokens.colour.always.lilac} /></Svg>
      {/* Always on the page: drawing the ring again as the shoe turns back costs a frame. */}
      <View style={[middle(ring, ring), { opacity: open ? 0 : 1 }]}><Svg width={ring} height={ring} viewBox="0 0 300 300"><Circle cx={150} cy={150} r={146} fill="none" stroke={tokens.colour.always.ink} strokeWidth={5} strokeDasharray={[3, 14]} strokeLinecap="round" opacity={0.55} /></Svg></View>
      {/* The turning faces need a flat layer of their own. As neighbours of the pool, an iPhone hides the half that turns behind it. */}
      <View collapsable={false} style={StyleSheet.absoluteFill}>
        <Animated.View style={[middle(width, height), styles.face, front]}>
          <Animated.View style={shake}><Picture drawing={travellers.rufus.stand.neutral} width={shoe} height={shoe} /></Animated.View>
        </Animated.View>
        {soleShown && (
          <Animated.View style={[middle(width, height), styles.face, back]}>
            <Picture drawing={pictures.roleInnocent} width={width} height={height} />
            {!stacked && (
              <View style={{ position: 'absolute', top: '49%', left: small ? '24%' : '26%', right: small ? '24%' : '26%', gap: 6 }}>
                <Display size={small ? 13.5 : words * 1.14} line={1.12} colour="#FFFFFF" center>{role.title}</Display>
                <Body size={words} line={1.28} colour="#FFFFFF" center>{role.onSole}</Body>
              </View>
            )}
          </Animated.View>
        )}
      </View>
      <View {...holding.touch} accessible accessibilityRole="button" accessibilityLabel="Your role. Hold to turn your shoe over, or tap twice" accessibilityState={{ expanded: open }} style={middle(Math.max(width, 200), height)} />
    </View>
  );
}

export function Role() {
  const c = useColours();
  const { height, small, stacked, side } = useLayout();
  const holding = useHolding('peek');
  const [seen, setSeen] = useState(false);
  if (holding.open && !seen) setSeen(true);
  const tall = small ? height * 0.52 : Math.min(450, height * 0.54);
  return (
    <Page
      // Hidden until the shoe has been turned once, for everybody. It keeps its place, so nothing moves.
      buttons={<View style={{ opacity: seen ? 1 : 0 }} pointerEvents={seen ? 'auto' : 'none'} accessibilityElementsHidden={!seen} importantForAccessibility={seen ? 'auto' : 'no-hide-descendants'}><Button label="Continue" onPress={router.back} /></View>}>
      <TopBar title="Your role" onBack={router.back} />
      <View style={{ flex: 1, justifyContent: 'center', minHeight: tall + 16 }}><Shoe holding={holding} height={tall} /></View>
      <View style={{ paddingHorizontal: side, gap: stacked ? 8 : 12, backgroundColor: 'transparent' }}>
        {stacked && holding.open ? (
          <>
            <Display center>{role.title}</Display>
            <Body center>{role.onSole}</Body>
          </>
        ) : (
          <>
            <Display center colour={c.t}>Turn your shoe over</Display>
            <Body center>Press and hold it, or tap twice. Check nobody is looking.</Body>
          </>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ face: { alignItems: 'center', justifyContent: 'center', backfaceVisibility: 'hidden' } });
