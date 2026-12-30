import { caught, unmasking, type Drawing } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext, useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { NightContext, tokens, useColours, useLayout } from '@/theme';
import { Button, TextButton, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { People, Votes } from '@/ui/players';
import { Body, Display, Heading3 } from '@/ui/text';
import { endingWords, replayDay, votesFor } from '@/words/words';

const page = tokens.colour.unmasking;

/** The end of the unmasking. Its clip will play before this and stop on the same picture. */
export function Unmask({ game: { view } }: { game: Seen }) {
  const { width, height, insets, side, stacked } = useLayout();
  const next = useNext('unmask');
  const { players } = view;
  const ending = view.ending!;
  const mole = players[ending.mole]!;
  const [title, about] = endingWords(ending, players);
  // The part of the rays the screen shows, with their middle at the shoe.
  const rays = useMemo<Drawing>(() => ({ box: [850 - width / 2, 850 - height * 0.32, width, height], shapes: unmasking.rays.shapes }), [width, height]);
  // More rows of votes, or a short phone, take their room from the picture, so the button stays in sight.
  const rows = ending.counts.filter((votes) => votes > 0).length;
  const room = height - insets.top - Math.max(insets.bottom, 12) - 220 - rows * 55;
  const tall = stacked ? height * 0.42 : Math.max(120, Math.min(height * 0.42, room));
  const { box } = caught[mole.shoe];
  return (
    // This page's text and buttons are ink, as by day.
    <NightContext value={false}>
      <View style={{ flex: 1, backgroundColor: page.page }}>
        <View style={{ position: 'absolute' }}><Picture drawing={rays} width={width} height={height} /></View>
        {/* Below the clock, so iPhone doesn't shade the page behind it. */}
        <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ flexGrow: 1, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: 'center' }}><Picture drawing={caught[mole.shoe]} width={(tall * box[2]) / box[3]} height={tall} /></View>
          <Content>
            <Display size={tokens.size.h1} center accessibilityRole="header">{`It was ${mole.name}`}</Display>
            <Votes players={players} counts={ending.counts} tile={page.tile} />
            <View style={{ gap: 4, paddingTop: 6 }}>
              <Display center>{title}</Display>
              <Body weight={600} center>{about}</Body>
            </View>
          </Content>
          <View style={{ marginTop: 'auto', paddingTop: 14, paddingHorizontal: side }}><Button label="See what really happened" onPress={() => next()} /></View>
        </ScrollView>
      </View>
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
