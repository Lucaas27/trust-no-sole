// Plays whole games by themselves, for the tests and for odds.mjs. The app doesn't use it.
import { costOf, EXTRA, GOAL, PACES } from './balance.ts';
import { botActions, openTalk, play, quickGame, type Role } from './quick.ts';
import { mix, type Random, randomFrom } from './random.ts';
import { apply, settle } from './rules.ts';
import type { Action, Line, Row, Seat, Trip, Turn, View } from './types.ts';
import { viewFor } from './view.ts';

/** How many games each check plays. */
export const GAMES = 3000;
const ROLES: readonly Role[] = ['innocent', 'mole', 'surprise'];

/** 'bot': this seat plays like a bot. 'chance': any legal choice at all, however silly. */
export type Player = 'bot' | 'chance';
/** What the person in seat 0 says each time they could speak or answer, from their own view. Null when they're finished. */
export type Talker = (view: View, random: Random) => { line: Line; to: number | null } | null;
export type Game = { trip: Trip; moments: Trip[] };

/** One quick game from start to finish. `keep` lists the trip after every single action. `reopen` saves it and opens it again each time. Without `talk` nobody speaks. `picks` replaces seat 0's suspects and votes, and `days` its days. `cast` is how many play. */
export function playThrough(seed: number, you: Player, { role = ROLES[seed % 3]!, others = 'bot' as Player, keep = false, reopen = false, talk = true, says = (() => null) as Talker, picks = (() => null) as (view: View) => Seat | null, days = null as ((view: View) => Action[]) | null, cast = 6 } = {}): Game {
  const random = randomFrom(mix(seed, 99));
  let trip = quickGame({ seed, light: mix(seed, 98), name: 'Alex', shoe: random.pick(['otto', 'rufus', 'duchess'] as const), role }, cast);
  const moments = [trip];
  const move = (next: Trip) => {
    trip = reopen ? (JSON.parse(JSON.stringify(next)) as Trip) : next;
    if (keep) moments.push(trip);
  };
  const sayByChance = (seat: Seat) => {
    const said = lineByChance(viewFor(trip, seat), random);
    if (!said) return;
    const action: Action = { type: 'say', seat, ...said };
    move(seat === 0 && others === 'bot' ? play(trip, action, 0) : apply(trip, action, 0));
  };
  while (trip.phase !== 'over') {
    if (trip.phase === 'talk' && talk) {
      if (others === 'bot') move(openTalk(trip, 0));
      else for (const seat of random.shuffle([1, 2, 3, 4, 5])) for (let i = 0; i < 2; i++) sayByChance(seat);
      if (you === 'chance') for (let i = 0; i < 4; i++) sayByChance(0);
      else for (let said = says(viewFor(trip, 0), random); said; said = says(viewFor(trip, 0), random)) move(play(trip, { type: 'say', seat: 0, ...said }, 0));
    }
    for (const seat of random.shuffle(trip.players.map((_, i) => i))) {
      const actions = seat === 0 && days && trip.phase === 'day' ? days(viewFor(trip, 0)) : (seat === 0 ? you : others) === 'bot' ? botActions(trip, seat) : byChance(trip, seat, random);
      const mine = seat === 0 ? picks(viewFor(trip, 0)) : null;
      for (const action of actions) move(apply(trip, mine !== null && (action.type === 'suspect' || action.type === 'vote') ? { ...action, who: mine } : action, 0));
    }
    move(settle(trip, 0));
  }
  return { trip, moments };
}

/** Anything this seat may say, however silly. */
function lineByChance({ seat, players, day, said, you: { answer, sayLeft } }: View, random: Random): { line: Line; to: number | null } | null {
  const who = random.pick(players.map((_, i) => i).filter((i) => i !== seat));
  const saw = random.pick(['stay', 'slip'] as const);
  if (answer && random.chance(60)) {
    if (answer.spied !== null && random.chance(70)) return { line: { type: 'claim', who, day: answer.spied, saw }, to: answer.to };
    return { line: random.pick(answer.lines), to: answer.to };
  }
  const last = said.at(-1);
  if (players[seat]!.bot && last?.night === day && last.seat !== seat && !['believe', 'doubt', 'agree'].includes(last.line.type) && random.chance(40)) return { line: { type: random.pick(['believe', 'doubt'] as const) }, to: said.length - 1 };
  if (!sayLeft || random.chance(25)) return null;
  const about = 1 + random.below(day);
  return { line: random.pick<Line>([{ type: 'accuse', who }, { type: 'trust', who }, { type: 'claim', who, day: about, saw }, { type: 'ask', who, day: about }]), to: null };
}

/** Any legal choice, using only what this seat can see. */
function byChance(trip: Trip, seat: Seat, random: Random): Action[] {
  const { phase, you, players } = viewFor(trip, seat);
  const others = random.shuffle(players.map((_, i) => i).filter((i) => i !== seat));
  const done: Action = { type: 'done', seat };
  if (phase === 'talk') return [done];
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
