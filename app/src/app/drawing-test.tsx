// The first test of Milestone 1: do the drawings and clips run smoothly on a real phone, with SVG or with Skia?
// See docs/drawing-test.md. A simulator can't answer it.
import { facesFrame, facesScene, glideFrame, glideScene, kmLeft, travellers, unmaskFrame, unmaskScene, UNMASK_SECONDS, walkFrame, walkScene, type Frame, type ShoeId } from '@trust-no-sole/art';
import { SkiaScene } from '@trust-no-sole/art/skia';
import { SvgScene } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { passes, PASS_FPS, rate, type Rate } from '@/frame-rate';
import { trip } from '@/samples';
import { NightContext, tokens, useColours, useLayout } from '@/theme';
import { Button, Card, Portrait, TopBar } from '@/ui/controls';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display, Heading3, Small } from '@/ui/text';

const CLIPS = {
  walk: { name: 'Rufus walking', seconds: 6 },
  faces: { name: 'His six faces', seconds: 6 },
  unmask: { name: 'The unmasking', seconds: UNMASK_SECONDS },
  // A trial, kept out of the measured test.
  glide: { name: 'The gliding light', seconds: UNMASK_SECONDS },
} as const;
type Clip = keyof typeof CLIPS;
type Way = 'SVG' | 'Skia';
/** `watch` plays a clip without measuring it. */
type Run = { clip: Clip; way: Way; watch?: boolean };
const MEASURED = ['walk', 'faces', 'unmask'] as const;
const ALL: Run[] = MEASURED.flatMap((clip) => (['SVG', 'Skia'] as const).map((way) => ({ clip, way })));
const SEATS: ShoeId[] = trip.everyone.map((p) => p.shoe);
const MOLE = SEATS.indexOf('magda');
const VOTES = [['Magda', 3], ['Pip', 2], ['Bramble', 1]] as const;
/** Building the pictures isn't part of the clip, so the first moments don't count. */
const SETTLE_MS = 600;

/** One line of words, faded and sized by the clip's clock. */
function Timed({ frame, id, style, children }: { frame: SharedValue<Frame>; id: string; style: StyleProp<ViewStyle>; children?: ReactNode }) {
  const moving = useAnimatedStyle(() => {
    const at = frame.get()[id];
    return at ? { opacity: at[5], transform: [{ scaleX: at[3] }, { scaleY: at[4] }] } : {};
  });
  return <Animated.View style={[styles.words, style, moving]}>{children}</Animated.View>;
}

// The words belong to the page, not to the drawing, so both ways use the same ones.
function Words({ frame, t }: { frame: SharedValue<Frame>; t: SharedValue<number> }) {
  const { width, height, insets } = useLayout();
  const [km, setKm] = useState(290);
  useAnimatedReaction(() => kmLeft(t.get(), false), (now, before) => {
    if (now !== before) scheduleOnRN(setKm, now);
  });
  const ink = tokens.colour.unmasking.text;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Timed frame={frame} id="road" style={StyleSheet.absoluteFill}>
        <Timed frame={frame} id="count" style={{ left: 24, right: 24, top: insets.top + 14 }}>
          <Display size={Math.min(60, width * 0.16)} line={1.05} spacing={-0.03} colour="#FFFFFF">{`${km} km`}</Display>
          <Body weight={800} size={18} colour="#FFFFFF">to Rome</Body>
        </Timed>
        <Timed frame={frame} id="arrive" style={{ left: 24, right: 24, top: Math.max(insets.top + 8, height * 0.085) }}>
          <Display size={Math.min(74, width * 0.19)} line={1.12} colour="#FFFFFF" center>Rome!</Display>
          <Body weight={600} colour="#FFFFFF" center>With 10 km to spare</Body>
        </Timed>
      </Timed>
      <Timed frame={frame} id="hiding" style={{ left: 24, right: 24, top: height * 0.16 }}>
        <Dark frame={frame}><Display size={Math.min(27, width * 0.074)} line={1.12} colour="#FFFFFF" center>{'The mole was\nhiding in…'}</Display></Dark>
      </Timed>
      <Timed frame={frame} id="caught" style={{ left: 20, right: 20, top: 54 + height * 0.42, gap: 12 }}>
        <Timed frame={frame} id="name" style={styles.inFlow}><Display size={tokens.size.h1} colour={ink} center>It was Magda</Display></Timed>
        {VOTES.map(([name, votes], i) => (
          <Timed frame={frame} key={name} id={`vote${i}`} style={styles.vote}>
            <Portrait player={trip.everyone.find((p) => p.name === name)!} />
            <Body weight={700} colour={ink} style={{ width: 74 }}>{name}</Body>
            <View style={{ flex: 1 }}><Timed frame={frame} id={`bar${i}`} style={[styles.bar, { width: `${(votes / 3) * 100}%` }]}></Timed></View>
            <Display size={19} colour={ink}>{votes}</Display>
          </Timed>
        ))}
        <Timed frame={frame} id="result" style={styles.inFlow}>
          <Display colour={ink} center>A perfect win</Display>
          <Body weight={600} colour={ink} center>You reached Rome and named the mole.</Body>
        </Timed>
      </Timed>
    </View>
  );
}

function Dark({ frame, children }: { frame: SharedValue<Frame>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: frame.get().dark?.[5] ?? 0 }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Playing({ run, onDone }: { run: Run; onDone: (gaps: number[]) => void }) {
  const { width, height } = useLayout();
  const { clip, way } = run;
  const t = useSharedValue(0);
  const gaps = useSharedValue<number[]>([]);
  const finished = useSharedValue(false);
  const seconds = CLIPS[clip].seconds;
  useFrameCallback((f) => {
    if (finished.get()) return;
    const now = (f.timeSinceFirstFrame - SETTLE_MS) / 1000;
    if (now < 0) return;
    if (now >= seconds) {
      finished.set(true);
      t.set(seconds);
      scheduleOnRN(onDone, gaps.get());
      return;
    }
    const gap = f.timeSincePreviousFrame;
    if (gap !== null && t.get() > 0) {
      gaps.modify((list) => {
        'worklet';
        list.push(gap);
        return list;
      });
    }
    t.set(now);
  });
  const frame = useDerivedValue<Frame>(() => {
    if (clip === 'walk') return walkFrame(t.get(), width);
    if (clip === 'faces') return facesFrame(t.get());
    return (clip === 'glide' ? glideFrame : unmaskFrame)(t.get(), { w: width, h: height, short: false, mole: MOLE });
  });
  const layers = useMemo(() => {
    if (clip === 'walk') return walkScene(width, height);
    if (clip === 'faces') return facesScene(width, height);
    return (clip === 'glide' ? glideScene : unmaskScene)(width, height, SEATS, false);
  }, [clip, width, height]);
  const unmasking = clip === 'unmask' || clip === 'glide';
  const Scene = way === 'SVG' ? SvgScene : SkiaScene;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: unmasking ? tokens.colour.night.bg : tokens.colour.day.bg }]}>
      <Scene layers={layers} frame={frame} width={width} height={height} />
      {unmasking && <Words frame={frame} t={t} />}
      {!unmasking && <Small center style={{ position: 'absolute', bottom: 40, left: 0, right: 0 }}>{`${CLIPS[clip].name}, ${way}`}</Small>}
    </View>
  );
}

function Results({ clip, results }: { clip: Clip; results: Partial<Record<string, Rate>> }) {
  return (
    <>
      {(['SVG', 'Skia'] as const).map((way) => {
        const r = results[`${clip} ${way}`];
        return (
          <View key={way} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: tokens.height.tap }}>
            <Body weight={700} style={{ width: 48 }}>{way}</Body>
            <Body style={{ flex: 1 }}>{r ? `${r.steady.toFixed(1)} out of 60. ${r.late} late, slowest ${Math.round(r.slowest)} ms. Screen: ${Math.round(r.fps)} a second` : 'Not measured yet'}</Body>
            {r && <Body weight={800}>{passes(r) ? 'Pass' : 'Fail'}</Body>}
          </View>
        );
      })}
    </>
  );
}

function Test() {
  const c = useColours();
  const { side, insets } = useLayout();
  const [queue, setQueue] = useState<Run[]>([]);
  const [results, setResults] = useState<Partial<Record<string, Rate>>>({});
  const run = queue[0];
  const done = useCallback((gaps: number[]) => {
    if (run && !run.watch) setResults((all) => ({ ...all, [`${run.clip} ${run.way}`]: rate(gaps) }));
    setQueue((all) => all.slice(1));
  }, [run]);
  if (run) return <><StatusBar hidden /><Playing key={`${run.clip} ${run.way}`} run={run} onDone={done} /></>;
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <StatusBar />
      <TopBar title="Drawing test" onBack={router.back} />
      <View style={{ paddingHorizontal: side, gap: tokens.space.block }}>
        <Body>{`Plays three clips, each drawn two ways. It takes about a minute. Watch for any stutter. Each needs at least ${PASS_FPS} out of 60 frames a second.`}</Body>
        <Button label="Start the test" onPress={() => { setResults({}); setQueue(ALL); }} />
        {__DEV__ && <Body weight={700}>{"This is a development build, which runs slower. Its numbers don't count."}</Body>}
        <Card>
          <Heading3>The light, two ways</Heading3>
          <Body>A trial. Jump is the approved clip. Playing them measures nothing.</Body>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button second label="Jump" onPress={() => setQueue([{ clip: 'unmask', way: 'SVG', watch: true }])} /></View>
            <View style={{ flex: 1 }}><Button second label="Glide" onPress={() => setQueue([{ clip: 'glide', way: 'SVG', watch: true }])} /></View>
          </View>
          <Results clip="glide" results={results} />
          <Button second label="Measure Glide" onPress={() => setQueue([{ clip: 'glide', way: 'SVG' }, { clip: 'glide', way: 'Skia' }])} />
        </Card>
        {MEASURED.map((clip) => (
          <Card key={clip}>
            <Heading3>{CLIPS[clip].name}</Heading3>
            <Results clip={clip} results={results} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['SVG', 'Skia'] as const).map((way) => <View key={way} style={{ flex: 1 }}><Button second label={`Play ${way}`} onPress={() => setQueue([{ clip, way }])} /></View>)}
            </View>
          </Card>
        ))}
        <Small>{`${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${Platform.Version}. ${Object.keys(travellers).length} travellers drawn.`}</Small>
      </View>
    </ScrollView>
  );
}

export default function DrawingTest() {
  return <NightContext value={false}><Test /></NightContext>;
}

const styles = StyleSheet.create({
  words: { position: 'absolute' },
  inFlow: { position: 'relative' },
  vote: { position: 'relative', flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { position: 'relative', height: 16, borderRadius: 8, backgroundColor: '#2A1238', transformOrigin: 'left' },
});
