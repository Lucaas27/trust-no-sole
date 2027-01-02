import { burstLayers, chaseLayers, DARK, lightOrder, moleLayers, moleScale, unmaskFrame, unmasking } from '@trust-no-sole/art';
import { SvgScene } from '@trust-no-sole/art/svg';
import type { Ending, Player, ReplayDay } from '@trust-no-sole/engine';
import { router } from 'expo-router';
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
import { Button, HomeButton, TextButton, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { People, Portrait, Votes } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display, Heading3, Lie } from '@/ui/text';
import { moleEnding } from '@/words/mole';
import { roadNow } from '@/words/road';
import { endingWords, EVERYONE_STAYED, NEXT_TIME, NO_SABOTAGE, replayDay, replayVotes, votesTitle, yourVote, type Said } from '@/words/words';

const page = tokens.colour.unmasking;

/** The unmasking. Its clip stops on this page. */
export function Unmask({ game: { view }, clip: plays }: { game: Seen; clip: boolean }) {
  const { width, height, insets, side, stacked } = useLayout();
  const next = useNext('unmask');
  const { players } = view;
  const ending = view.ending!;
  const mole = players[ending.mole]!;
  const yours = ending.mole === view.seat ? moleEnding(ending, players, view.seat) : null;
  const [title, about] = yours ? [yours.title, yours.about] : endingWords(ending, players, view.seat);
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
            {!clip.on && <View style={{ position: 'absolute', zIndex: 1, left: 10, top: 2 }}><HomeButton round colour={page.card} /></View>}
            <View style={{ alignItems: 'center' }}><SvgScene layers={climbing} frame={frame} width={wide} height={tall} spills /></View>
            <Content>
              <Timed id="name"><Display size={tokens.size.h1} center accessibilityRole="header">{yours?.heading ?? `It was ${mole.name}`}</Display></Timed>
              {ending.oneVote ? <YourVote ending={ending} players={players} /> : <Votes players={players} counts={ending.counts} tile={page.tile} />}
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

function Sentence({ said, size }: { said: Said; size?: number }) {
  return <Body size={size} line={1.27}>{said.map(({ text, bold }, i) => (bold ? <Body key={i} size={size} line={1.27} weight={800}>{text}</Body> : text))}</Body>;
}
const words = (said: Said) => said.map(({ text }) => text).join('');

/** The one vote that counted, where the bars would be. It comes in when the first bar would. */
function YourVote({ ending, players }: { ending: Ending; players: readonly Player[] }) {
  const vote = yourVote(ending, players);
  return vote && (
    <Timed id="vote0">
      <View accessible accessibilityLabel={words(vote.said)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingTop: 6, paddingBottom: 4 }}>
        <Portrait player={players[vote.seat]!} size={52} tile={page.tile} />
        <View style={{ flexShrink: 1 }}><Sentence said={vote.said} size={18} /></View>
      </View>
    </Timed>
  );
}

/** Someone's face, what they did, and what they said if it was a lie. */
function Row({ player, said, lie = null }: { player: Player; said: Said; lie?: string | null }) {
  return (
    <View accessible accessibilityLabel={`${words(said)}${lie ? `. Lie. ${lie}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Portrait player={player} size={40} />
      <View style={{ flex: 1 }}>
        <Sentence said={said} />
        {lie && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, marginTop: 2 }}>
            <Lie />
            <Body size={15} line={1.27} style={{ flexShrink: 1 }}>{lie}</Body>
          </View>
        )}
      </View>
    </View>
  );
}

/** A card for each day. The orange part is only there when the mole struck. */
function DayCard({ day, view }: { day: ReplayDay; view: Seen['view'] }) {
  const c = useColours();
  const { players, seat, days, ending } = view;
  const { title, loss, blew, trick, lines } = replayDay(day, days[day.day - 1]!, players, seat, ending!.mole, view.said, ending!.replay);
  const struck = loss !== null;
  const colour = struck ? c.ink : c.t;
  const heading = <Body size={17} line={1.25} weight={800} colour={colour} accessibilityRole="header">{title}</Body>;
  const top = { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12 } as const;
  return (
    <View style={{ backgroundColor: c.card, borderRadius: tokens.radius.card, overflow: 'hidden' }}>
      {struck ? (
        <View style={{ backgroundColor: c.orange, paddingTop: 9, paddingHorizontal: 14, paddingBottom: 10 }}>
          <View style={top}>
            {heading}
            <Display size={20} line={1.25} colour={colour}>{loss}</Display>
          </View>
          <Body line={1.27} colour={colour}>{blew}</Body>
          {trick && (
            <View style={{ marginTop: 5, paddingTop: 5, borderTopWidth: 2, borderColor: `${c.ink}33` }}>
              <Body size={15} line={1.27} colour={colour}><Body size={15} line={1.27} weight={800} colour={colour}>{trick.name}</Body>{` ${trick.text}`}</Body>
            </View>
          )}
        </View>
      ) : (
        <View style={[top, { paddingTop: 10, paddingHorizontal: 14 }]}>
          {heading}
          <Body weight={600}>{NO_SABOTAGE}</Body>
        </View>
      )}
      {lines.length ? (
        <View style={{ paddingTop: 15, paddingHorizontal: 14, paddingBottom: 11, gap: 14 }}>{lines.map(({ seat: who, said, lie }) => <Row key={who} player={players[who]!} said={said} lie={lie} />)}</View>
      ) : (
        <Body style={{ paddingTop: 2, paddingHorizontal: 14, paddingBottom: 11 }}>{EVERYONE_STAYED}</Body>
      )}
    </View>
  );
}

export function Replay({ game: { view } }: { game: Seen }) {
  const next = useNext('replay');
  const { players, seat } = view;
  const ending = view.ending!;
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title="What really happened" home />
      <Content>
        <RoadBar road={roadNow(view)} rome={view.balance.rome} />
        {ending.replay.map((day) => <DayCard key={day.day} day={day} view={view} />)}
        <Heading3>{votesTitle(ending)}</Heading3>
        <View style={{ paddingTop: 6, gap: 14 }}>{replayVotes(ending, players, seat).map(({ seat: who, said }) => <Row key={who} player={players[who]!} said={said} />)}</View>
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
          <Button label="Play again" onPress={() => router.push('/new-game')} />
          <TextButton label="Done" onPress={then(store.finish)} />
        </>
      }>
      <Content middle style={{ paddingTop: insets.top }}>
        <Display size={tokens.size.h1} accessibilityRole="header">When are we playing again?</Display>
        {view.firstGame && <Body>{NEXT_TIME}</Body>}
        <People players={view.players} />
      </Content>
    </Page>
  );
}
