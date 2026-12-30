// The two plain pages around a night's Sole Suspect: the errand before the first one, and the morning after each.
import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens } from '@/theme';
import { Button, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Content, Page } from '@/ui/page';
import { Votes } from '@/ui/players';
import { RolePanel } from '@/ui/role-panel';
import { Body, Display } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { dayTitle, suspectYou } from '@/words/words';

export function Errand({ game }: { game: Seen }) {
  const cover = useHolding('stay');
  const next = useNext('errand');
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title="Your role" back={false} />
      <Content middle>
        <Display size={tokens.size.h1}>Everyone has a secret errand</Display>
        <Body>Finish yours by day 4 and you get a free extra mile. Nobody else sees it.</Body>
        <StayCover label="Your role" holding={cover}><RolePanel game={game} /></StayCover>
      </Content>
    </Page>
  );
}

export function Morning({ game: { view } }: { game: Seen }) {
  const next = useNext('morning');
  const counts = view.days.at(-1)!.suspected ?? [];
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title={dayTitle(view.day, view.balance)} back={false} />
      <Content middle>
        <Display size={tokens.size.h1}>Who the group suspects</Display>
        <Votes players={view.players} counts={counts} />
        <Body>{suspectYou(counts[view.seat] ?? 0)}</Body>
      </Content>
    </Page>
  );
}
