// What stays on the phone. One text holds everything, so it can never be half saved.
import { canResume, upgrade, type Game, type Player } from './flow.ts';

export type Save = { version: 1; player: Player | null; game: Game | null };
export const EMPTY: Save = { version: 1, player: null, game: null };

export const pack = (save: Save) => JSON.stringify(save);

/** Anything this version can't read counts as not there, so a damaged save can't stop the app from opening. */
export function unpack(text: string | null): Save {
  try {
    const save = JSON.parse(text ?? '') as Save;
    if (save.version !== 1) return EMPTY;
    const player = save.player?.name && save.player.shoe ? save.player : null;
    return { version: 1, player, game: player && save.game && canResume(save.game) ? upgrade(save.game) : null };
  } catch {
    return EMPTY;
  }
}
