import { useSaved } from '@/game/store';
import { Home } from '@/screens/home';
import { Welcome } from '@/screens/welcome';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function Index() {
  const { player, game } = useSaved();
  return (
    <NightContext value={false}>
      <StatusBar />
      {player ? <Home player={player} game={game} /> : <Welcome />}
    </NightContext>
  );
}
