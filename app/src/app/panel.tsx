import { Redirect } from 'expo-router';

import { isNight } from '@/game/flow';
import { useSaved } from '@/game/store';
import { Panel } from '@/screens/panel';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function PanelRoute() {
  const { game } = useSaved();
  if (!game) return <Redirect href="/" />;
  const night = isNight(game.at);
  return <NightContext value={night}><StatusBar night={night} /><Panel game={game} /></NightContext>;
}
