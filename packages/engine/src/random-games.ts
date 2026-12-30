// Plays whole games by themselves, for the tests and for odds.mjs. The app doesn't use it.
import { costOf, EXTRA, GOAL, PACES } from './balance.ts';
import { botActions, quickGame, type Role } from './quick.ts';
import { mix, type Random, randomFrom } from './random.ts';
import { apply, settle } from './rules.ts';
import type { Action, Row, Seat, Trip, Turn } from './types.ts';
import { viewFor } from './view.ts';

/** How many games each check plays. */
export const GAMES = 3000;
const ROLES: readonly Role[] = ['innocent', 'mole', 'surprise'];

/** 'bot': this seat plays like a bot. 'chance': any legal choice at all, however silly. */
export type Player = 'bot' | 'chance';
export type Game = { trip: Trip; moments: Trip[] };

/** One quick game from start to finish. `keep` lists the trip after every single action. `reopen` saves it and opens it again each time. */
export function playThrough(seed: number, you: Player, { role = ROLES[seed % 3]!, others = 'bot' as Player, keep = false, reopen = false } = {}): Game {
  const random = randomFrom(mix(seed, 99));
  let trip = quickGame({ seed, light: mix(seed, 98), name: 'Alex', shoe: random.pick(['otto', 'rufus', 'duchess'] as const), role });
  const moments = [trip];
  const move = (next: Trip) => {
    trip = reopen ? (JSON.parse(JSON.stringify(next)) as Trip) : next;
    if (keep) moments.push(trip);
  };
  while (trip.phase !== 'over') {
    for (const seat of random.shuffle(trip.players.map((_, i) => i))) {
      const actions = (seat === 0 ? you : others) === 'bot' ? botActions(trip, seat) : byChance(trip, seat, random);
      for (const action of actions) move(apply(trip, action, 0));
    }
    move(settle(trip, 0));
  }
  return { trip, moments };
}

/** Any legal choice, using only what this seat can see. */
function byChance(trip: Trip, seat: Seat, random: Random): Action[] {
  const { phase, you, players } = viewFor(trip, seat);
  const others = random.shuffle(players.map((_, i) => i).filter((i) => i !== seat));
  const done: Action = { type: 'done', seat };
  if (phase !== 'day') return random.chance(30) ? [done] : [{ type: phase === 'night' ? 'suspect' : 'vote', seat, who: others[0]! }, done];
  const tenths = random.pick(PACES.filter((pace) => costOf(pace, you.free) <= you.energy!));
  if (tenths < GOAL || random.chance(10)) return [{ type: 'pace', seat, tenths }, done];
  // Only games saved by an older version still do this.
  const free = you.free && tenths < EXTRA && random.chance(50);
  const slips = random.chance(60);
  const rows = (['nothing', 'sabotage', 'falseTrail', 'coverStory'] as Row[]).filter((row) => row === 'nothing' || !you.bag || (you.bag.sabotage > 0 && you.bag[row] > 0));
  const row = random.pick(rows);
  const turn: Turn = {
    move: slips ? 'slip' : 'stay',
    follow: slips ? others.slice(0, (tenths === EXTRA || free) && random.chance(70) ? 2 : 1) : [],
    alibi: random.chance(50) ? 'stay' : 'slip',
    row,
    trail: row === 'falseTrail' && random.chance(80) ? random.pick(others) : null,
    free,
  };
  return [{ type: 'pace', seat, tenths }, { type: 'turn', seat, turn }, done];
}

/** Half the seats are played sensibly and half by pure chance, so odd choices get tried too. */
export const mixedGame = (seed: number, options: { reopen?: boolean } = {}) =>
  playThrough(seed, seed % 4 < 2 ? 'bot' : 'chance', { others: seed % 2 ? 'chance' : 'bot', keep: true, ...options });
