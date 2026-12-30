import { balances } from './balance.ts';
import { decide } from './bots.ts';
import { mix, randomFrom } from './random.ts';
import { apply, newTrip, settle } from './rules.ts';
import type { Action, Seat, ShoeId, Trip } from './types.ts';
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

/** A quick game: you in seat 0, and five bots at random in the shoes that are left. None has your name. Seed and light are whole numbers picked by chance, separately. */
export function quickGame({ seed, light, name, shoe, role }: { seed: number; light: number; name: string; shoe: ShoeId; role: Role }): Trip {
  const random = randomFrom(mix(seed, 3));
  const bots = random.shuffle(BOTS.filter((bot) => bot.shoe !== shoe && !same(bot.name, name))).slice(0, 5);
  const seats = [0, 1, 2, 3, 4, 5];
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

/** One tap in a quick game: your action, then the bots', then anything that is due. */
export function play(trip: Trip, action: Action, now: number): Trip {
  let next = apply(trip, action, now);
  next.players.forEach(({ bot }, seat) => {
    if (bot) for (const one of botActions(next, seat)) next = apply(next, one, now);
  });
  return settle(next, now);
}
