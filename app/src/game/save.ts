// What stays on the phone. One text holds everything, so it can never be half saved.
import type { Role } from '@trust-no-sole/engine';

import { canResume, upgrade, type Game, type Player } from './flow.ts';

/** `tricks`: this phone has shown the page about the mole's tricks. It isn't part of a game, so a new one doesn't show it again. `newcomer`: no game was ever started here. A file without the mark has played. `role`: your last choice on "Which role?", never which one Surprise me gave. */
export type Save = { version: 1; player: Player | null; game: Game | null; tricks: boolean; newcomer?: true; role?: Role };
export const EMPTY: Save = { version: 1, player: null, game: null, tricks: false, newcomer: true };

const ROLES: readonly unknown[] = ['innocent', 'mole', 'surprise'] satisfies Role[];

export const pack = (save: Save) => JSON.stringify(save);

/** Anything this version can't read counts as not there, so a damaged save can't stop the app from opening. */
export function unpack(text: string | null): Save {
  try {
    const save = JSON.parse(text ?? '') as Save;
    if (save.version !== 1) return EMPTY;
    const player = save.player?.name && save.player.shoe ? save.player : null;
    return { version: 1, player, game: player && save.game && canResume(save.game) ? upgrade(save.game) : null, tricks: save.tricks === true, ...(save.newcomer === true && { newcomer: true }), ...(ROLES.includes(save.role) && { role: save.role }) };
  } catch {
    return EMPTY;
  }
}
