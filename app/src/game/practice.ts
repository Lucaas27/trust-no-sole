// The practice mystery: one short puzzle over two days, yesterday and today. It is no part of a game, and is saved apart from it.
// Seven suspects and you. Chance, from one saved number, decides who the mole is and what the others did and say.
import { mix, randomFrom, type ShoeId } from '@trust-no-sole/engine';

/** A suspect, by place among the seven. The places never say anything about the parts. */
export type Seat = number;
export type Who = Seat | 'you';
export type Day = 'yesterday' | 'today';
export type Pair = readonly [Seat, Seat];
export type Deal = {
  mole: Seat;
  /** The one other suspect who stopped yesterday: to spy, and then lied about it. */
  liar: Seat;
  /** Whom each of those two spied on yesterday. */
  spied: readonly [byMole: Seat, byLiar: Seat];
  /** Which of those two admits stopping at Table Talk. Either, half the time each. */
  admits: Seat;
  /** Who speaks on the road. */
  road: readonly [Seat, Seat, Seat];
  /** Whom one of them claims to know something about. */
  rumour: Seat;
  /** Who speaks first at Table Talk, and who says they think it's them. Never the one who admits. */
  talk: readonly [first: Seat, second: Seat];
};
export const STEPS = ['meet', 'road', 'spy1', 'say1', 'news1', 'saw1', 'talk', 'replies', 'gift', 'spy2', 'say2', 'news2', 'saw2', 'vote', 'reveal'] as const;
export type Step = (typeof STEPS)[number];
export type Practice = {
  version: 3;
  /** Your shoe. */
  you: ShoeId;
  seed: number;
  deal: Deal;
  at: Step;
  /** Whom you spied on yesterday. */
  one?: Seat;
  /** Whether you said "I kept going" yesterday, which is a lie. */
  lie1?: boolean;
  /** Whether you told the others what you saw. */
  share?: boolean;
  /** Whom you spied on today. */
  two?: Pair;
  lie2?: boolean;
  vote?: Seat;
};

export const SEATS: readonly Seat[] = [0, 1, 2, 3, 4, 5, 6];
/** In the order they stand on the choosing pages. Rufus takes the place of whoever's shoe is yours. */
const CAST: readonly ShoeId[] = ['juno', 'otto', 'magda', 'stan', 'pip', 'bramble', 'duchess'];
export const suspectsOf = (you: ShoeId): ShoeId[] => CAST.map((shoe) => (shoe === you ? 'rufus' : shoe));

function dealFrom(seed: number, you: ShoeId): Deal {
  const random = randomFrom(mix(seed));
  const [mole, liar] = random.shuffle(SEATS) as [Seat, Seat];
  const target = (by: Seat) => random.pick(SEATS.filter((seat) => seat !== by));
  const spied = [target(mole), target(liar)] as const;
  // The first to speak says they kept going, so they aren't the one who admits stopping. Picked before the admitter, so it says nothing about the mole.
  const first = random.pick(SEATS);
  const admits = first === mole ? liar : first === liar ? mole : random.chance(50) ? mole : liar;
  const second = random.pick(SEATS.filter((seat) => seat !== first));
  const road = random.shuffle(SEATS).slice(0, 3) as unknown as Deal['road'];
  const magda = suspectsOf(you).indexOf('magda');
  const rumour = random.pick(SEATS.filter((seat) => seat !== magda));
  return { mole, liar, spied, admits, road, rumour, talk: [first, second] };
}

/** `seed` is any whole number from chance. */
export const newPractice = (you: ShoeId, seed: number): Practice => ({ version: 3, you, seed, deal: dealFrom(seed, you), at: 'meet' });

export const stopped = (p: Practice, who: Who, day: Day) => who === 'you' || who === p.deal.mole || (day === 'yesterday' && who === p.deal.liar);
/** Did they say they kept going? All seven do, both days. */
export const saidKept = (p: Practice, who: Who, day: Day) => who !== 'you' || (day === 'yesterday' ? p.lie1 : p.lie2) === true;
/** Whom the mole or the other liar spied on yesterday. */
export const spiedBy = (p: Practice, seat: Seat) => p.deal.spied[seat === p.deal.mole ? 0 : 1];

const EVERYONE: readonly Who[] = ['you', ...SEATS];
/** What the Headline counts: how many stopped, and how many said other than they did. Never who. */
export function counts(p: Practice, day: Day) {
  return {
    stopped: EVERYONE.filter((who) => stopped(p, who, day)).length,
    lied: EVERYONE.filter((who) => saidKept(p, who, day) === stopped(p, who, day)).length,
  };
}

export type Sighting = { seat: Seat; day: Day; stopped: boolean };
/** What your own spying has told you so far. */
export function sightings(p: Practice): Sighting[] {
  const look = (seat: Seat, day: Day) => ({ seat, day, stopped: stopped(p, seat, day) });
  return [...(p.one === undefined ? [] : [look(p.one, 'yesterday')]), ...(p.two ?? []).map((seat) => look(seat, 'today'))];
}

/**
 * Who could still be the mole, from what you know for certain: what you did and said, both Headlines and your own sightings.
 * Every possible mole and other liar is tried against them. What the others claim and admit never counts.
 */
export function candidates(p: Practice): Seat[] {
  const seen = sightings(p);
  const news = (world: Practice) => JSON.stringify([counts(world, 'yesterday'), counts(world, 'today')]);
  const real = news(p);
  const fits = (mole: Seat, liar: Seat) => {
    const world = { ...p, deal: { ...p.deal, mole, liar } };
    return news(world) === real && seen.every((one) => stopped(world, one.seat, one.day) === one.stopped);
  };
  return SEATS.filter((mole) => SEATS.some((liar) => liar !== mole && fits(mole, liar)));
}

const isSeat = (one: unknown): one is Seat => SEATS.includes(one as Seat);
const isPair = (one: unknown): one is Pair => Array.isArray(one) && one.length === 2 && one.every(isSeat) && one[0] !== one[1];
const isBool = (one: unknown): one is boolean => typeof one === 'boolean';

/** One step on, with the choice that step asks for. From any other step, or without it, nothing happens, so nothing can be said twice. */
export function advance(p: Practice, from: Step, choice?: Seat | boolean | Pair): Practice {
  if (p.at !== from) return p;
  const to = (change: Partial<Practice> = {}): Practice => ({ ...p, ...change, at: STEPS[STEPS.indexOf(from) + 1] ?? 'reveal' });
  switch (from) {
    case 'spy1': return isSeat(choice) ? to({ one: choice }) : p;
    case 'say1': return isBool(choice) ? to({ lie1: choice }) : p;
    case 'talk': return isBool(choice) ? to({ share: choice }) : p;
    case 'spy2': return isPair(choice) ? to({ two: choice }) : p;
    case 'say2': return isBool(choice) ? to({ lie2: choice }) : p;
    case 'vote': return isSeat(choice) ? to({ vote: choice }) : p;
    case 'reveal': return p;
    default: return to();
  }
}

const dealt = (d: Deal | undefined) =>
  !!d && isPair([d.mole, d.liar]) && Array.isArray(d.spied) && d.spied.length === 2 && d.spied.every(isSeat) && d.spied[0] !== d.mole && d.spied[1] !== d.liar
  && (d.admits === d.mole || d.admits === d.liar) && isPair(d.talk) && d.talk[0] !== d.admits && Array.isArray(d.road) && d.road.length === 3 && new Set(d.road.filter(isSeat)).size === 3 && isSeat(d.rumour);

/** Anything this version can't read counts as not there, also an older practice. */
export function readPractice(text: string | null): Practice | null {
  try {
    const p = JSON.parse(text ?? '') as Practice;
    const at = STEPS.indexOf(p.at);
    const after = (step: Step) => at > STEPS.indexOf(step);
    const ok = p.version === 3 && at >= 0 && (CAST.includes(p.you) || p.you === 'rufus') && Number.isInteger(p.seed) && dealt(p.deal)
      && (!after('spy1') || isSeat(p.one)) && (!after('say1') || isBool(p.lie1)) && (!after('talk') || isBool(p.share))
      && (!after('spy2') || isPair(p.two)) && (!after('say2') || isBool(p.lie2)) && (!after('vote') || isSeat(p.vote));
    return ok ? p : null;
  } catch {
    return null;
  }
}
