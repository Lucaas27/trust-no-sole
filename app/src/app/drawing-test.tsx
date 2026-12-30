// The first test of Milestone 1: do the drawings and clips run smoothly on a real phone, with SVG or with Skia?
// See docs/drawing-test.md. A simulator can't answer it.
import { facesFrame, facesScene, lightOrder, moleScale, travellers, unmaskFrame, unmaskScene, UNMASK_SECONDS, walkFrame, walkScene, type Frame, type ShoeId } from '@trust-no-sole/art';
import { SkiaScene } from '@trust-no-sole/art/skia';
import { SvgScene } from '@trust-no-sole/art/svg';
import { useCallback, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ChaseWords } from '@/clips/chase-words';
import { FrameContext, Timed } from '@/clips/stage';
import { passes, PASS_FPS, rate, type Rate } from '@/frame-rate';
import { NightContext, tokens, useColours, useLayout } from '@/theme';
import { Button, Card, TopBar } from '@/ui/controls';
import { Portrait } from '@/ui/players';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display, Heading3, Small } from '@/ui/text';

const CLIPS = {
  walk: { name: 'Rufus walking', seconds: 6 },
  faces: { name: 'His six faces', seconds: 6 },
  unmask: { name: 'The unmasking', seconds: UNMASK_SECONDS },
} as const;
type Clip = keyof typeof CLIPS;
type Way = 'SVG' | 'Skia';
type Run = { clip: Clip; way: Way };
const ALL: Run[] = (['walk', 'faces', 'unmask'] as const).flatMap((clip) => (['SVG', 'Skia'] as const).map((way) => ({ clip, way })));
const SEATS: ShoeId[] = ['rufus', 'stan', 'bramble', 'pip', 'otto', 'magda'];
// One fixed order, so that every run draws the same thing.
const ORDER = lightOrder(1, SEATS.indexOf('magda'), SEATS.length);
const VOTES = [['Magda', 3, 'magda'], ['Pip', 2, 'pip'], ['Bramble', 1, 'bramble']] as const;
/** Building the pictures isn't part of the clip, so the first moments don't count. */
const SETTLE_MS = 600;

// The words belong to the page, not to the drawing, so both ways use the same ones.
function Words({ frame, t }: { frame: SharedValue<Frame>; t: SharedValue<number> }) {
  const { height } = useLayout();
  const ink = tokens.colour.unmasking.text;
  return (
    <FrameContext value={frame}>
      <ChaseWords clip={{ t }} from={290} spare={10} />
      <Timed id="caught" style={{ position: 'absolute', left: 20, right: 20, top: 54 + height * 0.42, gap: 12 }}>
        <Timed id="name"><Display size={tokens.size.h1} colour={ink} center>It was Magda</Display></Timed>
        {VOTES.map(([name, votes, shoe], i) => (
          <Timed key={name} id={`vote${i}`} style={styles.vote}>
            <Portrait player={{ shoe, bot: true }} />
            <Body weight={700} colour={ink} style={{ width: 74 }}>{name}</Body>
            <View style={{ flex: 1 }}><Timed id={`bar${i}`} style={[styles.bar, { width: `${(votes / 3) * 100}%` }]} /></View>
            <Display size={19} colour={ink}>{votes}</Display>
          </Timed>
        ))}
        <Timed id="result">
          <Display colour={ink} center>A perfect win</Display>
          <Body weight={600} colour={ink} center>You reached Rome and named the mole.</Body>
        </Timed>
      </Timed>
    </FrameContext>
  );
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
    return unmaskFrame(t.get(), { w: width, h: height, short: false, order: ORDER, art: moleScale('magda', width, height * 0.42) });
  });
  const layers = useMemo(() => (clip === 'walk' ? walkScene(width, height) : clip === 'faces' ? facesScene(width, height) : unmaskScene(width, height, SEATS, false, 'magda')), [clip, width, height]);
  const Scene = way === 'SVG' ? SvgScene : SkiaScene;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: clip === 'unmask' ? tokens.colour.night.bg : tokens.colour.day.bg }]}>
      <Scene layers={layers} frame={frame} width={width} height={height} />
      {clip === 'unmask' && <Words frame={frame} t={t} />}
      {clip !== 'unmask' && <Small center style={{ position: 'absolute', bottom: 40, left: 0, right: 0 }}>{`${CLIPS[clip].name}, ${way}`}</Small>}
    </View>
  );
}

function Test() {
  const c = useColours();
  const { side, insets } = useLayout();
  const [queue, setQueue] = useState<Run[]>([]);
  const [results, setResults] = useState<Partial<Record<string, Rate>>>({});
  const run = queue[0];
  const done = useCallback((gaps: number[]) => {
    if (run) setResults((all) => ({ ...all, [`${run.clip} ${run.way}`]: rate(gaps) }));
    setQueue((all) => all.slice(1));
  }, [run]);
  if (run) return <><StatusBar hidden /><Playing key={`${run.clip} ${run.way}`} run={run} onDone={done} /></>;
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <StatusBar />
      <TopBar title="Drawing test" />
      <View style={{ paddingHorizontal: side, gap: tokens.space.block }}>
        <Body>{`Plays three clips, each drawn two ways. It takes about a minute. Watch for any stutter. Each needs at least ${PASS_FPS} out of 60 frames a second.`}</Body>
        <Button label="Start the test" onPress={() => { setResults({}); setQueue(ALL); }} />
        {__DEV__ && <Body weight={700}>{"This is a development build, which runs slower. Its numbers don't count."}</Body>}
        {(Object.keys(CLIPS) as Clip[]).map((clip) => (
          <Card key={clip}>
            <Heading3>{CLIPS[clip].name}</Heading3>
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
  vote: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { height: 16, borderRadius: 8, backgroundColor: '#2A1238', transformOrigin: 'left' },
});
