// A quick game from one screen to the next. The rules decide what happened, and this decides which screen comes after it.
// Nothing here draws, saves or picks by chance, so a whole game can be played in a test.
import { EASY, EXTRA, firstGame as scripted, openTalk, play, quickGame, RuleError, viewFor, type Action, type Line, type Seat, type ShoeId, type Trip, type Turn, type View } from '@trust-no-sole/engine';

export type Player = { name: string; shoe: ShoeId };
/** What you'll do and say today, as far as you've chosen it. The rules only ever get a whole one. */
export type Choices = Omit<Turn, 'move' | 'alibi'> & { move: Turn['move'] | null; alibi: Turn['alibi'] | null };
/** `energy` is the day's page: the pace, what you'll do and what you'll say. Saved games know it by that name. */
export type Step = 'role' | 'energy' | 'headline' | 'tricks' | 'early' | 'talk' | 'suspect' | 'errand' | 'finished' | 'morning' | 'map' | 'last' | 'verdict' | 'loss' | 'unmask' | 'replay' | 'again';

/** Everything about the game being played. Screens never get this: `trip` holds the mole. They get `seen`. */
export type Game = {
  trip: Trip;
  at: Step;
  /** The shoe has been turned over once, so Continue shows. */
  turned: boolean;
  /** What's chosen but not done yet. The rules hear about it with Done. */
  pace: number;
  turn: Choices;
  pick: Seat | null;
  /** `turn` holds only what the player chose. Missing in games saved when it was filled in by itself. */
  asks?: boolean;
  /** The errand page has been shown. Missing in games saved when it still came after the first Sole Suspect. */
  told?: boolean;
  /** The page for your finished errand has been shown. Missing in games saved before it existed. */
  cheered?: boolean;
  /** The tutorial's guides you've finished. */
  guides?: GuideId[];
};
/** The tutorial's guides, in the order they come when two could show at once. */
export const GUIDES = ['pace', 'stop', 'say', 'numbers', 'talk', 'notes', 'tabs', 'sabotage'] as const;
export type GuideId = (typeof GUIDES)[number];
/** What the green buttons say about errands. Null until they're given out. Only 'done' is about yours, and only once its page has been shown. */
export type Tracker = 'open' | 'done' | 'up' | null;
/** All a screen may know. */
export type Seen = Omit<Game, 'trip'> & { view: View; tracker: Tracker; tutorial: boolean };

const YOU: Seat = 0;
const NOTHING: Choices = { move: null, follow: [], alibi: null, row: 'nothing', trail: null, free: false };

const isWhole = (turn: Choices): turn is Turn => turn.move !== null && turn.alibi !== null && (turn.move === 'stay' || turn.follow.length > 0);
/** What Done still needs, the first in the order of the page: what you'll do, who to spy on, or what you'll say. */
export const missing = (turn: Choices) => (isWhole(turn) ? null : turn.move === null ? 'do' : turn.move === 'slip' && !turn.follow.length ? 'who' : 'say');

/** Where the arrow goes. Only these screens have one that stays in the game. The page about the tricks comes after the last Headline when that has the first sabotage. */
export const back = ({ at, view: { phase, day, balance } }: Pick<Seen, 'at' | 'view'>): Step | undefined => {
  const headline = day === balance.days ? 'last' : 'headline';
  // The night stays in Table Talk until you pick, so what was said can be read again. A night that had none goes back to the Headline.
  if (at === 'suspect' || at === 'verdict') return phase === 'talk' ? 'talk' : headline;
  return at === 'talk' || at === 'tricks' ? headline : undefined;
};

/** A night is Table Talk until your pick. A game saved before it had screens is already past it. */
const NIGHT: View['phase'][] = ['night', 'talk'];
const PHASE: Record<Step, View['phase'][]> = {
  role: ['day'], energy: ['day'], morning: ['day'], map: ['day'],
  headline: NIGHT, tricks: [...NIGHT, 'vote'], early: NIGHT, errand: [...NIGHT, 'day'], finished: [...NIGHT, 'day'], talk: ['talk'], suspect: NIGHT,
  last: ['vote', 'talk'], verdict: ['vote', 'talk'],
  loss: ['over'], unmask: ['over'], replay: ['over'], again: ['over'],
};

/** It's day from the map until Done. Night runs from the Headline until the next map. */
export const isNight = (at: Step) => at !== 'map' && at !== 'energy';

export function seen({ trip, ...rest }: Game): Seen {
  const view = viewFor(trip, YOU);
  return { ...rest, view, tracker: tracker(rest, view), tutorial: isTutorial(trip) };
}
function tracker({ told, cheered }: Omit<Game, 'trip'>, { day, you: { errand } }: View): Tracker {
  if (!errand || !(told || day > 1)) return null;
  // While your finished errand still waits for its page, this stays the same as for everyone else.
  return cheered ? 'done' : errand.daysLeft ? 'open' : 'up';
}

/** What you'll do and say used to have a page of its own, after the pace. */
const pageOf = (at: Step | 'turn'): Step => (at === 'turn' ? 'energy' : at);

/** A saved game this version can go on with. */
export function canResume({ at: saved, trip }: Game) {
  const at = pageOf(saved);
  return trip.version === 1 && PHASE[at].includes(trip.phase);
}

/** Brings a game saved by an earlier version up to date. */
export function upgrade(game: Game): Game {
  const { trip } = game;
  let { pace, turn, cheered } = game;
  if (cheered === undefined) {
    const { errandDone, freeUsed } = trip.seats[YOU]!;
    // These pages come before the errand's own page, so it still comes.
    cheered = errandDone !== null && (freeUsed || !['headline', 'early', 'morning'].includes(game.at));
  }
  // The free extra mile used to be a switch on a Goal day. It costs the same as the Fast day it now is.
  if (turn.free && trip.phase === 'day') {
    pace = EXTRA;
    turn = { ...turn, free: false };
  }
  // Nothing says whether these were chosen or filled in. Keep going was the first choice, so it may be nobody's. Nobody stops by accident, but what they'd say was filled in then too.
  if (!game.asks) turn = { ...turn, move: turn.move === 'slip' ? 'slip' : null, alibi: null };
  return { ...game, at: pageOf(game.at), pace, turn, cheered, asks: true };
}

/** A day's pace before you've chosen one. Saved games from before keep the one they have. */
export const UNCHOSEN = 0;
/** A new day opens with no pace chosen. With no soles left there's only Slow. */
const fresh = (trip: Trip) => ({ trip, pace: trip.seats[YOU]!.energy ? UNCHOSEN : EASY, turn: NOTHING, pick: trip.seats[YOU]!.suspect });

export function newGame(player: Player, seed: number, light: number): Game {
  // You always play as an innocent for now.
  return { ...fresh(quickGame({ seed, light, ...player, role: 'innocent' })), at: 'role', turned: false, told: false, cheered: false, asks: true };
}

/** The tutorial: a first game with the pages of a real one and guides on top. The bots follow a script. */
export const firstGame = (player: Player, seed: number, light: number): Game => ({ ...fresh(scripted({ seed, light, ...player, tutorial: true })), at: 'role', turned: false, told: false, cheered: false, asks: true });
const isFirst = ({ parts }: Trip) => parts !== undefined;
/** Only the tutorial has errands. A first game saved before it has none, and no guides, suspects or round table. */
const isTutorial = (trip: Trip) => isFirst(trip) && trip.errands.length > 0;

/** How many players a turn can follow. */
export const mostFollows = (pace: number) => (pace === EXTRA ? 2 : 1);

export function choosePace(game: Game, pace: number): Game {
  // On a Slow day everyone stays, and the rules never hear of a turn. What was chosen waits for another pace, apart from the mole's sabotage: that is dropped.
  return { ...game, pace, turn: pace === EASY ? { ...game.turn, row: 'nothing', trail: null } : fit(game.turn, pace) };
}

export function chooseTurn(game: Game, change: Partial<Turn>): Game {
  const { move } = game.turn;
  // Someone who changes their mind says it again. The old words could be a lie nobody meant.
  const switched = move !== null && change.move !== undefined && change.move !== move;
  const turn = fit({ ...game.turn, ...(switched && { alibi: null }), ...change }, game.pace);
  return { ...game, turn };
}

const fit = (turn: Choices, pace: number): Choices => {
  const row = pace === EASY ? 'nothing' : turn.row;
  // Only a False Trail frames someone.
  return { ...turn, row, trail: row === 'falseTrail' ? turn.trail : null, follow: turn.move === 'slip' ? turn.follow.slice(0, mostFollows(pace)) : [] };
};

/** Did the group get to Rome at this Headline, and not before? */
const justArrived = ({ trip }: Game) => {
  const lefts = viewFor(trip, YOU).days.map(({ left }) => left);
  return lefts.at(-1) === 0 && lefts.at(-2) !== 0;
};

/** One thing said at Table Talk. A tap that comes too late changes nothing. */
export function say(game: Game, line: Line, to: number | null, now: number): Game {
  try {
    return { ...game, trip: play(game.trip, { type: 'say', seat: YOU, line, to }, now) };
  } catch (error) {
    if (error instanceof RuleError) return game;
    throw error;
  }
}

/** The main button. `skip` leaves the night without a new suspect. `knows` is whether this phone has shown the page about the mole's tricks. */
export function next(game: Game, now: number, { skip = false, knows = true } = {}): Game {
  const { at, pick } = game;
  // The others have their say as the page opens.
  const go = (to: Step): Game => ({ ...game, at: to, ...(to === 'talk' && { trip: openTalk(game.trip, now) }) });
  const act = (trip: Trip, ...actions: Action[]) => actions.reduce((one, action) => play(one, action, now), trip);
  const done: Action = { type: 'done', seat: YOU };
  const finished = game.trip.seats[YOU]!.errandDone !== null && !game.cheered;
  const first = isFirst(game.trip);
  /** The night of an old first game has nothing to do, so the next day opens at once. */
  const morning = (): Game => ({ ...game, ...fresh(act(game.trip, done)), at: 'map' });
  const lastDay = game.trip.day === game.trip.balance.days;
  const talking = game.trip.phase === 'talk';
  /** After the night's news: Table Talk, unless the night began before it had screens. */
  const night = (): Step => (talking ? 'talk' : lastDay ? 'verdict' : 'suspect');
  /** What's done in Table Talk is done once you pick. */
  const picked = (trip: Trip) => (trip.phase === 'talk' ? act(trip, done) : trip);
  // The errand comes first on day 1, because one of them starts with that night's suspect.
  const evening = () => (first && !isTutorial(game.trip) ? morning() : go(game.trip.day === 1 ? 'errand' : finished ? 'finished' : night()));
  const afterHeadline = () => (lastDay ? go(night()) : justArrived(game) ? go('early') : evening());
  const endDay = (trip: Trip): Game => {
    const evening = act(trip, done);
    return { ...game, ...fresh(evening), at: evening.day === evening.balance.days ? 'last' : 'headline' };
  };

  switch (at) {
    // Every day opens with where the group is: day 1 at the start.
    case 'role':
      return go('map');
    case 'energy': {
      const { pace, turn } = game;
      if (pace === UNCHOSEN) return game;
      const travel: Action = { type: 'pace', seat: YOU, tenths: pace };
      // Everyone stays on a Slow day.
      if (pace === EASY) return endDay(act(game.trip, travel));
      return isWhole(turn) ? endDay(act(game.trip, travel, { type: 'turn', seat: YOU, turn })) : game;
    }
    // The first Headline with a sabotage explains the tricks, to everyone alike. It never looks at whether one was used.
    case 'headline':
    case 'last':
      // A first game has no tricks to explain, and doesn't count as having been shown them.
      return !first && !knows && viewFor(game.trip, YOU).days.at(-1)!.sabotage !== 'none' ? go('tricks') : afterHeadline();
    case 'tricks':
      return afterHeadline();
    case 'early':
      return evening();
    case 'errand':
      return { ...go(game.trip.phase === 'day' ? 'morning' : night()), told: true };
    case 'talk':
      return go(lastDay ? 'verdict' : 'suspect');
    case 'suspect': {
      const trip = act(picked(game.trip), ...(skip || pick === null ? [] : [{ type: 'suspect', seat: YOU, who: pick } as const]), done);
      return { ...game, ...fresh(trip), at: trip.day === 2 && !game.told ? 'errand' : 'morning' };
    }
    case 'morning':
      return go(finished ? 'finished' : 'map');
    case 'finished':
      return { ...go(game.trip.phase === 'day' ? 'map' : night()), cheered: true };
    case 'map':
      return go('energy');
    case 'verdict': {
      const trip = act(picked(game.trip), ...(pick === null ? [] : [{ type: 'vote', seat: YOU, who: pick } as const]), done);
      // What the mole took today is told now, on a page of its own.
      return { ...game, trip, at: viewFor(trip, YOU).days.at(-1)!.sabotage === 'none' ? 'unmask' : 'loss' };
    }
    case 'loss':
      return go('unmask');
    case 'unmask':
      return go('replay');
    case 'replay':
    case 'again':
      return go('again');
  }
}
