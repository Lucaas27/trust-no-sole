import { Redirect } from 'expo-router';

import { isNight } from '@/game/flow';
import { useSaved } from '@/game/store';
import { Notes } from '@/screens/notes';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function NotesRoute() {
  const { game } = useSaved();
  if (!game) return <Redirect href="/" />;
  const night = isNight(game.at);
  return <NightContext value={night}><StatusBar night={night} /><Notes game={game} /></NightContext>;
}
