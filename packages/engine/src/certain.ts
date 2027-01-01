import { reallyAway } from './suspicion.ts';
import type { Move, PublicDay, Seat, View } from './types.ts';

// What one innocent player can be certain of, from the Headlines, what everyone said, their own days and what they saw. It never says which player is the last one left.
// It's private: it goes by what only this player knows, so it's only for behind their cover.

/** Why somebody can't be the mole. `day` is the last day it goes by. */
export type Reason =
  /** The Headline's numbers prove that they stayed, to everybody. `said` is how many said they slipped away. */
  | { kind: 'numbers'; day: number; why: 'none' | 'count' | 'all'; said: number; slippedAway: number }
  /** You were the only one who lied, so everyone else told the truth. */
  | { kind: 'yourLie'; day: number }
  /** What you did yourself, with the numbers. */
  | { kind: 'yourDay'; day: number }
  /** Two slipped away and one was you. You saw both of these slip away, and only one can be a trick. */
  | { kind: 'oneOfTwo'; day: number; slips: Seat[] }
  /** Two slipped away and one was you. You saw `slip` slip away and this one stay, and one trick can't fake both. */
  | { kind: 'bothFake'; day: number; slip: Seat }
  /** What you saw that day, with the numbers. */
  | { kind: 'sawDay'; day: number }
  /** You saw them stay on two days with a sabotage, and a Cover Story works once. */
  | { kind: 'twice'; day: number; days: number[] }
  /** Only everything together. */
  | { kind: 'all'; day: number };

/**
 * What a sighting is worth.
 * - `plain`: nothing about the mole. There was no sabotage, or you're the mole.
 * - `bare`: only one player is left, and saying more would name them.
 * - `cant`: they can't be the mole. `stay`: they aren't, unless it was a trick.
 * - `sure`: they really slipped away. `slip`: they did, unless it was a trick. `either`: they're the mole, or a trick framed them.
 */
export type Means = 'plain' | 'bare' | 'cant' | 'stay' | 'sure' | 'slip' | 'either';
/** `trick`: a trick could still explain it. */
export type Sighting = { day: number; who: Seat; saw: Move; said: Move; means: Means; trick: boolean };

export type Certain = {
  /** The others who could still be the mole. */
  could: Seat[];
  /** The rest, the newest reason first. */
  ruledOut: { who: Seat[]; reason: Reason }[];
  /** It took what you saw to get to `could`. */
  bySight: boolean;
  sightings: Sighting[];
};

type Trick = 'none' | 'cover' | 'trail';
/** A day with a sabotage. `slips` has every way that the numbers allow, as bits: seat 2 slipped away if bit 2 is set. */
type Struck = { day: number; open: PublicDay; move: Move; saw: { who: Seat; saw: Move }[]; slips: number[] };
type Options = { sight?: boolean; only?: number };

const slipped = (slips: number, who: Seat): Move => ((slips >> who) & 1 ? 'slip' : 'stay');

/** Everything that could have happened that day, whoever the mole is. */
function struckDays({ seat, days, you }: View): Struck[] {
  return days.flatMap((open, i) => {
    if (open.sabotage === 'none') return [];
    const { move, saw } = you.days[i]!;
    const { alibis, slippedAway, lied } = open;
    const slips: number[] = [];
    for (let mask = 0; mask < 1 << alibis.length; mask++) {
      if (slipped(mask, seat) !== move) continue;
      let away = 0;
      let lies = 0;
      alibis.forEach((alibi, who) => {
        const really = slipped(mask, who);
        if (really === 'slip') away++;
        if (really !== alibi) lies++;
      });
      if (away === slippedAway && lies === lied) slips.push(mask);
    }
    return [{ day: open.day, open, move, saw, slips }];
  });
}

/** Every story that fits. For each player who could be the mole, what each sighting may really have been. */
function stories({ seat, players, balance: { bag } }: View, struck: readonly Struck[], { sight = true, only }: Options = {}) {
  const could: Seat[] = [];
  /** By day and player: some story has it faked, and some story has an innocent player really do it. */
  const seen = new Map<string, { fake: boolean; honest: boolean }>();
  const days = only === undefined ? struck : struck.filter(({ day }) => day === only);
  players.forEach((_, mole) => {
    if (mole === seat) return;
    const fitting = days.map(({ saw, slips }) => {
      const fits: Record<Trick, number[]> = { none: [], cover: [], trail: [] };
      for (const mask of slips) {
        if (slipped(mask, mole) !== 'slip') continue;
        const wrong = sight ? saw.filter((one) => one.saw !== slipped(mask, one.who)) : [];
        if (!wrong.length) fits.none.push(mask);
        // The mole looks as if they stayed.
        if (bag.coverStory && sight && saw.every((one) => one.saw === (one.who === mole ? 'stay' : slipped(mask, one.who)))) fits.cover.push(mask);
        // One other player looks as if they slipped away.
        if (bag.falseTrail && wrong.length === 1 && wrong[0]!.who !== mole && wrong[0]!.saw === 'slip') fits.trail.push(mask);
      }
      return fits;
    });
    /** The other days fit too, and each trick works once a game. */
    const others = (skip: number, cover: boolean, trail: boolean, i = 0): boolean => {
      if (i === fitting.length) return true;
      if (i === skip) return others(skip, cover, trail, i + 1);
      const fits = fitting[i]!;
      return (fits.none.length > 0 && others(skip, cover, trail, i + 1)) || (!cover && fits.cover.length > 0 && others(skip, true, trail, i + 1)) || (!trail && fits.trail.length > 0 && others(skip, cover, true, i + 1));
    };
    if (!others(-1, false, false)) return;
    could.push(mole);
    days.forEach(({ day, saw }, i) => {
      for (const trick of ['none', 'cover', 'trail'] as const) {
        const masks = fitting[i]![trick];
        if (!masks.length || !others(i, trick === 'cover', trick === 'trail')) continue;
        for (const one of saw) {
          const key = `${day} ${one.who}`;
          const fact = seen.get(key) ?? { fake: false, honest: false };
          for (const mask of masks) {
            if (slipped(mask, one.who) !== one.saw) fact.fake = true;
            else if (one.who !== mole) fact.honest = true;
          }
          seen.set(key, fact);
        }
      }
    });
  });
  return { could, seen };
}

/** Who really stayed on a day with a sabotage, from what everybody was told. */
function proven({ day, open }: Struck): { out: Seat[]; reason: Reason } {
  const { alibis, slippedAway, lied } = open;
  const who = (move: Move) => alibis.flatMap((alibi, seat) => (alibi === move ? [seat] : []));
  const really = reallyAway(open);
  const said = who('slip').length;
  const reason = (why: 'none' | 'count' | 'all'): Reason => ({ kind: 'numbers', day, why, said, slippedAway });
  if (really.stay === 0) return { out: who('stay'), reason: reason(lied ? 'count' : 'none') };
  return { out: really.slip === 0 ? who('slip') : [], reason: reason('all') };
}

export function certain(view: View): Certain {
  const { seat, players, days, you, balance } = view;
  /** The first game has none, so there every sighting is true. */
  const tricks = balance.bag.falseTrail + balance.bag.coverStory > 0;
  const struck = struckDays(view);
  const proofs = struck.map(proven);
  const others = players.map((_, who) => who).filter((who) => who !== seat);
  const plain = days.flatMap(({ day, alibis }, i) => you.days[i]!.saw.map(({ who, saw }): Sighting => ({ day, who, saw, said: alibis[who]!, means: 'plain', trick: false })));
  // The search takes it that you're innocent, so the mole gets only what everybody can work out.
  const { could, seen } = you.mole ? { could: others.filter((who) => !proofs.some(({ out }) => out.includes(who))), seen: null } : stories(view, struck);

  const latest = [...struck].reverse();
  const without = new Map<string, Seat[]>();
  /** Who could be the mole by that day alone. */
  const by = (day: number, sight: boolean) => {
    const key = `${day} ${sight}`;
    const known = without.get(key) ?? stories(view, struck, { sight, only: day }).could;
    without.set(key, known);
    return known;
  };
  const why = (who: Seat): Reason => {
    const proof = proofs.filter(({ out }) => out.includes(who)).at(-1);
    if (proof) return proof.reason;
    for (const { day, open, move } of latest) if (!by(day, false).includes(who)) return { kind: open.lied === 1 && move !== open.alibis[seat] && open.alibis[who] === 'stay' ? 'yourLie' : 'yourDay', day };
    for (const { day, open, saw } of latest) {
      if (by(day, true).includes(who)) continue;
      const slips = saw.filter((one) => one.saw === 'slip').map((one) => one.who);
      if (tricks && open.slippedAway === 2 && slips.length === 2) return { kind: 'oneOfTwo', day, slips };
      if (tricks && open.slippedAway === 2 && slips.length === 1 && saw.some((one) => one.saw === 'stay' && one.who === who)) return { kind: 'bothFake', day, slip: slips[0]! };
      return { kind: 'sawDay', day };
    }
    const stayed = struck.filter(({ saw }) => saw.some((one) => one.who === who && one.saw === 'stay')).map(({ day }) => day);
    if (stayed.length > 1) return { kind: 'twice', day: stayed.at(-1)!, days: stayed.slice(-2) };
    return { kind: 'all', day: struck.at(-1)!.day };
  };
  const groups = new Map<string, { who: Seat[]; reason: Reason }>();
  for (const who of others) {
    if (could.includes(who)) continue;
    const reason = why(who);
    const key = JSON.stringify(reason);
    const group = groups.get(key) ?? { who: [], reason };
    group.who.push(who);
    groups.set(key, group);
  }

  const worth = ({ day, who, saw }: Sighting): Pick<Sighting, 'means' | 'trick'> => {
    const fact = seen?.get(`${day} ${who}`);
    if (!fact) return { means: 'plain', trick: false };
    if (could.length === 1) return { means: 'bare', trick: tricks };
    if (!could.includes(who)) return { means: 'cant', trick: fact.fake };
    if (saw === 'stay') return { means: 'stay', trick: true };
    if (!fact.fake) return { means: 'sure', trick: false };
    return { means: fact.honest ? 'slip' : 'either', trick: true };
  };
  return {
    could,
    ruledOut: [...groups.values()].sort((a, b) => b.reason.day - a.reason.day || b.who.length - a.who.length),
    bySight: !you.mole && could.length < others.length && stories(view, struck, { sight: false }).could.length > could.length,
    sightings: plain.map((one) => ({ ...one, ...worth(one) })),
  };
}
