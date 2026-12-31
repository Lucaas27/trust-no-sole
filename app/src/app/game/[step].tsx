import { Redirect, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { back, isNight, type Seen, type Step } from '@/game/flow';
import { useFillIn } from '@/game/show';
import { game as store, useSaved } from '@/game/store';
import { GameScreen } from '@/screens/game';
import { NightContext } from '@/theme';
import { WithMap } from '@/ui/any-map';
import { StatusBar } from '@/ui/status-bar';

export default function StepRoute() {
  const { step } = useLocalSearchParams<{ step: Step }>();
  const { game } = useSaved();
  // While the next screen slides in, this one keeps what it had. The game itself has already moved on.
  const [shown, setShown] = useState<Seen | null>(() => (game && (game.at === step || back(game) === step) ? game : null));
  if (game?.at === step && shown !== game) setShown(game);
  useFillIn(step);
  // The arrow, a swipe and Android's back button all end up here.
  useFocusEffect(useCallback(() => store.back(step), [step]));

  // The clip in front of a screen plays once, as the game gets there.
  const [clip] = useState(() => store.isArriving(step));
  useEffect(() => store.arrived(), []);

  if (!shown) return <Redirect href="/" />;
  return (
    <NightContext value={isNight(step)}>
      {/* A clip goes from day to night, so these three set the clock's colour themselves. */}
      {step !== 'headline' && step !== 'last' && step !== 'unmask' && <StatusBar night={isNight(step)} />}
      <WithMap view={shown.view}><GameScreen step={step} game={shown} clip={clip} /></WithMap>
    </NightContext>
  );
}
