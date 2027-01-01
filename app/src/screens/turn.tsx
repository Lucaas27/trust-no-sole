import { kmAdded } from '@trust-no-sole/engine';
import { useState } from 'react';
import { View } from 'react-native';

import { Lacing } from '@/clips/lacing';
import { missing, mostFollows, type Seen } from '@/game/flow';
import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Group, useAsking, type Asked } from '@/ui/asking';
import { Button, OPEN_EDGE, openLook, Pair, Tap, Tick, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Content, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { RolePanel } from '@/ui/role-panel';
import { Body, Heading3, Km, Small } from '@/ui/text';
import { Tip } from '@/ui/tip';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { useHolding, useOneOpen } from '@/use-holding';
import { lessons, shows } from '@/words/first-game';
import { roadNow } from '@/words/road';
import { MOLE_MUST, moveSpoken, SPY_FINDS, spying } from '@/words/words';

const MOVES = ['stay', 'slip'] as const;

/** Stay or slip away, each with its distance: the same numbers as on the pace you chose. With neither chosen yet, both are white with an edge. */
function Moves({ chosen, pace, view: { balance, players }, onChoose }: { chosen: (typeof MOVES)[number] | null; pace: number; view: Seen['view']; onChoose: (move: (typeof MOVES)[number]) => void }) {
  const c = useColours();
  const { stacked, body } = useLayout();
  const edge = chosen === null ? OPEN_EDGE : 0;
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? 'column' : 'row', gap: tokens.space.pair }}>
      {MOVES.map((move) => {
        const on = move === chosen;
        const colour = on ? c.ont : c.t;
        return (
          <Tap
            key={move}
            onPress={() => onChoose(move)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={moveSpoken(move, pace, balance, players.length)}
            style={[{ flex: stacked ? undefined : 1, minHeight: 84, borderRadius: 22, backgroundColor: on ? c.on : c.soft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 - edge, paddingVertical: (stacked ? 10 : 4) - edge }, edge > 0 && openLook(c)]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 * body }}>
              {on && <Tick size={body} />}
              <Body weight={800} line={1.2} colour={colour}>{move === 'stay' ? 'Stay' : 'Slip away'}</Body>
            </View>
            <Body weight={600} size={14} line={1.2} colour={colour} center>{move === 'stay' ? 'With the group' : spying(pace)}</Body>
            <Km km={kmAdded(balance, players.length, pace, move)} line={1.2} colour={colour} />
          </Tap>
        );
      })}
    </View>
  );
}

export function Turn({ game }: { game: Seen }) {
  const { tight } = useLayout();
  const role = useHolding('stay');
  const notes = useNotes();
  useOneOpen(role, notes);
  const show = useShow();
  // The day is over and saved. The laces hide the way to the Headline.
  const [tying, setTying] = useState(false);
  const { page, ask, answered, group: asking } = useAsking();
  const { view, turn, pace } = game;
  const parts = shows(view);
  const lesson = lessons(view);
  // A first game's own line has said what spying is for. Only its last day adds the other half.
  const under = parts.rest ? `${SPY_FINDS} ${MOLE_MUST}` : parts.vote ? MOLE_MUST : null;
  const slip = turn.move === 'slip';
  const change = (to: Parameters<typeof store.turn>[0]) => {
    answered();
    store.turn(to);
  };
  const done = () => {
    // Your role lies where the choices are, so it goes first.
    role.close();
    notes.close();
    const what = missing(turn);
    if (what) return ask(what);
    store.next('turn');
    setTying(true);
  };
  const gap = tight ? tokens.space.list : tokens.space.block;
  const group = (what: Asked) => ({ ...asking(what), gap });
  return (
    <>
      <Page
        scroller={page}
        buttons={
          <>
            {parts.notes && <YourNotes game={game} holding={notes} short={tight} />}
            <Button label="Done" short={tight} onPress={done} />
          </>
        }>
        <TopBar title="Your turn" help="energy" />
        <Content gap={gap}>
          <RoadBar road={roadNow(view)} rome={view.balance.rome} />
          {parts.rest && <StayCover label="Your role" holding={role} short={tight}><RolePanel /></StayCover>}
          {/* The choices go before anything moves, so nobody can read them during the clip. */}
          {!role.open && !tying && (
            <>
              <Tip lesson={lesson.spying} />
              {/* A tap on what's already on changes nothing. */}
              <Group title={<Heading3>{"What you'll do"}</Heading3>} {...group('do')}>
                <Moves chosen={turn.move} pace={pace} view={view} onChoose={(move) => move !== turn.move && change({ move })} />
              </Group>
              {slip && under && <Small style={{ marginBottom: 4 }}>{under}</Small>}
              {slip && (
                <Group {...group('who')}>
                  <Picker choices={others(view.players, view.seat)} chosen={turn.follow} max={mostFollows(pace)} onChoose={(follow) => change({ follow })} />
                </Group>
              )}
              <Tip lesson={lesson.saying} />
              {parts.saying && (
                <Group title={<Heading3>{"What you'll tell everyone"}</Heading3>} {...group('say')}>
                  <Pair options={['I stayed', 'I slipped away']} chosen={turn.alibi && MOVES.indexOf(turn.alibi)} onChoose={(i) => MOVES[i] !== turn.alibi && change({ alibi: MOVES[i] })} />
                </Group>
              )}
            </>
          )}
        </Content>
      </Page>
      {tying && <Lacing shoe={view.players[view.seat]!.shoe} then={show} />}
    </>
  );
}
