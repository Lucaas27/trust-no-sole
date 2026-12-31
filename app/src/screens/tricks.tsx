import { useNext } from '@/game/show';
import { Button, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Tricks } from '@/ui/tricks';
import { TRICKS } from '@/words/tricks';

/** Once on each phone, after the first Headline with a sabotage. It takes nothing from the game, so it can't hint at anything. */
export function MolesTricks() {
  const next = useNext('tricks');
  return (
    <Page buttons={<Button label="Continue" onPress={() => next()} />}>
      <TopBar title={TRICKS.title} />
      <Content><Tricks /></Content>
    </Page>
  );
}
