import { pictures, ROLE_WAITS_AT, roleFrame, roleLayers, smooth, travellers, type ShoeId } from '@trust-no-sole/art';
import { Picture, SvgScene } from '@trust-no-sole/art/svg';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { roleClip, roleCues } from '@/clips/book';
import { buzz } from '@/clips/buzz';
import { isCalm } from '@/clips/calm';
import { Stage, Timed } from '@/clips/stage';
import { useClip } from '@/clips/use-clip';
import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { HOLD_MS } from '@/holding';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, TopBar } from '@/ui/controls';
import { Page } from '@/ui/page';
import { Body, Display } from '@/ui/text';
import { useHolding, useLeavingApp } from '@/use-holding';
import { onYourSole } from '@/words/role';
import { CLIP } from '@/words/words';

/** The first time, a ring fills while you hold. It shows after a moment, so a slow first tap plays nothing. */
const RING_AFTER_MS = 200;
const RING_MS = 850;
const FIRST_HOLD_MS = RING_AFTER_MS + 900;
const RING = 918;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const MOVE = { duration: 300, easing: Easing.out(Easing.cubic) };

type Holding = ReturnType<typeof useHolding>;

/** Vibration follows the step, not the clock. Letting go or leaving cancels what hasn't played yet. */
function useStepBuzz({ open, pressed }: Holding, first: boolean) {
  const wasOpen = useRef(false);
  const left = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cancel = () => timers.current.forEach(clearTimeout);
  useLeavingApp(() => {
    left.current = true;
    cancel();
  });
  useEffect(() => {
    const step = open ? 'open' : wasOpen.current ? 'closed' : pressed && first ? 'holding' : null;
    const shutting = !step && !first;
    wasOpen.current = open;
    // Lifting the finger of the tap that shut it doesn't cut the closing short.
    if (shutting) return;
    cancel();
    if (step === 'open' || step === 'holding') left.current = false;
    if (!step || left.current) return;
    if (isCalm()) {
      if (step !== 'holding') buzz('light');
      return;
    }
    const late = step === 'holding' ? RING_AFTER_MS : 0;
    timers.current = roleCues(step).map((cue) => setTimeout(() => buzz(cue.buzz), late + cue.at * 1000));
  }, [open, pressed, first]);
  useEffect(() => cancel, []);
}

/** The shoe that turns over while you hold it. The sole is only on the page while it can be seen. */
function Shoe({ shoe: mine, mole, holding, height, first, settled }: { shoe: ShoeId; mole: boolean; holding: Holding; height: number; first: boolean; settled: SharedValue<number> }) {
  const { width: screen, height: phone, small, stacked } = useLayout();
  const { open, pressed } = holding;
  const role = onYourSole(mole);
  const width = height / 2;
  const turned = useSharedValue(0);
  const tremble = useSharedValue(0);
  const filled = useSharedValue(0);
  const [soleShown, setSoleShown] = useState(false);
  if (open && !soleShown) setSoleShown(true);

  useEffect(() => {
    const done = () => setSoleShown(false);
    turned.set(
      withTiming(open ? 1 : 0, { duration: isCalm() ? 0 : open ? 400 : 350, easing: smooth }, (finished) => {
        if (finished && !open) scheduleOnRN(done);
      }),
    );
  }, [open, turned]);
  // Leaving the app takes the sole away at once, without turning back.
  useLeavingApp(() => {
    turned.set(0);
    setSoleShown(false);
  });
  const waiting = pressed && !open;
  useEffect(() => {
    tremble.set(waiting && !isCalm() ? withRepeat(withTiming(1, { duration: first ? 42 : 100, easing: Easing.linear }), -1, true) : 0.5);
    // Reduced motion keeps the ring: it says how long to hold. It goes at once when the shoe turns.
    filled.set(open ? 0 : waiting && first ? withDelay(RING_AFTER_MS, withTiming(1, { duration: RING_MS, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never) : withTiming(0, { duration: 200, reduceMotion: ReduceMotion.Never }));
  }, [filled, first, open, tremble, waiting]);

  const flip = (from: number) => () => {
    'worklet';
    return { transform: [{ perspective: 1000 }, { rotateY: `${from + turned.get() * 180}deg` }] };
  };
  const front = useAnimatedStyle(flip(0));
  const back = useAnimatedStyle(flip(180));
  // The first time it trembles more and more, up to 2.4 degrees each way.
  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${(tremble.get() * 2 - 1) * (first ? 2.4 * filled.get() : 1.5)}deg` }] }));
  const swell = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.06 * Math.sin(turned.get() * Math.PI) }] }));
  const ringFill = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - filled.get()) }));
  const ringFade = useAnimatedStyle(() => ({ opacity: filled.get() > 0 ? 1 : 0 }));
  const dots = useAnimatedStyle(() => ({ opacity: open ? 0 : settled.get() }));
  // Large text and short phones leave little spare room, so there the pool stops short of the words above and below it.
  const shape = small ? 0.9 : 0.86;
  const pool = Math.min(small ? screen * 0.94 : Math.min(440, screen * 1.18), stacked ? (height + 16) * shape : phone < 750 ? (height + 56) * shape : Infinity);
  const poolHeight = pool / shape;
  const ring = Math.min(screen, pool);
  const filling = Math.min(screen * 0.74, 300);
  const shoe = width * 1.12;
  const words = small ? 12.5 : Math.min(14.5, height * 0.0431);
  const middle = (w: number, h: number) => ({ position: 'absolute', width: w, height: h, left: (screen - w) / 2, top: (height - h) / 2 }) as const;
  return (
    <View style={{ width: screen, height }}>
      <Timed id="pool" style={middle(pool, poolHeight)}><Svg width={pool} height={poolHeight}><Ellipse cx={pool / 2} cy={poolHeight / 2} rx={pool / 2} ry={poolHeight / 2} fill={tokens.colour.always.lilac} /></Svg></Timed>
      {/* Always on the page: drawing the ring again as the shoe turns back costs a frame. */}
      <Animated.View style={[middle(ring, ring), dots]}><Svg width={ring} height={ring} viewBox="0 0 300 300"><Circle cx={150} cy={150} r={146} fill="none" stroke={tokens.colour.always.ink} strokeWidth={5} strokeDasharray={[3, 14]} strokeLinecap="round" opacity={0.55} /></Svg></Animated.View>
      {first && (
        <Animated.View style={[middle(filling, filling), { transform: [{ rotate: '-90deg' }] }, ringFade]}>
          <Svg width={filling} height={filling} viewBox="-4 -4 308 308"><AnimatedCircle cx={150} cy={150} r={146} fill="none" stroke={tokens.colour.always.ink} strokeWidth={7} strokeDasharray={[RING]} strokeLinecap="round" animatedProps={ringFill} /></Svg>
        </Animated.View>
      )}
      <Timed id="hop" style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, swell]}>
          {/* The turning faces need a flat layer of their own. As neighbours of the pool, an iPhone hides the half that turns behind it. */}
          <View collapsable={false} style={StyleSheet.absoluteFill}>
            <Animated.View style={[middle(width, height), styles.face, front]}>
              <Animated.View style={shake}><Picture drawing={travellers[mine].stand.neutral} width={shoe} height={shoe} /></Animated.View>
            </Animated.View>
            {soleShown && (
              <Animated.View style={[middle(width, height), styles.face, back]}>
                <Picture drawing={mole ? pictures.roleMole : pictures.roleInnocent} width={width} height={height} />
                {!stacked && (
                  // The mole's line is longer, so it starts higher to stay clear of the tread.
                  <View style={{ position: 'absolute', top: mole ? '45%' : '49%', left: small ? '24%' : '26%', right: small ? '24%' : '26%', gap: 6 }}>
                    <Display size={small ? 13.5 : words * 1.14} line={1.12} colour="#FFFFFF" center>{role.title}</Display>
                    <Body size={words} line={1.28} colour="#FFFFFF" center>{role.onSole}</Body>
                  </View>
                )}
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </Timed>
      <View {...holding.touch} accessible accessibilityRole="button" accessibilityLabel="Your role. Hold to turn your shoe over, or tap twice" accessibilityState={{ expanded: open }} style={middle(Math.max(width, 200), height)} />
    </View>
  );
}

/**
 * The role reveal. The clip plays up to the wait, and the rest follows your finger, however long it takes.
 * Once the shoe has been turned over and back, this is the ordinary Your role page.
 */
export function Role({ game: { view, turned: seen }, clip: plays }: { game: Seen; clip: boolean }) {
  const c = useColours();
  const { width, height, small, stacked, side } = useLayout();
  const clip = useClip(roleClip, plays);
  const [withClip] = useState(plays);
  const { t } = clip;
  const frame = useDerivedValue(() => roleFrame(Math.min(t.get(), ROLE_WAITS_AT), width, height));
  const layers = useMemo(() => roleLayers(width, height, view.players.map(({ shoe }) => shoe)), [width, height, view.players]);

  // Turned over and back once: the title and Continue are here from now on, for everybody.
  const [over, setOver] = useState(seen);
  const holding = useHolding('peek', { holdMs: over ? HOLD_MS : FIRST_HOLD_MS, quiet: true });
  const { open } = holding;
  if (seen && !open && !over) setOver(true);
  useStepBuzz(holding, !over);
  const next = useNext('role');
  const role = onYourSole(view.you.mole);
  useEffect(() => {
    if (open) store.turned();
  }, [open]);

  // While it waits, the shoe and its words sit where the clip has them. Then they move to this page's places.
  const tall = small ? height * 0.52 : Math.min(450, height * 0.54);
  const settled = useSharedValue(over ? 1 : 0);
  useEffect(() => {
    if (over) settled.set(isCalm() ? 1 : withTiming(1, MOVE));
  }, [over, settled]);
  const [middle, setMiddle] = useState<number | null>(null);
  const [bottom, setBottom] = useState<number | null>(null);
  const shoeAway = stacked || middle === null ? 0 : height * 0.46 - middle;
  const wordsAway = stacked || bottom === null ? 0 : height * 0.91 - bottom;
  const smaller = stacked ? 1 : Math.min(1, Math.min(430, height * 0.52) / tall);
  const shoeStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - settled.get()) * shoeAway }, { scale: smaller + (1 - smaller) * settled.get() }] }));
  // With large text the words aren't on the sole. They show under it, and push down onto Continue.
  const reading = stacked && open;
  const wordsStyle = useAnimatedStyle(() => ({ opacity: open && !over && !stacked ? 0 : 1, transform: [{ translateY: (1 - settled.get()) * wordsAway }] }));
  const later = useAnimatedStyle(() => ({ opacity: settled.get() }));
  return (
    <Stage
      clip={clip}
      frame={withClip ? frame : null}
      colour={c.bg}
      cover={
        <>
          <SvgScene layers={layers} frame={frame} width={width} height={height} />
          <Timed id="become" style={{ position: 'absolute', left: 24, right: 24, top: '14%' }}><Display size={Math.min(27, width * 0.074)} line={1.12} center>{CLIP.become}</Display></Timed>
        </>
      }>
      <Page
        spills={!stacked}
        // Hidden until the shoe has been turned once, for everybody, and while large text would cut it off. It keeps its place, so nothing moves.
        // It hides on a view of its own: on a phone, the animated fade would win over a plain opacity on the same one.
        buttons={<View style={reading && styles.gone} pointerEvents={reading ? 'none' : 'auto'} accessibilityElementsHidden={reading} importantForAccessibility={reading ? 'no-hide-descendants' : 'auto'}><Animated.View style={later} pointerEvents={over ? 'auto' : 'none'} accessibilityElementsHidden={!over} importantForAccessibility={over ? 'auto' : 'no-hide-descendants'}><Button label="Continue" onPress={() => next()} /></Animated.View></View>}>
        <Animated.View style={later} pointerEvents={over ? 'auto' : 'none'} accessibilityElementsHidden={!over} importantForAccessibility={over ? 'auto' : 'no-hide-descendants'}><TopBar title="Your role" home /></Animated.View>
        <View style={{ flex: 1, justifyContent: 'center', minHeight: tall + 16 }} onLayout={({ nativeEvent: { layout } }) => setMiddle(layout.y + layout.height / 2)}>
          <Animated.View style={shoeStyle}><Shoe shoe={view.players[view.seat]!.shoe} mole={view.you.mole} holding={holding} height={tall} first={!over} settled={settled} /></Animated.View>
        </View>
        <Animated.View onLayout={({ nativeEvent: { layout } }) => setBottom(layout.y + layout.height)} style={[{ paddingHorizontal: side }, wordsStyle]}>
          <Timed id="wait" style={{ gap: 6 }}>
            {reading ? (
              <>
                <Display center>{role.title}</Display>
                <Body center>{role.onSole}</Body>
              </>
            ) : (
              <>
                <Display size={Math.min(27, width * 0.074)} line={1.12} center>{over ? CLIP.keep : CLIP.turnOver}</Display>
                {/* The second line keeps its place when it's empty. */}
                <Body weight={600} line={1.3} center accessibilityElementsHidden={over} importantForAccessibility={over ? 'no' : 'auto'}>{over ? ' ' : CLIP.holdIt}</Body>
              </>
            )}
          </Timed>
        </Animated.View>
      </Page>
    </Stage>
  );
}

const styles = StyleSheet.create({ face: { alignItems: 'center', justifyContent: 'center', backfaceVisibility: 'hidden' }, gone: { opacity: 0 } });
