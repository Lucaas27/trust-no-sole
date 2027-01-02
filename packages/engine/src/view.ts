import { GOAL, kmAdded } from './balance.ts';
import { trackErrand } from './errand.ts';
import { byNight, countPicks, hasFree, wasFollowed } from './headline.ts';
import { openLine, statementsLeft, type Table } from './talk.ts';
import type { Deed, Ending, Named, PrivateDay, PublicDay, ReplayDay, Row, Seat, Trip, View } from './types.ts';

/** What the mole did on a finished day: the row they chose, whether the sabotage happened, and whom a False Trail named. */
export type OwnDay = { row: Row; sabotaged: boolean; trail: Seat | null };

const lied = ({ move, alibi }: Deed) => move !== alibi;
const progress = ({ history }: Trip) => history.reduce((km, day) => km + day.covered - day.lost, 0);

/** Everything one player may know, and nothing else. It lists what is allowed, and never takes the truth and removes from it. */
export function viewFor(trip: Trip, seat: Seat): View & { you: { days: { own: OwnDay }[] } } {
  const { players, balance, light, day, phase, history, mole } = trip;
  const mine = trip.seats[seat]!;
  const table = tableOf(trip);
  const { days, said } = table;
  const talking = phase === 'talk' && !mine.done;
  return {
    seat,
    players,
    balance,
    light,
    firstGame: trip.parts !== undefined,
    day,
    phase,
    left: days.reduce((km, { left }) => left ?? km, balance.rome),
    days,
    nights: namedNights(trip),
    said,
    you: {
      mole: seat === mole,
      bag: seat === mole ? trip.bag : null,
      energy: mine.energy,
      tenths: mine.tenths,
      turn: mine.turn,
      done: mine.done,
      suspect: mine.suspect,
      vote: mine.vote,
      sayLeft: talking ? statementsLeft(table, seat) : 0,
      answer: talking ? openLine(table, seat) : null,
      errand: history.length && trip.errands.length ? trackErrand(trip, seat) : null,
      free: (phase === 'day' || phase === 'night' || (phase === 'talk' && day < balance.days)) && mine.energy !== 0 && hasFree(trip, seat),
      days: history.map((_, i) => privateDay(trip, seat, i)),
    },
    ending: phase === 'over' ? ending(trip) : null,
  };
}

/** What everybody at the table knows. */
export const tableOf = (trip: Trip): Table => ({ day: trip.day, balance: trip.balance, players: trip.players, days: publicDays(trip), said: trip.said ?? [] });

function publicDays({ history, balance, phase }: Trip): PublicDay[] {
  let km = 0;
  return history.map(({ deeds, strike, covered, lost, suspects }, i) => {
    km += covered - lost;
    const hidden = i + 1 === balance.days && phase !== 'over';
    return {
      day: i + 1,
      covered: hidden ? null : covered,
      slippedAway: deeds.filter(({ move }) => move === 'slip').length,
      lied: deeds.filter(lied).length,
      sabotage: !strike ? 'none' : hidden ? 'hidden' : strike.strength,
      lost: hidden ? null : lost,
      left: hidden ? null : Math.max(0, balance.rome - km),
      alibis: deeds.map(({ alibi }) => alibi),
      suspected: suspects && countPicks(suspects),
    };
  });
}

/** Named from the morning after, when the totals are. */
const namedNights = ({ history }: Trip) =>
  history.flatMap(({ suspects, picked }) => (suspects ? [suspects.map((whom, seat): Named | null => (whom === null ? null : { whom, tonight: picked?.[seat] ?? true }))] : []));

function privateDay({ history, mole, seats, errands, balance, players }: Trip, seat: Seat, i: number): PrivateDay & { own: OwnDay } {
  const record = history[i]!;
  const { move, follows, row, trail, tenths } = record.deeds[seat]!;
  const followed = wasFollowed(record, seat);
  return {
    day: i + 1,
    move,
    km: kmAdded(balance, players.length, tenths, move),
    saw: follows,
    followed,
    covered: seat === mole && followed && record.strike?.row === 'coverStory',
    noSabotage: seat === mole && move === 'stay' && tenths >= GOAL && row !== 'nothing' ? row : null,
    errandDone: seats[seat]!.errandDone === i + 1 && !byNight(errands[seat]!),
    suspect: record.suspects?.[seat] ?? null,
    // Empty in the same shape for everybody else: older saves can hold their guesses.
    own: seat === mole ? { row, sabotaged: record.strike !== null, trail } : { row: 'nothing', sabotaged: false, trail: null },
  };
}

/** Does one person play alone, in a game where an innocent's vote then decides? It can't tell if they are innocent, so it gives nothing away. */
export const oneVoteDecides = ({ balance, players }: Pick<View, 'balance' | 'players'>) => balance.oneVote === true && players.filter(({ bot }) => !bot).length === 1;

function ending(trip: Trip): Ending {
  const { mole, history, seats, errands, balance, players } = trip;
  // The bots vote all the same: they can't know if theirs will count.
  const oneVote = oneVoteDecides(trip) && players[mole]!.bot;
  const votes = seats.map(({ vote }, seat) => (oneVote && players[seat]!.bot ? null : vote));
  const counts = countPicks(votes);
  const top = Math.max(...counts);
  const leaders = counts.flatMap((count, i) => (count === top ? [i] : []));
  const named = top > 0 && leaders.length === 1 ? leaders[0]! : null;
  const spare = progress(trip) - balance.rome;
  return {
    mole,
    oneVote,
    votes,
    counts,
    named,
    spare,
    result: spare >= 0 ? (named === mole ? 'perfect' : 'rome') : named === mole ? 'named' : 'mole',
    replay: history.map(({ deeds, strike, suspects }, i): ReplayDay => ({
      day: i + 1,
      strike,
      players: deeds.map((deed, one) => ({
        move: deed.move,
        alibi: deed.alibi,
        lied: lied(deed),
        follows: deed.follows.map(({ who, saw }) => ({ who, saw, fooled: saw !== deeds[who]!.move })),
        suspect: suspects?.[one] ?? null,
      })),
    })),
    errands: errands.map((errand, one) => ({ errand, doneOn: seats[one]!.errandDone })),
  };
}

/** The replay's stamp on "I followed Pip on day 4. Pip slipped away." */
export function stampFor(replay: readonly ReplayDay[], claim: { seat: Seat; day: number; who: Seat; saw: 'stay' | 'slip' }): 'lie' | 'fooled' | null {
  const really = replay[claim.day - 1]!.players[claim.seat]!.follows.find(({ who }) => who === claim.who);
  if (really?.saw !== claim.saw) return 'lie';
  return really.fooled ? 'fooled' : null;
}
