import { Redirect, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { BACK, isNight, type Seen, type Step } from '@/game/flow';
import { useFillIn } from '@/game/show';
import { game as store, useSaved } from '@/game/store';
import { GameScreen } from '@/screens/game';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function StepRoute() {
  const { step } = useLocalSearchParams<{ step: Step }>();
  const { game } = useSaved();
  // While the next screen slides in, this one keeps what it had. The game itself has already moved on.
  const [shown, setShown] = useState<Seen | null>(() => (game && (game.at === step || BACK[game.at] === step) ? game : null));
  if (game?.at === step && shown !== game) setShown(game);
  useFillIn(step);
  // The arrow, a swipe and Android's back button all end up here.
  useFocusEffect(useCallback(() => store.back(step), [step]));

  if (!shown) return <Redirect href="/" />;
  return (
    <NightContext value={isNight(step)}>
      {/* The unmasking is orange, so its clock is dark. */}
      <StatusBar night={isNight(step) && step !== 'unmask'} />
      <GameScreen step={step} game={shown} />
    </NightContext>
  );
}
