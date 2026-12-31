import { balances } from './balance.ts';
import { decide } from './bots.ts';
import { type Offer, offers } from './chat.ts';
import { mix, randomFrom } from './random.ts';
import { apply, newTrip, settle } from './rules.ts';
import type { Action, Line, Seat, ShoeId, Trip } from './types.ts';
import { viewFor } from './view.ts';

export type Role = 'innocent' | 'mole' | 'surprise';

const BOTS: readonly { name: string; shoe: ShoeId }[] = [
  { name: 'Bramble', shoe: 'bramble' },
  { name: 'Pip', shoe: 'pip' },
  { name: 'Otto', shoe: 'otto' },
  { name: 'Magda', shoe: 'magda' },
  { name: 'Rufus', shoe: 'rufus' },
  { name: 'Juno', shoe: 'juno' },
  { name: 'Stan', shoe: 'stan' },
  { name: 'Duchess', shoe: 'duchess' },
];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A quick game: you in seat 0, and five bots at random in the shoes that are left. None has your name. Only the tests ask for another number of players. Seed and light are whole numbers picked by chance, separately. */
export function quickGame({ seed, light, name, shoe, role }: { seed: number; light: number; name: string; shoe: ShoeId; role: Role }, players = 6): Trip {
  const random = randomFrom(mix(seed, 3));
  const bots = random.shuffle(BOTS.filter((bot) => bot.shoe !== shoe && !same(bot.name, name))).slice(0, players - 1);
  const seats = Array.from({ length: players }, (_, seat) => seat);
  return newTrip({
    seed,
    light,
    balance: balances.quick,
    schedule: null,
    players: [{ name, shoe, bot: false }, ...bots.map((bot) => ({ ...bot, bot: true }))],
    mole: role === 'mole' ? 0 : random.pick(role === 'surprise' ? seats : seats.slice(1)),
  });
}

/** What the bot in this seat does next, from its own view and its own luck. */
export const botActions = (trip: Trip, seat: Seat): Action[] => decide(viewFor(trip, seat), trip.luck[seat]!);

/** Everything the bot in this seat would say now. */
export const botOffers = (trip: Trip, seat: Seat): Offer[] => (trip.players[seat]!.bot ? offers(viewFor(trip, seat), trip.luck[seat]!) : []);

/** One tap in a quick game: your action, then the bots', then anything that is due. When you say something, they only answer: the talk goes on until you're done. */
export function play(trip: Trip, action: Action, now: number): Trip {
  let next = apply(trip, action, now);
  if (action.type === 'say') return answered(next, now);
  next.players.forEach(({ bot }, seat) => {
    if (bot) for (const one of botActions(next, seat)) next = apply(next, one, now);
  });
  return settle(next, now);
}

/* ---------- Table Talk: who speaks, and in what order ---------- */

/** The offer somebody wants most. The lowest seat goes first when two want it as much. */
const best = (from: Offer[]) => from.reduce<Offer | null>((top, one) => (top && top.weight >= one.weight ? top : one), null);
const speak = (trip: Trip, { seat, line, to }: Offer, now: number) => apply(trip, { type: 'say', seat, line, to }, now);
const everyOffer = (trip: Trip) => trip.players.flatMap((_, seat) => botOffers(trip, seat));

/**
 * The bots' lines before you speak: at most three, or five on the last night. Call it when Table Talk opens, and save what it gives back.
 * It does nothing at any other time, or once anybody has spoken tonight. Without it nobody says anything, and `done` goes on to the suspects.
 */
export function openTalk(trip: Trip, now: number): Trip {
  const { phase, day, balance, players } = trip;
  if (phase !== 'talk' || trip.said?.some(({ night }) => night === day)) return trip;
  const lastNight = day === balance.days;
  const most = lastNight ? 5 : 3;
  const isPerson = (line: Line) => 'who' in line && !players[line.who]!.bot;
  let next = trip;
  for (let place = 1; place <= most; place++) {
    const said = next.said ?? [];
    // What they think of a statement is only for yours. A question needs room for its answer.
    const all = everyOffer(next).filter(({ to, line }) => (!lastNight || to === null) && (to === null || said[to]!.to !== null || (line.type !== 'believe' && line.type !== 'doubt' && line.type !== 'agree')) && !(place === most && line.type === 'ask' && !isPerson(line)));
    // A line to a person comes last.
    const toBots = all.filter(({ line }) => !isPerson(line));
    const one = best(place === most || !toBots.length ? all : toBots);
    if (!one) break;
    if (isPerson(one.line) && lastNight) {
      // Only bots that name a person are left. They've made up their minds, so none of them turns to somebody else now.
      for (const each of all.sort((a, b) => b.weight - a.weight)) next = speak(next, each, now);
      place += all.length - 1;
    } else next = speak(next, one, now);
    if (isPerson(one.line) && !lastNight) break;
  }
  return next;
}

/** At most two bots answer what a person just said. An answer to a bot gets one line back. */
function answered(trip: Trip, now: number): Trip {
  const at = trip.said!.length - 1;
  let next = trip;
  for (let left = trip.said![at]!.to === null ? 2 : 1; left > 0; left--) {
    // Each bot heard the same thing: what the first one answers doesn't change what the second would say.
    const spoken = next.said!.slice(at + 1).map(({ seat }) => seat);
    const one = best(everyOffer(trip).filter(({ to, seat }) => to === at && !spoken.includes(seat)));
    if (!one) break;
    next = speak(next, one, now);
  }
  return next;
}
