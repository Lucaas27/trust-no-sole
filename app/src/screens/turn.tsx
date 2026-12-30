import { EXTRA, kmAdded } from '@trust-no-sole/engine';
import { useState } from 'react';
import { View } from 'react-native';

import { Lacing } from '@/clips/lacing';
import { mostFollows, type Seen } from '@/game/flow';
import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Missing, Pair, Tap, Tick, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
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
  const cover = useHolding('stay');
  const show = useShow();
  // The day is over and saved. The laces hide the way to the Headline.
  const [tying, setTying] = useState(false);
  const [missing, setMissing] = useState(false);
  const { view, turn } = game;
  const slip = turn.move === 'slip';
  // A free extra mile makes this Goal day an extra mile.
  const pace = turn.free ? EXTRA : game.pace;
  const change = (to: Partial<typeof turn>) => {
    setMissing(false);
    store.turn(to);
  };
  const done = () => {
    if (slip && !turn.follow.length) return setMissing(true);
    cover.close();
    store.next('turn');
    setTying(true);
  };
  return (
    <>
      <Page
        buttons={
          <>
            {missing && <Missing>Pick one player to spy on.</Missing>}
            <Button label="Done" onPress={done} />
          </>
        }>
        <TopBar title="Your turn" help="energy" />
        <Content>
          <StayCover label="Your role" holding={cover}><RolePanel game={game} /></StayCover>
          {/* The choices go before anything moves, so nobody can read them during the clip. */}
          {!cover.open && !tying && (
            <>
              <Heading3>{"What you'll do"}</Heading3>
              {/* What you'll say goes back to the truth, so nobody lies by accident. */}
              <Moves chosen={turn.move} pace={pace} view={view} onChoose={(move) => change({ move, alibi: move })} />
              <Small>{moveLine(turn.move, pace, view.balance, view.players.length)}</Small>
              {slip && <Small style={{ marginBottom: 4 }}>{MOLE_MUST}</Small>}
              {slip && <Picker choices={others(view.players, view.seat)} chosen={turn.follow} max={mostFollows(game.pace, turn.free)} onChoose={(follow) => change({ follow })} />}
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
