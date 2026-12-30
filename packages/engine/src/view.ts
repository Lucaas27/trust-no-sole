import { GOAL } from './balance.ts';
import { byNight, countPicks, hasFree, wasFollowed } from './headline.ts';
import type { Deed, Ending, PrivateDay, PublicDay, ReplayDay, Row, Seat, Trip, View } from './types.ts';

const lied = ({ move, alibi }: Deed) => move !== alibi;
const progress = ({ history }: Trip) => history.reduce((km, day) => km + day.covered - day.lost, 0);

/** Everything one player may know, and nothing else. It lists what is allowed, and never takes the truth and removes from it. */
export function viewFor(trip: Trip, seat: Seat): View {
  const { players, balance, light, day, phase, history, mole } = trip;
  const mine = trip.seats[seat]!;
  const days = publicDays(trip);
  return {
    seat,
    players,
    balance,
    light,
    day,
    phase,
    left: days.reduce((km, { left }) => left ?? km, balance.rome),
    days,
    you: {
      mole: seat === mole,
      bag: seat === mole ? trip.bag : null,
      energy: mine.energy,
      tenths: mine.tenths,
      turn: mine.turn,
      done: mine.done,
      suspect: mine.suspect,
      vote: mine.vote,
      errand: history.length ? { errand: trip.errands[seat]!, doneOn: mine.errandDone, ended: mine.errandDone === null && history.length >= balance.errandsBy } : null,
      free: (phase === 'day' || phase === 'night') && hasFree(trip, seat),
      days: history.map((_, i) => privateDay(trip, seat, i)),
    },
    ending: phase === 'over' ? ending(trip, seat) : null,
  };
}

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

function privateDay({ history, mole, seats, errands }: Trip, seat: Seat, i: number): PrivateDay {
  const record = history[i]!;
  const { move, follows, row, tenths } = record.deeds[seat]!;
  const followed = wasFollowed(record, seat);
  return {
    day: i + 1,
    move,
    saw: follows,
    followed,
    covered: seat === mole && followed && record.strike?.row === 'coverStory',
    noSabotage: seat === mole && move === 'stay' && tenths >= GOAL && row !== 'nothing' ? row : null,
    errandDone: seats[seat]!.errandDone === i + 1 && !byNight(errands[seat]!),
    suspect: record.suspects?.[seat] ?? null,
  };
}

function ending(trip: Trip, seat: Seat): Ending {
  const { mole, history, seats, errands, balance } = trip;
  const votes = seats.map(({ vote }) => vote);
  const counts = countPicks(votes);
  const top = Math.max(...counts);
  const leaders = counts.flatMap((count, i) => (count === top ? [i] : []));
  const named = top > 0 && leaders.length === 1 ? leaders[0]! : null;
  const spare = progress(trip) - balance.rome;
  return {
    mole,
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
    guesses: seat === mole ? [] : history.map(({ deeds }): Row => deeds[seat]!.row),
  };
}

/** The replay's stamp on "I followed Pip on day 4. Pip slipped away." */
export function stampFor(replay: readonly ReplayDay[], claim: { seat: Seat; day: number; who: Seat; saw: 'stay' | 'slip' }): 'lie' | 'fooled' | null {
  const really = replay[claim.day - 1]!.players[claim.seat]!.follows.find(({ who }) => who === claim.who);
  if (really?.saw !== claim.saw) return 'lie';
  return really.fooled ? 'fooled' : null;
}
