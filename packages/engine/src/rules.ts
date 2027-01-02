import { costOf, EXTRA, GOAL, PACES } from './balance.ts';
import { errandDoneByDay, errandDoneByNight, hasFree, inBag, workOutDay } from './headline.ts';
import { mix, randomFrom } from './random.ts';
import { isReply, isStatement, statementsLeft } from './talk.ts';
import type { Action, Balance, ErrandId, Move, Phase, Player, Row, Seat, Trip, Turn } from './types.ts';
import { tableOf } from './view.ts';

type Reason = 'no-seat' | 'not-now' | 'no-pace' | 'no-energy' | 'no-turn' | 'bad-pick' | 'none-left' | 'no-free-mile' | 'bad-seed';

/** An action the rules don't allow. It carries a reason and nothing about the game. */
export class RuleError extends Error {
  readonly code: Reason;
  constructor(code: Reason) {
    super(code);
    this.name = 'RuleError';
    this.code = code;
  }
}
function need(ok: boolean, code: Reason): asserts ok {
  if (!ok) throw new RuleError(code);
}

const MOVES: readonly Move[] = ['stay', 'slip'];
const ROWS: readonly Row[] = ['nothing', 'sabotage', 'falseTrail', 'coverStory'];
const ERRANDS: readonly ErrandId[] = [1, 2, 3, 4, 5, 6, 7, 8];

export type NewTrip = {
  /** Picked by chance, and secret: everything hidden comes from it. */
  seed: number;
  /** Picked by chance too, but never from the seed: players may see it. */
  light: number;
  balance: Balance;
  schedule: number[] | null;
  players: Player[];
  mole: Seat;
  errands?: ErrandId[];
  /** See `Trip.parts`. */
  parts?: Seat[];
};

export function newTrip({ seed, light, balance, schedule, players, mole, errands, parts }: NewTrip): Trip {
  need(Number.isSafeInteger(seed) && Number.isSafeInteger(light), 'bad-seed');
  return {
    version: 1,
    balance,
    schedule,
    light,
    players,
    mole,
    errands: errands ?? (balance.errandsBy ? randomFrom(mix(seed, 1)).shuffle(ERRANDS).slice(0, players.length) : []),
    ...(parts && { parts }),
    luck: players.map((_, seat) => mix(seed, 2, seat)),
    day: 1,
    phase: 'day',
    seats: players.map(() => ({ energy: balance.energy, tenths: null, turn: null, done: false, suspect: null, picked: false, vote: null, errandDone: null, freeUsed: false })),
    bag: balance.bag,
    history: [],
    said: [],
    log: [],
  };
}

/** Records one action. It first settles anything already due, so nothing can reach a finished day. */
export function apply(before: Trip, action: Action, now: number): Trip {
  const trip = settle(before, now);
  const { seat } = action;
  const mine = trip.seats[seat];
  need(mine !== undefined, 'no-seat');
  const during = (phase: Phase) => need(trip.phase === phase && !mine.done, 'not-now');
  const isOther = (who: Seat) => who !== seat && trip.players[who] !== undefined;
  const save = (change: Partial<typeof mine>): Trip => ({
    ...trip,
    seats: trip.seats.map((one, i) => (i === seat ? { ...one, ...change } : one)),
    log: [...trip.log, { at: now, action }],
  });

  switch (action.type) {
    case 'pace': {
      const { tenths } = action;
      during('day');
      if (mine.energy === null) {
        need(Number.isInteger(tenths) && ((tenths >= 0 && tenths <= GOAL) || tenths === EXTRA), 'no-pace');
        return save({ tenths });
      }
      need(PACES.includes(tenths), 'no-pace');
      need(costOf(tenths, hasFree(trip, seat)) <= mine.energy, 'no-energy');
      return save({ tenths, turn: mine.turn && fit(mine.turn, tenths) });
    }
    case 'turn':
      during('day');
      checkTurn(trip, seat, action.turn, isOther);
      return save({ turn: action.turn });
    case 'say': {
      const { line, to } = action;
      during('talk');
      const table = tableOf(trip);
      need(to === null ? isStatement(line, seat, table) : isReply(line, to, seat, table), 'bad-pick');
      need(to !== null || statementsLeft(table, seat) > 0, 'none-left');
      return { ...save({}), said: [...table.said, { night: trip.day, seat, to, line }] };
    }
    case 'suspect':
      during('night');
      need(isOther(action.who), 'bad-pick');
      return save({ suspect: action.who, picked: true });
    case 'vote':
      during('vote');
      need(isOther(action.who), 'bad-pick');
      return save({ vote: action.who });
    case 'done':
      need(trip.phase !== 'over' && !mine.done, 'not-now');
      need(trip.phase !== 'day' || mine.energy === null || mine.tenths !== null, 'no-pace');
      return save({ done: true });
  }
}

/** Quick games: a slower pace takes away what it can't do. An easy day has no turn. */
function fit(turn: Turn, tenths: number): Turn | null {
  if (tenths < GOAL) return null;
  return tenths === EXTRA ? { ...turn, free: false } : { ...turn, follow: turn.follow.slice(0, turn.free ? 2 : 1) };
}

function checkTurn(trip: Trip, seat: Seat, turn: Turn, isOther: (who: Seat) => boolean) {
  const { move, follow, alibi, row, trail, free } = turn;
  const { energy, tenths } = trip.seats[seat]!;
  const quick = energy !== null;
  need(MOVES.includes(move) && MOVES.includes(alibi) && ROWS.includes(row), 'bad-pick');
  need(!quick || (tenths !== null && tenths >= GOAL), 'no-turn');
  need(!free || (hasFree(trip, seat) && !(quick && tenths === EXTRA)), 'no-free-mile');
  const most = !quick || tenths === EXTRA || free ? 2 : 1;
  need(move === 'stay' ? follow.length === 0 : follow.length >= 1 && follow.length <= most, 'bad-pick');
  need(follow.every(isOther) && new Set(follow).size === follow.length, 'bad-pick');
  need(trail === null || (row === 'falseTrail' && isOther(trail)), 'bad-pick');
  // Only the mole can get this one, and only about their own bag. Anybody else's row does nothing, so it's never refused.
  need(seat !== trip.mole || inBag(trip, row), 'none-left');
}

/** Works out every Headline, morning and vote that is due. Running it twice changes nothing. */
export function settle(trip: Trip, now: number): Trip {
  let settled = trip;
  while (isDue(settled, now)) settled = { day: endDay, talk: endTalk, night: endNight, vote: endVote }[settled.phase as Exclude<Phase, 'over'>](settled);
  return settled;
}

function isDue({ phase, day, schedule, seats }: Trip, now: number) {
  if (phase === 'over') return false;
  return schedule ? now >= schedule[2 * (day - 1) + (phase === 'day' ? 0 : 1)]! : seats.every(({ done }) => done);
}

function endDay(trip: Trip): Trip {
  const today = workOutDay(trip);
  const history = [...trip.history, today];
  const { strike } = today;
  return {
    ...trip,
    // Walking trips have no Table Talk yet, and neither does a first game saved without errands.
    phase: trip.schedule || (trip.parts && !trip.errands.length) ? evening(trip) : 'talk',
    history,
    bag: {
      sabotage: trip.bag.sabotage - (strike ? 1 : 0),
      falseTrail: trip.bag.falseTrail - (strike?.row === 'falseTrail' && strike.trail !== null ? 1 : 0),
      coverStory: trip.bag.coverStory - (strike?.row === 'coverStory' ? 1 : 0),
    },
    seats: trip.seats.map((one, seat) => ({
      ...one,
      energy: one.energy === null ? null : one.energy - costOf(one.tenths ?? 0, today.deeds[seat]!.free),
      tenths: null,
      turn: null,
      done: false,
      errandDone: one.errandDone ?? (trip.day <= trip.balance.errandsBy && errandDoneByDay(trip.errands[seat]!, seat, history) ? trip.day : null),
      freeUsed: one.freeUsed || today.deeds[seat]!.free,
    })),
  };
}

/** Suspects, or on the last night the votes. */
const evening = ({ day, balance }: Trip): Phase => (day === balance.days ? 'vote' : 'night');

const endTalk = (trip: Trip): Trip => ({ ...trip, phase: evening(trip), seats: trip.seats.map((one) => ({ ...one, done: false })) });

function endNight(trip: Trip): Trip {
  const suspects = trip.seats.map(({ suspect }) => suspect);
  const picked = trip.seats.map((one) => one.picked ?? true);
  const history = trip.history.map((record, i) => (i === trip.day - 1 ? { ...record, suspects, picked } : record));
  return {
    ...trip,
    phase: 'day',
    day: trip.day + 1,
    history,
    seats: trip.seats.map((one, seat) => ({
      ...one,
      done: false,
      picked: false,
      // The night after the last errand day is too late: those picks are counted after that day's Headline.
      errandDone: one.errandDone ?? (trip.day < trip.balance.errandsBy && errandDoneByNight(trip.errands[seat]!, seat, history) ? trip.day : null),
    })),
  };
}

/** Anyone who missed the vote votes for their last Sole Suspect, if they ever picked one. */
const endVote = (trip: Trip): Trip => ({ ...trip, phase: 'over', seats: trip.seats.map((one) => ({ ...one, done: false, vote: one.vote ?? one.suspect })) });
