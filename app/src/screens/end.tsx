import { burstLayers, chaseLayers, DARK, lightOrder, moleLayers, moleScale, unmaskFrame, unmasking } from '@trust-no-sole/art';
import { SvgScene } from '@trust-no-sole/art/svg';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';

import { unmaskClip } from '@/clips/book';
import { ChaseWords } from '@/clips/chase-words';
import { Stage, Timed } from '@/clips/stage';
import { useClip, useReached } from '@/clips/use-clip';
import type { Seen } from '@/game/flow';
import { useNext, useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { NightContext, tokens, useColours, useLayout } from '@/theme';
import { Button, TextButton, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { People, Votes } from '@/ui/players';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display, Heading3, Small } from '@/ui/text';
import { endingWords, guessLine, replayDay, votesFor } from '@/words/words';

const page = tokens.colour.unmasking;

/** The unmasking. Its clip stops on this page. */
export function Unmask({ game: { view }, clip: plays }: { game: Seen; clip: boolean }) {
  const { width, height, insets, side, stacked } = useLayout();
  const next = useNext('unmask');
  const { players } = view;
  const ending = view.ending!;
  const mole = players[ending.mole]!;
  const [title, about] = endingWords(ending, players, view.seat);
  // More rows of votes, or a short phone, take their room from the picture, so the button stays in sight.
  const rows = ending.counts.filter((votes) => votes > 0).length;
  const room = height - insets.top - Math.max(insets.bottom, 12) - 220 - rows * 55;
  const tall = stacked ? height * 0.42 : Math.max(120, Math.min(height * 0.42, room));
  const { box } = unmasking.who[mole.shoe].shoe;
  const wide = (tall * box[2]) / box[3];

  const clip = useClip(unmaskClip(ending), plays);
  const { t } = clip;
  const [withClip] = useState(plays);
  const short = ending.spare < 0;
  // The light's own number was picked by chance. Only its last stop is the mole.
  const order = useMemo(() => lightOrder(view.light, ending.mole, players.length), [view.light, ending.mole, players]);
  const art = moleScale(mole.shoe, wide, tall);
  const frame = useDerivedValue(() => unmaskFrame(t.get(), { w: width, h: height, short, order, art }));
  const chase = useMemo(() => chaseLayers(width, height, players.map(({ shoe }) => shoe), short, mole.shoe), [width, height, players, short, mole.shoe]);
  const burst = useMemo(() => burstLayers(width, height), [width, height]);
  const climbing = useMemo(() => moleLayers(mole.shoe, wide, tall), [mole.shoe, wide, tall]);
  const orange = useReached(clip, 10.3);
  return (
    // This page's text and buttons are ink, as by day.
    <NightContext value={false}>
      {/* Orange, so its clock is dark. */}
      <StatusBar night={!orange} />
      <Stage
        clip={clip}
        frame={withClip ? frame : null}
        colour={DARK}
        cover={<><SvgScene layers={chase} frame={frame} width={width} height={height} /><ChaseWords clip={clip} from={view.days.at(-2)!.left!} spare={ending.spare} /></>}>
        {/* Hidden until the mole climbs out: the clip's own pictures don't always cover the whole screen, and this one gives the mole away. */}
        <Timed id="caught" style={StyleSheet.absoluteFill}>
          <View style={StyleSheet.absoluteFill}><SvgScene layers={burst} frame={frame} width={width} height={height} /></View>
          {/* Below the clock, so iPhone doesn't shade the page behind it. */}
          <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ flexGrow: 1, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
            <View style={{ alignItems: 'center' }}><SvgScene layers={climbing} frame={frame} width={wide} height={tall} spills /></View>
            <Content>
              <Timed id="name"><Display size={tokens.size.h1} center accessibilityRole="header">{`It was ${mole.name}`}</Display></Timed>
              <Votes players={players} counts={ending.counts} tile={page.tile} />
              <Timed id="result" style={{ gap: 4, paddingTop: 6 }}>
                <Display center>{title}</Display>
                <Body weight={600} center>{about}</Body>
              </Timed>
            </Content>
            <View style={{ marginTop: 'auto', paddingTop: 14, paddingHorizontal: side }}><Timed id="button"><Button label="See what really happened" onPress={() => next()} /></Timed></View>
          </ScrollView>
        </Timed>
      </Stage>
    </NightContext>
  );
}

function Stamp({ children }: { children: string }) {
  const c = useColours();
  return <View style={{ borderWidth: 3, borderColor: c.t, borderRadius: 7, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 5, transform: [{ rotate: '-4deg' }] }}><Display size={15} line={1.05} spacing={0}>{children}</Display></View>;
}

export function Replay({ game: { view } }: { game: Seen }) {
  const c = useColours();
  const { stacked } = useLayout();
  const next = useNext('replay');
  const ending = view.ending!;
  const votes = votesFor(ending, view.players);
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title="What really happened" back={false} />
      <Content>
        <View style={{ gap: 4 }}>
          {ending.replay.map((day, i) => {
            const { text, lie, fooled } = replayDay(day, view.players, ending.mole);
            const guess = guessLine(ending.guesses[i]);
            return (
              <View key={day.day} style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? 6 : 12, paddingBottom: 12 }}>
                {!stacked && i < ending.replay.length - 1 && <View style={{ position: 'absolute', left: 23, top: 44, bottom: -4, width: 5, backgroundColor: c.line }} />}
                <View accessible accessibilityLabel={`Day ${day.day}`} style={{ width: 50, height: 46, borderRadius: 14, backgroundColor: c.on, alignItems: 'center', justifyContent: 'center' }}><Display size={20} line={1.1} colour={c.ont}>{day.day}</Display></View>
                <View style={{ flex: stacked ? undefined : 1, justifyContent: 'center', gap: 4 }}>
                  {(lie || fooled) && (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {lie && <Stamp>Lie</Stamp>}
                      {fooled && <Stamp>Fooled</Stamp>}
                    </View>
                  )}
                  <Body>{text}</Body>
                  {guess && <Small>{guess}</Small>}
                </View>
              </View>
            );
          })}
        </View>
        <Heading3>Who voted for whom</Heading3>
        <View>
          {votes.map(({ who, named }, i) => (
            <View key={named} accessible style={{ minHeight: tokens.height.tap, flexDirection: stacked ? 'column' : 'row', justifyContent: 'space-between', alignItems: stacked ? 'flex-start' : 'center', columnGap: 14, paddingVertical: 7, borderBottomWidth: i < votes.length - 1 ? 2 : 0, borderColor: c.soft }}>
              <Body style={{ flexShrink: 1 }}>{who}</Body>
              <Body weight={700}>{`voted for ${named}`}</Body>
            </View>
          ))}
        </View>
      </Content>
    </Page>
  );
}

export function Again({ game: { view } }: { game: Seen }) {
  const { insets } = useLayout();
  const show = useShow();
  const then = (what: () => void) => () => {
    what();
    show();
  };
  return (
    <Page
      buttons={
        <>
          <Button label="Play again" onPress={then(store.start)} />
          <TextButton label="Done" onPress={then(store.finish)} />
        </>
      }>
      <Content middle style={{ paddingTop: insets.top }}>
        <Display size={tokens.size.h1} accessibilityRole="header">When are we playing again?</Display>
        <People players={view.players} />
      </Content>
    </Page>
  );
}
