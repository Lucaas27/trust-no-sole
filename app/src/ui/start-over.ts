import { Alert } from 'react-native';

import type { Seen } from '@/game/flow';
import type { askNew } from '@/words/words';

/** Before a game that's on is lost, the phone's own box asks. Without one, or once its replay is over, there's nothing to lose, so it doesn't. */
export function startOver(game: Seen | null, ask: typeof askNew, start: () => void) {
  if (!game || game.at === 'again') return start();
  const { title, message, no, yes } = ask(game.view.day, game.view.balance);
  Alert.alert(title, message, [{ text: no, style: 'cancel' }, { text: yes, style: 'destructive', onPress: start }], { cancelable: true });
}
