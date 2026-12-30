import { game } from '@/game/store';

/** Opening the app during a game goes straight to where you left it. Links keep their own page. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  const at = game.now().game?.at;
  const home = path.replace(/^[^:]+:/, '').replace(/\?.*$/, '').replaceAll('/', '') === '';
  return initial && home && at ? `/game/${at}` : path;
}
