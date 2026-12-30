import type { View as Seen } from '@trust-no-sole/engine';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Seen as Game } from '@/game/flow';
import { useColours, useLayout } from '@/theme';
import type { useHolding } from '@/use-holding';
import { clues, myDays, NO_DAYS, NOBODY_SEEN, SPY_ONE_DAY, type Clue } from '@/words/words';

import { PeekCover } from './cover';
import { ErrandBox, trackerLine } from './errand';
import { Portrait } from './players';
import { Body, Heading3, Small } from './text';

// For the inside of a green cover, and nowhere else.

function ClueRow({ view, clue: { who, title, text }, first }: { view: Seen; clue: Clue; first: boolean }) {
  const c = useColours();
  return (
    <View accessible accessibilityLabel={`${title}. ${text}`.trim()} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: first ? 4 : 11, borderTopWidth: first ? 0 : 2, borderColor: c.soft }}>
      <Portrait player={view.players[who]!} size={40} />
      <View style={{ flex: 1 }}>
        <Body weight={800} colour={c.ink}>{title}</Body>
        {text !== '' && <Body size={15} line={1.27} colour={c.ink}>{text}</Body>}
      </View>
    </View>
  );
}

/** Before a vote: everyone you spied on, and what it means. */
export function Know({ view }: { view: Seen }) {
  const c = useColours();
  const { players, you, days, phase } = view;
  const list = clues(you.days, days, players, you.mole);
  return (
    <>
      <Heading3 colour={c.ink}>What you know</Heading3>
      {!list.length && <Body colour={c.ink}>{phase === 'vote' ? 'You stayed' : SPY_ONE_DAY}</Body>}
      {list.map((clue, i) => <ClueRow key={`${clue.day} ${clue.who}`} view={view} clue={clue} first={!i} />)}
    </>
  );
}

/** What you did and said, and whether someone spied on you. Side by side, or under each other at large text sizes. */
function Answers({ day: { did, said, lie, spied, spoken } }: { day: ReturnType<typeof myDays>[number] }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <View accessible accessibilityLabel={spoken} style={{ flexDirection: stacked ? 'column' : 'row', backgroundColor: c.bg, borderRadius: 13, paddingVertical: stacked ? 0 : 8, marginHorizontal: -4 }}>
      {([['You did', did], ['You said', said], ['Spied on you', spied]] as const).map(([what, answer], i) => (
        <View
          key={what}
          style={[
            { borderColor: c.soft },
            stacked ? { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, paddingVertical: 8, paddingHorizontal: 14, borderTopWidth: i ? 2 : 0 } : { flexGrow: i === 2 ? 0.95 : 1.08, flexBasis: 0, paddingLeft: i ? 7 : 9, paddingRight: 2, borderLeftWidth: i ? 2 : 0 },
          ]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexGrow: stacked ? 1 : 0 }}>
            <Body size={13} line={1.3} weight={600} colour={c.mut}>{what}</Body>
            {lie && i === 1 && <View style={{ backgroundColor: c.on, borderRadius: 8, paddingHorizontal: 6 }}><Body size={12} line={1.3} weight={800} colour={c.ont}>Lie</Body></View>}
          </View>
          <Body size={15} line={1.3} weight={answer === 'Nobody' ? 500 : 800} colour={c.ink}>{answer}</Body>
        </View>
      ))}
    </View>
  );
}

/** Your own days, the newest first. `earlier` leaves out the last one, for a page that has just told you about it. */
function MyDays({ view, earlier }: { view: Seen; earlier: boolean }) {
  const c = useColours();
  const { players, you, days, seat } = view;
  const list = myDays(you.days, days, players, seat, you.mole).slice(earlier ? 1 : 0);
  if (!list.length && !earlier) return <Body colour={c.ink}>{NO_DAYS}</Body>;
  return list.map((day, i) => (
    <View key={day.day} style={{ gap: 9, paddingTop: i || earlier ? 9 : 0 }}>
      <Body size={17} line={1.25} weight={800} colour={c.ink} accessibilityRole="header">{`Day ${day.day}`}</Body>
      <Answers day={day} />
      {day.seen.map((clue, k) => <ClueRow key={clue.who} view={view} clue={clue} first={!k} />)}
      {!day.seen.length && <Small line={1.3}>{NOBODY_SEEN}</Small>}
    </View>
  ));
}

/** The green button with your days, and your errand in place under them. `tonight` is a Headline's own news. It comes first, and then that day isn't said again below. */
export function OnlyForYou({ game, holding, tonight, short }: { game: Game; holding: ReturnType<typeof useHolding>; tonight?: ReactNode; short?: boolean }) {
  return (
    <PeekCover label="Only for you" holding={holding} errand={trackerLine(game)} foot={game.tracker && <ErrandBox game={game} />} short={short}>
      {tonight}
      <MyDays view={game.view} earlier={tonight !== undefined} />
    </PeekCover>
  );
}
