// The one place that holds the game. The trip stays in here: screens get `Seen`, which has only what you may know.
// Never log or show the seed, the trip or the mole.
import type { Line, Role, Seat, Turn } from '@trust-no-sole/engine';
import { getRandomValues } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { back, choosePace, chooseTurn, firstGame, type Game, newGame, next, type Player, say, seen, type Seen, type Step, type GuideId } from './flow';
import { pack, unpack, type Save } from './save';

const KEY = 'trust-no-sole';

type Open = { player: Player | null; game: Seen | null; newcomer?: true; role?: Role };
let save: Save = unpack(Storage.getItemSync(KEY));
let open: Open = show(save);
/** The screen the game has just moved on to, until it shows. Only then does its clip play: it isn't saved, so opening the app again goes to the page itself. */
let arriving: Step | null = null;
const listeners = new Set<() => void>();

function show({ player, game, newcomer, role }: Save): Open {
  return { player, game: game && seen(game), newcomer, role };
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

function begin(make: (player: Player, seed: number, light: number) => Game, choice?: Pick<Save, 'role'>) {
  if (!save.player) return;
  write({ game: make(save.player, chance(), chance()), newcomer: undefined, ...choice });
  arriving = 'role';
}

export const game = {
  now,
  setPlayer: (player: Player) => write({ player }),
  /** The seed and the unmasking's light are picked separately, so seeing the light says nothing about the mole. */
  /** With a role, it's the one you chose, and it's remembered. Without, you're innocent and the last choice stays. */
  start: (role?: Role) => begin((...you) => newGame(...you, role), role && { role }),
  /** The one that teaches the game, a new thing each day. */
  startFirst: () => begin(firstGame),
  finish: () => write({ game: null }),
  turned: () => change((one) => (one.turned ? one : { ...one, turned: true })),
  pace: (pace: number) => change((one) => choosePace(one, pace)),
  turn: (turn: Partial<Turn>) => change((one) => chooseTurn(one, turn)),
  pick: (pick: Seat | null) => change((one) => ({ ...one, pick })),
  /** A guide of the tutorial is done with, and won't come again. */
  guided: (id: GuideId) => change((one) => (one.guides?.includes(id) ? one : { ...one, guides: [...(one.guides ?? []), id] })),
  /** Said once and saved at once: it can't be taken back. */
  say: (line: Line, to: number | null) => change((one) => say(one, line, to, Date.now())),
  /** Only from the screen you're on, so a double tap can't jump over one. */
  next: (from: Step, skip?: boolean) => {
    if (save.game?.at !== from) return;
    // Its Continue is what counts as having seen the page, so closing the app on it loses nothing.
    const to = next(save.game, Date.now(), { skip, knows: save.tricks });
    // A turn with something missing goes nowhere.
    if (to === save.game) return;
    write({ game: to, tricks: save.tricks || from === 'tricks' });
    arriving = to.at;
  },
  isArriving: (at: Step) => arriving === at,
  arrived: () => {
    arriving = null;
  },
  /** You went back to this screen. */
  back: (to: Step) => {
    if (open.game && back(open.game) === to) change((one) => ({ ...one, at: to }));
  },
};
