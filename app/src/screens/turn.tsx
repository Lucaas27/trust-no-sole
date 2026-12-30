import { kmAdded } from '@trust-no-sole/engine';
import { useLayoutEffect, useState } from 'react';
import { View } from 'react-native';

import { Lacing } from '@/clips/lacing';
import { mostFollows, type Seen } from '@/game/flow';
import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Missing, Pair, Tap, Tick, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { OnlyForYou } from '@/ui/know';
import { Content, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { RolePanel } from '@/ui/role-panel';
import { Body, Heading3, Km, Small } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { MOLE_MUST, moveLine, moveSpoken, spyOn } from '@/words/words';

const MOVES = ['stay', 'slip'] as const;

/** Stay or slip away, each with its distance: the same numbers as on the pace you chose. */
function Moves({ chosen, pace, view: { balance, players }, onChoose }: { chosen: (typeof MOVES)[number]; pace: number; view: Seen['view']; onChoose: (move: (typeof MOVES)[number]) => void }) {
  const c = useColours();
  const { stacked, body } = useLayout();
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
            style={{ flex: stacked ? undefined : 1, minHeight: 84, borderRadius: 22, backgroundColor: on ? c.on : c.soft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: stacked ? 10 : 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 * body }}>
              {on && <Tick size={body} />}
              <Body weight={800} line={1.2} colour={colour}>{move === 'stay' ? 'Stay' : 'Slip away'}</Body>
            </View>
            <Body weight={600} size={14} line={1.2} colour={colour} center>{move === 'stay' ? 'With the group' : spyOn(pace)}</Body>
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
  const days = useHolding('peek');
  // Opening one green view shuts the other, before both are ever seen.
  const { open: roleOpen, close: closeRole } = role;
  const { open: daysOpen, close: closeDays } = days;
  useLayoutEffect(() => {
    if (roleOpen) closeDays();
  }, [roleOpen, closeDays]);
  useLayoutEffect(() => {
    if (daysOpen) closeRole();
  }, [daysOpen, closeRole]);
  const show = useShow();
  // The day is over and saved. The laces hide the way to the Headline.
  const [tying, setTying] = useState(false);
  const [missing, setMissing] = useState(false);
  const { view, turn, pace } = game;
  const slip = turn.move === 'slip';
  const change = (to: Partial<typeof turn>) => {
    setMissing(false);
    store.turn(to);
  };
  const done = () => {
    if (slip && !turn.follow.length) return setMissing(true);
    closeRole();
    closeDays();
    store.next('turn');
    setTying(true);
  };
  return (
    <>
      <Page
        buttons={
          <>
            {/* On day 1 there is no day to look back on. */}
            {view.day > 1 && <OnlyForYou game={game} holding={days} short={tight} />}
            {missing && <Missing>Pick one player to spy on.</Missing>}
            <Button label="Done" short={tight} onPress={done} />
          </>
        }>
        <TopBar title="Your turn" help="energy" />
        <Content gap={tight ? tokens.space.list : undefined}>
          <StayCover label="Your role" holding={role} short={tight}><RolePanel game={game} /></StayCover>
          {/* The choices go before anything moves, so nobody can read them during the clip. */}
          {!roleOpen && !tying && (
            <>
              <Heading3>{"What you'll do"}</Heading3>
              {/* What you'll say goes back to the truth, so nobody lies by accident. */}
              <Moves chosen={turn.move} pace={pace} view={view} onChoose={(move) => change({ move, alibi: move })} />
              <Small>{moveLine(turn.move, pace, view.balance, view.players.length)}</Small>
              {slip && <Small style={{ marginBottom: 4 }}>{MOLE_MUST}</Small>}
              {slip && <Picker choices={others(view.players, view.seat)} chosen={turn.follow} max={mostFollows(pace)} onChoose={(follow) => change({ follow })} />}
              <Heading3>{"What you'll tell everyone"}</Heading3>
              <Pair options={['I stayed', 'I slipped away']} chosen={turn.alibi === 'slip' ? 1 : 0} onChoose={(i) => change({ alibi: MOVES[i] })} />
            </>
          )}
        </Content>
      </Page>
      {tying && <Lacing shoe={view.players[view.seat]!.shoe} then={show} />}
    </>
  );
}
