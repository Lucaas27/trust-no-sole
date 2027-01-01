import { oneVoteDecides } from '@trust-no-sole/engine';
import { useLocalSearchParams } from 'expo-router';

import { isNight } from '@/game/flow';
import { useSaved } from '@/game/store';
import { HowTo } from '@/screens/how-to';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function HowToRoute() {
  const { topic, from } = useLocalSearchParams<{ topic?: string; from?: string }>();
  const { player, game } = useSaved();
  const playing = from === 'game' && game !== null;
  const night = playing && isNight(game.at);
  return <NightContext value={night}><StatusBar night={night} /><HowTo topic={topic} playing={playing} mostVotes={playing && !oneVoteDecides(game.view)} game={game} named={player !== null} /></NightContext>;
}
