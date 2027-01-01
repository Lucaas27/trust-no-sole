// The line on Sole Suspect and on the Verdict: who can't be the mole, and why. Your notes starts from it, and adds what only you know in what-you-know.ts.
// It uses only the Headline's numbers and what everyone said. A trick changes only what a spy is told, so no trick can fool it.
import type { PublicDay, Seat, View } from '@trust-no-sole/engine';

/** What it goes by. Everybody was told all of this. */
export type HintDay = Pick<PublicDay, 'day' | 'sabotage' | 'slippedAway' | 'lied' | 'alibis'>;
/**
 * `out` are the others it can't be, and only 'out' names anyone. With fewer than two of them left it says how many players that leaves, and never who.
 * `use` are the days that prove it.
 */
export type Hint = { kind: 'none' | 'open' | 'out' | 'two' | 'one'; out: Seat[]; use: number[]; bold: string; text: string };

export const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const list = (all: readonly (string | number)[], word = 'and') => (all.length < 2 ? `${all[0] ?? ''}` : `${all.slice(0, -1).join(', ')} ${word} ${all.at(-1)}`);
/** "day 3", "days 3 and 5" */
export const daysOf = (days: readonly number[]) => `day${days.length > 1 ? 's' : ''} ${list(days)}`;

type Proof = { day: number; /** They really stayed. */ out: Seat[]; why: 'none' | 'count' | 'all'; said: number; slipped: number };
/**
 * Who really stayed on a day with a sabotage. Everyone who lied either hid that they slipped away or made it up, and the two numbers say how many did each.
 * If nobody hid it, everyone who said they stayed did. If everyone who said they slipped away made it up, they stayed.
 */
function prove({ day, alibis, slippedAway, lied }: HintDay): Proof {
  const who = (move: 'stay' | 'slip') => alibis.flatMap((alibi, seat) => (alibi === move ? [seat] : []));
  const said = who('slip');
  const hid = (slippedAway - said.length + lied) / 2;
  const madeUp = lied - hid;
  const counts = { day, said: said.length, slipped: slippedAway };
  if (!hid) return { ...counts, out: who('stay'), why: lied ? 'count' : 'none' };
  return { ...counts, out: madeUp && madeUp === said.length ? said : [], why: 'all' };
}

/** The sentence for one day. `who` is what it calls those who really stayed. */
export function provenBy({ day, why, said, slipped }: Pick<Proof, 'day' | 'why' | 'said' | 'slipped'>, who: string) {
  const so = `${who} really stayed, while the mole slipped away.`;
  if (why === 'none') return `Nobody lied on day ${day}, so ${so}`;
  if (why === 'count') return `On day ${day}, ${NUMBERS[said]} said they slipped away but only ${NUMBERS[slipped]} did. Nobody else lied, so ${so}`;
  return `The numbers for day ${day} only fit if everyone who said they slipped away lied. So ${so}`;
}

/** The fewest days that rule all of them out, the latest ones if there's a choice. */
function fewest(days: readonly Proof[], who: readonly Seat[]): Proof[] {
  let best: Proof[] = [...days];
  for (let mask = 1; mask < 1 << days.length; mask++) {
    const some = days.filter((_, i) => (mask >> i) & 1);
    if (!who.every((seat) => some.some(({ out }) => out.includes(seat)))) continue;
    if (some.length < best.length || (some.length === best.length && some.at(-1)!.day >= best.at(-1)!.day)) best = some;
  }
  return best;
}

export function hint(days: readonly HintDay[], names: readonly string[], you: Seat, last = false): Hint {
  const struck = days.filter(({ sabotage }) => sabotage !== 'none').map(prove);
  if (!struck.length) return { kind: 'none', out: [], use: [], bold: 'It could be anyone.', text: last ? 'There was no sabotage.' : "There's been no sabotage yet." };

  const ruledOut = names.map((_, seat) => seat).filter((seat) => struck.some(({ out }) => out.includes(seat)));
  const out = ruledOut.filter((seat) => seat !== you);
  if (names.length - 1 - out.length < 2) {
    const left = names.length - ruledOut.length;
    const use = fewest(struck, ruledOut).map(({ day }) => day);
    const when = use.length === 2 ? `both day ${use[0]} and day ${use[1]}` : use.length > 2 ? `all of ${daysOf(use)}` : daysOf(use);
    return { kind: left === 1 ? 'one' : 'two', out: [], use, bold: `Only ${NUMBERS[left]} player${left > 1 ? 's' : ''} could be the mole.`, text: `Nobody else could have slipped away on ${when}.` };
  }
  if (out.length) {
    const proofs = fewest(struck, out);
    const use = proofs.map(({ day }) => day);
    const text =
      proofs.length > 1
        ? `${proofs.every((one) => one.why === 'none') ? `Nobody lied on ${daysOf(use)}, so` : `The numbers for ${daysOf(use)} show that`} each of them really stayed on a day the mole slipped away.`
        : provenBy(proofs[0]!, out.length > 1 ? 'they' : names[out[0]!]!);
    return { kind: 'out', out, use, bold: `It isn't ${list(out.map((seat) => names[seat]!), 'or')}.`, text };
  }
  const { day } = struck.at(-1)!;
  // Everybody can work out that you're innocent, and nothing about the others.
  const others = ruledOut.length > 0;
  return { kind: 'open', out: [], use: [day], bold: `It could still be ${others ? 'any of the others' : 'anyone'}.`, text: `The mole slipped away on day ${day}, but the numbers don't rule out anyone${others ? ' else' : ''}.` };
}

/** After it, once there's been a sabotage. The same for every role, whatever they saw. */
export const NOTES_ADD = 'Your notes add what only you know.';

/** The hint after the days so far. It's the same for every role. */
export const hintFor = ({ days, players, seat, balance }: Pick<View, 'days' | 'players' | 'seat' | 'balance'>): Hint =>
  hint(days, players.map(({ name }) => name), seat, days.length === balance.days);
