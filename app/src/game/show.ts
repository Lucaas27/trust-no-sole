import { useNavigation } from 'expo-router';
import { useEffect } from 'react';

import { back, type Seen, type Step } from './flow';
import { game } from './store';

type Route = { key?: string; name: string; params?: object };

/** The screens underneath each other: Home, then the one the arrow goes back to, then this one. */
function stack(routes: readonly Route[], now: Seen | null): Route[] {
  const steps = now ? [back(now), now.at].filter((one) => one !== undefined) : [];
  // A screen that's already open is kept as it is.
  const step = (one: Step) => routes.find(({ name, params }) => name === 'game/[step]' && (params as { step?: Step }).step === one) ?? { name: 'game/[step]', params: { step: one } };
  return [routes.find(({ name }) => name === 'index') ?? { name: 'index' }, ...steps.map(step)];
}

/** Shows the screen the game is at, or Home without a game. */
export function useShow() {
  const navigation = useNavigation();
  return () => {
    const state = navigation.getState();
    if (!state) return;
    const routes = stack(state.routes, game.now().game);
    // Expo Router wants the whole state back. It gives new screens their keys.
    navigation.reset({ ...state, index: routes.length - 1, routes } as never);
  };
}

/** The main button of a game's screen. */
export function useNext(from: Step) {
  const show = useShow();
  return (skip?: boolean) => {
    game.next(from, skip);
    show();
  };
}

/** Opening the app straight at a screen leaves out the one its arrow goes back to. This puts it underneath, unseen. */
export function useFillIn(step: Step) {
  const navigation = useNavigation();
  const show = useShow();
  useEffect(() => {
    const now = game.now().game;
    if (now?.at === step && back(now) && navigation.getState()?.routes.length === 2) show();
    // Only as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
