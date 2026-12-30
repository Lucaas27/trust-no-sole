import { router } from 'expo-router';

import type { Seen } from '@/game/flow';
import { Button, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Content, Page } from '@/ui/page';
import { RolePanel } from '@/ui/role-panel';
import { useHolding } from '@/use-holding';

export function Panel({ game }: { game: Seen }) {
  const cover = useHolding('stay');
  return (
    <Page buttons={<Button label="Done" onPress={() => router.back()} />}>
      <TopBar title="Your role" help="" />
      <Content><StayCover label="Your role" holding={cover}><RolePanel game={game} /></StayCover></Content>
    </Page>
  );
}
