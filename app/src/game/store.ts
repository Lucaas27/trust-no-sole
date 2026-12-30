// The one place that holds the game. The trip stays in here: screens get `Seen`, which has only what you may know.
// Never log or show the seed, the trip or the mole.
import type { Seat, Turn } from '@trust-no-sole/engine';
import { getRandomValues } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { BACK, choosePace, chooseTurn, newGame, next, seen, type Game, type Player, type Seen, type Step } from './flow';
import { pack, unpack, type Save } from './save';

const KEY = 'trust-no-sole';

type Open = { player: Player | null; game: Seen | null };
let save: Save = unpack(Storage.getItemSync(KEY));
let open: Open = show(save);
const listeners = new Set<() => void>();

function show({ player, game }: Save): Open {
  return { player, game: game && seen(game) };
}

/** Saved before the screen changes, so closing the app can never lose a tap. */
function write(to: Partial<Save>) {
  save = { ...save, ...to };
  Storage.setItemSync(KEY, pack(save));
  open = show(save);
  listeners.forEach((tell) => tell());
}
const change = (how: (game: Game) => Game) => {
  if (save.game) write({ game: how(save.game) });
};

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
const now = () => open;
export const useSaved = () => useSyncExternalStore(subscribe, now);

/** A whole number from the phone's own secure source. */
const chance = () => getRandomValues(new Uint32Array(1))[0]!;

export const game = {
  now,
  setPlayer: (player: Player) => write({ player }),
  /** The seed and the unmasking's light are picked separately, so seeing the light says nothing about the mole. */
  start: () => {
    if (save.player) write({ game: newGame(save.player, chance(), chance()) });
  },
  finish: () => write({ game: null }),
  turned: () => change((one) => (one.turned ? one : { ...one, turned: true })),
  pace: (pace: number) => change((one) => choosePace(one, pace)),
  turn: (turn: Partial<Turn>) => change((one) => chooseTurn(one, turn)),
  pick: (pick: Seat | null) => change((one) => ({ ...one, pick })),
  /** Only from the screen you're on, so a double tap can't jump over one. */
  next: (from: Step, skip?: boolean) => {
    if (save.game?.at === from) change((one) => next(one, Date.now(), skip));
  },
  /** You went back to this screen. */
  back: (to: Step) => {
    if (save.game && BACK[save.game.at] === to) change((one) => ({ ...one, at: to }));
  },
};
