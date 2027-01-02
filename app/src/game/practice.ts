// The practice mystery: one short puzzle over two nights. It is no part of a game, and is saved apart from it.
// Four travellers and you. Each play, chance gives the four their parts, and everything said follows from one saved number.
import { mix, randomFrom, type Random, type ShoeId } from '@trust-no-sole/engine';

/** One of the four, by place. The places never say anything about the parts. */
export type Seat = 0 | 1 | 2 | 3;
export type Who = Seat | 'you';
export type Night = 1 | 2;
export type Face = 'shocked' | 'suspicious' | 'laughing' | 'nervous' | 'smug' | 'innocent';
export type PracticeStep = 'intro' | 'night1' | 'news1' | 'talk' | 'said' | 'morning' | 'news2' | 'vote' | 'reveal';
/** The mole, the innocent who lies on night 1, and two who keep going. */
export type Parts = readonly [mole: Seat, fibber: Seat, c: Seat, d: Seat];
export type Practice = {
  version: 2;
  four: readonly [ShoeId, ShoeId, ShoeId, ShoeId];
  parts: Parts;
  seed: number;
  at: PracticeStep;
  /** Whom you spied on on night 1. */
  one?: Seat;
  /** Whether you told the table what you saw. */
  share?: boolean;
  /** Whom you spied on on night 2. */
  two?: readonly [Seat, Seat];
  vote?: Seat;
};

export const SEATS: readonly Seat[] = [0, 1, 2, 3];
const CAST: readonly ShoeId[] = ['pip', 'otto', 'juno', 'magda', 'bramble', 'rufus'];
const FACES: readonly Face[] = ['shocked', 'suspicious', 'laughing', 'nervous', 'smug', 'innocent'];

/** Nobody else has your shoe, or a name like yours. `seed` is any whole number from chance. */
export function newPractice(you: { shoe: ShoeId; name: string }, seed: number): Practice {
  const four = CAST.filter((shoe) => shoe !== you.shoe && shoe !== you.name.trim().toLowerCase()).slice(0, 4) as unknown as Practice['four'];
  const parts = randomFrom(mix(seed)).shuffle(SEATS) as unknown as Parts;
  return { version: 2, four, parts, seed, at: 'intro' };
}

export const moleOf = (p: Practice) => p.parts[0];
export const fibberOf = (p: Practice) => p.parts[1];
export const stopped = (p: Practice, seat: Seat, night: Night) => seat === p.parts[0] || (night === 1 && seat === p.parts[1]);
/** Whom each of the four spied on that night: a seat, you, or nobody. */
export const spiedOn = (p: Practice, seat: Seat, night: Night): Who | null => {
  const [mole, fibber, c, d] = p.parts;
  if (night === 2) return seat === mole ? 'you' : null;
  return seat === mole ? c : seat === fibber ? d : null;
};

export type Sighting = { seat: Seat; night: Night; stopped: boolean };
/** What your own spying has told you so far. */
export function sightings(p: Practice): Sighting[] {
  const look = (seat: Seat, night: Night) => ({ seat, night, stopped: stopped(p, seat, night) });
  return [...(p.one === undefined ? [] : [look(p.one, 1)]), ...(p.two ?? []).map((seat) => look(seat, 2))];
}
/**
 * Who could still be the mole, from the Headlines' counts and what you saw. Seeing someone keep going clears them.
 * Seeing a stop proves something only on night 2, when you and one other stopped.
 */
export function candidates(p: Practice): Seat[] {
  const seen = sightings(p);
  const caught = seen.find((one) => one.night === 2 && one.stopped);
  return caught ? [caught.seat] : SEATS.filter((seat) => !seen.some((one) => one.seat === seat && !one.stopped));
}

/** What the reveal may claim. `certain`: the counts and your sightings leave only the mole. */
export const verdict = (p: Practice) => ({ right: p.vote === moleOf(p), certain: candidates(p).length === 1 });

/** Nobody names themself, or someone they saw keep going. */
const canName = (p: Practice, by: Seat, about: Who) => {
  if (about === by) return false;
  return about === 'you' || spiedOn(p, by, 1) !== about || stopped(p, about, 1);
};

export type Line = { by: Seat; about: Seat };
export type Look = { by: Seat; face: Face };
/** Who speaks first and second as the trip starts. Chance only, whatever their part. */
export const intro = (p: Practice) => randomFrom(mix(p.seed, 4)).shuffle(SEATS).slice(0, 2) as [Seat, Seat];

/** The two lines before you speak: one trusts, one accuses. */
export function opening(p: Practice): { trust: Line; think: Line } {
  const random = randomFrom(mix(p.seed, 1));
  const [a, b] = random.shuffle(SEATS) as [Seat, Seat];
  return {
    trust: { by: a, about: random.pick(SEATS.filter((seat) => seat !== a)) },
    think: { by: b, about: random.pick(SEATS.filter((seat) => canName(p, b, seat))) },
  };
}

export type Answer =
  /** You said they stopped: they deny it, someone accuses them, and a third pulls a face. */
  | { kind: 'stop'; about: Seat; accuses: Line; faces: Look[] }
  /** You said they kept going: they are pleased, and someone else is accused. */
  | { kind: 'went'; about: Seat; accuses: Line }
  /** You said nothing: someone asks about it, and another pulls a face. */
  | { kind: 'kept'; asks: Seat; face: Look };

export function answer(p: Practice): Answer {
  const random = randomFrom(mix(p.seed, 2));
  const face = (by: Seat): Look => ({ by, face: random.pick(FACES) });
  const { trust, think } = opening(p);
  if (!p.share || p.one === undefined) {
    const asks = random.pick(SEATS.filter((seat) => seat !== think.by));
    return { kind: 'kept', asks, face: face(random.pick(SEATS.filter((seat) => seat !== asks && seat !== think.by))) };
  }
  const about = p.one;
  // Someone who hasn't spoken yet, so that nobody takes back what they just said.
  const by = random.pick(SEATS.filter((seat) => seat !== about && seat !== trust.by && seat !== think.by));
  if (stopped(p, about, 1)) {
    const third = random.pick(SEATS.filter((seat) => seat !== about && seat !== by));
    return { kind: 'stop', about, accuses: { by, about }, faces: [face(third)] };
  }
  const named = random.pick(SEATS.filter((seat) => seat !== about && canName(p, by, seat)));
  return { kind: 'went', about, accuses: { by, about: named } };
}

/** Whom each of the four suspects in the morning. Opinions: they follow the talk, never anything hidden. */
export function picks(p: Practice): { by: Seat; about: Who }[] {
  const random: Random = randomFrom(mix(p.seed, 3));
  const { trust, think } = opening(p);
  const said = answer(p);
  const leans: Seat[] = [];
  if (said.kind === 'stop') {
    // The accuser and one more, not the one who said they trust them.
    const others = SEATS.filter((seat) => seat !== said.about && seat !== said.accuses.by);
    const free = others.filter((seat) => !(trust.by === seat && trust.about === said.about));
    leans.push(said.accuses.by, random.pick(free));
  }
  return SEATS.map((by) => {
    if (said.kind === 'stop' && by === said.about) return { by, about: 'you' as const };
    // Silence has a price, whoever the mole is.
    if (said.kind === 'kept' && by === said.asks) return { by, about: 'you' as const };
    if (said.kind !== 'kept' && leans.includes(by)) return { by, about: said.about };
    if (said.kind === 'went' && by === said.accuses.by) return { by, about: said.accuses.about };
    const may = ([...SEATS, 'you'] as Who[]).filter((about) =>
      canName(p, by, about) && !(said.kind !== 'kept' && about === said.about) && !(trust.by === by && trust.about === about));
    return { by, about: think.by === by && may.includes(think.about) ? think.about : random.pick(may) };
  });
}

/** What the reveal may point at, one sighting a person: the stop that caught them, or those seen to keep going. */
export function clues(p: Practice): { kind: 'caught' | 'others' | 'two'; left: Seat[]; shown: Sighting[] } {
  const left = candidates(p);
  const seen = sightings(p);
  const caught = seen.find((one) => one.night === 2 && one.stopped);
  if (caught) return { kind: 'caught', left, shown: [caught] };
  const shown = seen.filter((one, i) => !one.stopped && seen.findIndex((other) => !other.stopped && other.seat === one.seat) === i);
  return { kind: left.length > 1 ? 'two' : 'others', left, shown };
}

/** The one innocent the reveal explains: whom you accused wrongly, or the one who stopped on night 1. `spied`: on whom, if they stopped. */
export function aside(p: Practice): { seat: Seat; spied: Seat | null } {
  const seat = p.vote === undefined || p.vote === moleOf(p) ? fibberOf(p) : p.vote;
  return { seat, spied: seat === fibberOf(p) ? (spiedOn(p, seat, 1) as Seat) : null };
}

/** What the Headline counts. Your own turn is one of each night's stops. */
export function counts(p: Practice, night: Night) {
  const stops = SEATS.filter((seat) => stopped(p, seat, night)).length;
  // All four say they kept going, and you say you stopped.
  return { stopped: 1 + stops, lied: stops };
}

/** One step on, with the choice that step asks for. From any other step, or without it, nothing happens, so nothing can be said twice. */
export function advance(p: Practice, from: PracticeStep, choice?: Seat | boolean | readonly [Seat, Seat]): Practice {
  if (p.at !== from) return p;
  switch (from) {
    case 'intro': return { ...p, at: 'night1' };
    case 'night1': return isSeat(choice) ? { ...p, at: 'news1', one: choice } : p;
    case 'news1': return { ...p, at: 'talk' };
    case 'talk': return typeof choice === 'boolean' ? { ...p, at: 'said', share: choice } : p;
    case 'said': return { ...p, at: 'morning' };
    case 'morning': return isTwo(choice) ? { ...p, at: 'news2', two: choice } : p;
    case 'news2': return { ...p, at: 'vote' };
    case 'vote': return isSeat(choice) ? { ...p, at: 'reveal', vote: choice } : p;
    case 'reveal': return p;
  }
}

const STEPS: readonly PracticeStep[] = ['intro', 'night1', 'news1', 'talk', 'said', 'morning', 'news2', 'vote', 'reveal'];
const isSeat = (one: unknown): one is Seat => SEATS.includes(one as Seat);
const isTwo = (one: unknown): one is readonly [Seat, Seat] => Array.isArray(one) && one.length === 2 && one.every(isSeat) && one[0] !== one[1];
const fourOf = (list: unknown, from: readonly unknown[]) => Array.isArray(list) && new Set(list).size === 4 && list.length === 4 && list.every((one) => from.includes(one));

/** Anything this version can't read counts as not there, also an older practice. */
export function readPractice(text: string | null): Practice | null {
  try {
    const p = JSON.parse(text ?? '') as Practice;
    const at = STEPS.indexOf(p.at);
    const after = (step: PracticeStep) => at >= STEPS.indexOf(step);
    const ok = p.version === 2 && at >= 0 && fourOf(p.four, CAST) && fourOf(p.parts, SEATS) && Number.isInteger(p.seed)
      && (!after('news1') || isSeat(p.one)) && (!after('said') || typeof p.share === 'boolean') && (!after('news2') || isTwo(p.two)) && (!after('reveal') || isSeat(p.vote));
    return ok ? p : null;
  } catch {
    return null;
  }
}
