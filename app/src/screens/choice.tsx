import { Redirect, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useLayout } from '@/theme';
import { Button, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Body, Display, Small } from '@/ui/text';
import { Walkers } from '@/ui/walkers';
import { CHOICE } from '@/words/words';

/** Opening the app straight at this page puts Your shoe underneath, unseen, for Back to go to. */
function useShoeBehind() {
  const navigation = useNavigation();
  useEffect(() => {
    const state = navigation.getState();
    // Pushed from Your shoe, the list may not have this page yet.
    if (state?.routes.length !== 2 || state.routes[1]!.name !== 'tutorial') return;
    const [home, here] = state.routes;
    navigation.reset({ ...state, index: 2, routes: [home, { name: 'shoe' }, here] } as never);
    // Only as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** After Your shoe, for a phone that never started a game: the tutorial, or straight to a game. */
export function Choice() {
  const { width, side } = useLayout();
  const show = useShow();
  // As the page opens: a button's own game mustn't send it away.
  const [asks] = useState(() => Boolean(store.now().player && store.now().newcomer));
  useShoeBehind();
  if (!asks) return <Redirect href="/" />;
  const go = (start: () => void) => () => {
    start();
    show();
  };
  return (
    <Page
      bar={<TopBar />}
      buttons={
        <>
          <Button label={CHOICE.play} onPress={go(store.startFirst)} />
          <Button second label={CHOICE.skip} onPress={go(store.start)} />
          <Small center>{CHOICE.later}</Small>
        </>
      }>
      <Content middle>
        <Walkers shoes={['stan', 'magda', 'bramble', 'juno', 'pip', 'otto']} walking={false} width={width - 2 * side} />
        <Display size={tokens.size.h1} center accessibilityRole="header">{CHOICE.title}</Display>
        <Body center>{CHOICE.text}</Body>
      </Content>
    </Page>
  );
}
