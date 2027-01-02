import { game } from '@/game/store';

/** Opening the app during a game goes straight to where you left it, and someone new who closed it on the tutorial's question gets that again. Links keep their own page. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  const { game: on, player, newcomer } = game.now();
  const to = on ? `/game/${on.at}` : player && newcomer ? '/tutorial' : null;
  const home = path.replace(/^[^:]+:/, '').replace(/\?.*$/, '').replaceAll('/', '') === '';
  return initial && home && to ? to : path;
}
