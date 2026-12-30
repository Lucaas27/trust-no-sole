// The plain pages around a night's Sole Suspect: the errand before the first one, the morning after each, and the page for a finished errand.
import { travellers } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens } from '@/theme';
import { Button, TopBar } from '@/ui/controls';
import { PeekCover, StayCover } from '@/ui/cover';
import { ErrandBox, trackerLine } from '@/ui/errand';
import { Content, Page } from '@/ui/page';
import { Portrait, Votes } from '@/ui/players';
import { RolePanel } from '@/ui/role-panel';
import { Body, Display, Heading3 } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { dayTitle, errandReward, errandTask, suspectYou } from '@/words/words';

export function Errand({ game }: { game: Seen }) {
  const cover = useHolding('stay');
  const next = useNext('errand');
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title="Your role" back={false} />
      <Content middle>
        <Display size={tokens.size.h1}>Everyone has a secret errand</Display>
        <Body>Finish yours by day 4 and your next Extra mile costs 1 energy instead of 2. Nobody else sees it.</Body>
        <StayCover label="Your role" holding={cover}><RolePanel game={game} /></StayCover>
      </Content>
    </Page>
  );
}

export function Morning({ game }: { game: Seen }) {
  const { view } = game;
  const cover = useHolding('peek');
  const next = useNext('morning');
  const counts = view.days.at(-1)!.suspected ?? [];
  return (
    <Page
      buttons={
        <>
          <PeekCover label="Only for you" holding={cover} errand={trackerLine(game)}><ErrandBox game={game} /></PeekCover>
          <Button label="Continue" onPress={() => next()} />
        </>
      }>
      <TopBar title={dayTitle(view.day, view.balance)} back={false} />
      <Content middle>
        <Display size={tokens.size.h1}>Who the group suspects</Display>
        <Votes players={view.players} counts={counts} />
        <Body>{suspectYou(counts[view.seat] ?? 0)}</Body>
      </Content>
    </Page>
  );
}

const SHOE = 170;

/** Your errand is done. The page itself only says that there is news. */
export function Finished({ game: { view } }: { game: Seen }) {
  const cover = useHolding('stay');
  const next = useNext('finished');
  const { you, phase, day, balance, players, seat } = view;
  const me = players[seat]!;
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title={dayTitle(day, balance)} back={false} />
      <Content middle>
        {!cover.open && <View style={{ alignSelf: 'center' }}><Picture drawing={travellers[me.shoe].stand.neutral} width={SHOE} height={SHOE} /></View>}
        <Display size={tokens.size.h1}>{'You have\nprivate news'}</Display>
        <Body>Check nobody is looking.</Body>
        <StayCover label="Only for you" holding={cover}>
          {you.errand && (
            <>
              <View style={{ alignSelf: 'center', marginBottom: 4 }}><Portrait player={me} size={104} mood="laughing" /></View>
              <Display size={tokens.size.h2InCover} center accessibilityRole="header">Errand done</Display>
              <Body center>{errandTask(you.errand.errand)}</Body>
              <Heading3 style={{ paddingTop: 9 }}>Your reward</Heading3>
              <Body>{errandReward({ free: you.free, last: phase === 'night' && day === balance.days - 1 })}</Body>
            </>
          )}
        </StayCover>
      </Content>
    </Page>
  );
}
