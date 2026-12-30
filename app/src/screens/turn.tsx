import { EXTRA } from '@trust-no-sole/engine';
import { useState } from 'react';

import { Lacing } from '@/clips/lacing';
import { mostFollows, type Seen } from '@/game/flow';
import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { Button, Missing, Pair, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Content, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { RolePanel } from '@/ui/role-panel';
import { Heading3, Small } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { moveLine } from '@/words/words';

const MOVES = ['stay', 'slip'] as const;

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
            {missing && <Missing>Pick one player to follow.</Missing>}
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
              <Pair options={['Stay', 'Slip away']} chosen={slip ? 1 : 0} onChoose={(i) => change({ move: MOVES[i], alibi: MOVES[i] })} />
              <Small>{moveLine(turn.move, pace, view.balance, view.players.length)}</Small>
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
