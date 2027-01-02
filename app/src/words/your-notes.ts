// What each tab of Your notes says. Only for inside its green cover: it has what you did, what you saw and what it could mean.
import type { Move, OwnDay, PrivateDay, Seat, View } from '@trust-no-sole/engine';

import { daysOf, list } from './hint.ts';
import { moleDay, moleSight } from './mole.ts';
import { whatYouKnow, type Seen } from './what-you-know.ts';
import { claimed } from './talk.ts';
import { leaders, tally } from './round-table.ts';

export const TABS = ['What everyone said', 'Your days', 'Suspects'] as const;
export const NO_DAYS = 'Your days will show here after each Headline.';
/** Under Your days on day 1 only, for someone who kept going. */
export const SPY_ONE_DAY = "You haven't spied on anyone. Stop one day to spy on someone.";
export const CANT_BE = "Can't be the mole";
export const WHAT_THEY_SAID = 'What they said';
export const SABOTAGE = 'Sabotage';
export const EVERYONE = 'Everyone, counting you';
export const YOU_SAW = 'What you saw';
export const SUSPECTS_TITLE = 'Who suspects whom';
export const TOP_SUSPECT = 'Top suspect';
export const nightHead = (night: number) => `Night ${night}`;
/** On Suspects, before the first morning. */
export const NO_NIGHTS = 'Who the group suspects will show here each morning.';
/** In large text, under its own night. */
export const NOBODY_PICKED = 'Nobody picked a suspect.';
/** Always a link to the explanation. */
export const A_TRICK = 'a trick';

export const DID: Record<Move, string> = { stay: 'Kept going', slip: 'Stopped' };
const low = (move: Move) => DID[move].toLowerCase();

/** A line of what you saw. With `trick`, "a trick" comes after `text`, and then `end`. */
export type Line = { day: number; text: string; trick: boolean; end: string; mark?: Mark };
/** Beside what you saw: the same as they said, or not. 'other' never means a lie, because the mole can fake what you see. */
export type Mark = 'same' | 'other';
/** What you saw that day: the players and what they seemed to do. */
type Sight = { who: Seat; saw: Move };
/** `clash` is a sighting that isn't what they told everyone. */
/** `claims` is what they said at Table Talk that they saw that day, true or not. */
export type Square = { day: number; said: Move; clash: Move | null; mark: Mark | null; claims: string[]; spoken: string };
export type Row = { seat: Seat; name: string; squares: Square[]; /** The same as words, for large text. */ said: string[]; saw: Line[] };

/** Under Your days, before the vote. The group's distance is still a secret then, and yours isn't. */
const afterTheVote = (day: number, km = 'km') => `The group's ${km} for day ${day} come after the vote.`;

const days = ({ days: all, you }: View) => all.map((one) => ({ ...one, struck: one.sabotage !== 'none', saw: (you.days.find(({ day }) => day === one.day)?.saw ?? []) as Sight[] }));

const markOf = (saw: Move, said: Move): Mark => (saw === said ? 'same' : 'other');

const lineOf = ({ day, text, trick, end: after = '' }: Seen, end = after): Line => ({ day, text, trick, end });

/** The first tab: what's certain, and what everyone said, from day 1. */
export function whatEveryoneSaid(view: View) {
  const all = days(view);
  const { players, seat: you } = view;
  const { box, out, older, under, couldBeTrick } = whatYouKnow(view);
  const struck = all.filter((one) => one.struck).map(({ day }) => day);
  const row = (seat: Seat): Row => {
    const { name } = players[seat]!;
    const seen = all.flatMap(({ day, saw }) => saw.filter(({ who }) => who === seat).map((one) => ({ day, trick: couldBeTrick(day, seat), saw: one.saw })));
    const claimsOf = (day: number) =>
      [...new Set((view.said ?? []).flatMap(({ seat: by, line }) => (by === seat && line.type === 'claim' && line.day === day ? [`Said they ${claimed(line.who === you ? 'you' : players[line.who]!.name, line.saw)}`] : [])))];
    return {
      seat,
      name,
      squares: all.map(({ day, alibis }) => {
        const said = alibis[seat]!;
        const mine = seen.find((one) => one.day === day);
        const mark = mine ? markOf(mine.saw, said) : null;
        const claims = claimsOf(day);
        return { day, said, clash: mark === 'other' ? mine!.saw : null, mark, claims, spoken: `${name}, day ${day}, said they ${low(said)}.${mine ? ` You saw ${mark === 'same' ? 'the same' : `something else: ${low(mine.saw)}`}${mine.trick ? `, or ${A_TRICK}` : ''}.` : ''}${claims.map((one) => ` ${one}.`).join('')}` };
      }),
      said: (['slip', 'stay'] as const).flatMap((move) => {
        const on = all.filter(({ alibis }) => alibis[seat] === move).map(({ day }) => day);
        return on.length ? [`Said they ${low(move)}: ${daysOf(on)}`] : [];
      }).concat(all.flatMap(({ day }) => claimsOf(day).map((one) => `${one}, day ${day}`))),
      saw: seen.map(({ day, trick, saw }) => ({ day, text: `You saw: ${low(saw)}, day ${day}${trick ? ', or ' : ''}`, trick, end: '', mark: markOf(saw, all.find((one) => one.day === day)!.alibis[seat]!) })),
    };
  };
  const others = players.map((_, seat) => seat).filter((seat) => seat !== you);
  return {
    box,
    struck,
    days: all.map(({ day, struck: sabotage }) => ({ day, sabotage })),
    rows: others.filter((seat) => !out.includes(seat)).map(row),
    /** Under the table. The marks and the boxes already show the rest. */
    saw: under.map((one): Line => ({ ...lineOf(one, '.'), mark: one.same ? 'same' : 'other' })),
    ruledOut: out.length ? { title: CANT_BE, text: older.join(' '), rows: out.map(row) } : null,
  };
}

/** The engine's view has what only the mole is told about each day. The shared type doesn't list it. */
type WithOwn = Omit<View, 'you'> & { you: Omit<View['you'], 'days'> & { days: (PrivateDay & { own?: OwnDay })[] } };
const NO_OWN: OwnDay = { row: 'nothing', sabotaged: false, trail: null };

/** The second tab: your own days, from day 1. "Spied on you" is true even after a trick. Never add what they saw: a False Trail can change it, and you aren't told. */
export function yourDays(view: WithOwn) {
  const all = days(view);
  const { seat, you, players } = view;
  /** What you saw, for the mole: you know who blew up the bridge, so it's about who could take the blame. */
  const blame = () =>
    you.days.flatMap(({ day, saw, own = NO_OWN }) =>
      saw.map(({ who, saw: one }): Line => ({
        day,
        text: moleSight({ name: players[who]!.name, saw: one, said: all.find((other) => other.day === day)!.alibis[who]!, sabotaged: own.sabotaged, framed: own.trail === who }),
        trick: false,
        end: '',
      })),
    );
  const hidden = all.find(({ covered }) => covered === null);
  return {
    days: all.map(({ day, struck: sabotage, alibis, slippedAway, lied, covered: of }) => {
      const { move: did, followed: spied, km, noSabotage, own = NO_OWN } = you.days.find((one) => one.day === day)!;
      const mine = you.mole ? moleDay({ ...own, trail: own.trail === null ? null : players[own.trail]!.name, followed: spied, noSabotage }) : null;
      const said = alibis[seat]!;
      const lie = did !== said;
      return {
        day,
        sabotage,
        did,
        said,
        lie,
        spied,
        /** Only for the mole: what your sabotage did. */
        ...(you.mole && { mine }),
        /** What you added, of what the whole group did before any loss. Null until the vote is over. */
        km,
        of,
        added: of === null ? `You added ${km} kilometres. ${afterTheVote(day, 'kilometres')}` : `You added ${km} of the group's ${of} kilometres.`,
        slippedAway,
        lied,
        spoken: `Day ${day}. You ${low(did)} and said you ${low(said)}${lie ? ', a lie' : ''}. ${spied ? 'Someone' : 'Nobody'} spied on you.${mine ? ` ${mine.title}.` : ''}`,
        counted: { slippedAway: `Day ${day}: ${slippedAway || 'nobody'} stopped.`, lied: `Day ${day}: ${lied || 'nobody'} lied.` },
      };
    }),
    saw: you.mole ? blame() : whatYouKnow(view).saw.map((one) => lineOf(one)),
    waits: hidden ? afterTheVote(hidden.day) : null,
    tip: !you.mole && all.length === 1 && !all[0]!.saw.length ? SPY_ONE_DAY : null,
  };
}

/** "Magda suspected Rufus on night 1, and you on nights 2 and 3." */
function suspectedOn(name: string, picks: readonly (Seat | null)[], nights: readonly number[], called: (seat: Seat) => string) {
  const targets = [...new Set(picks.filter((whom) => whom !== null))];
  if (!targets.length) return `${name === 'You' ? "You haven't" : `${name} hasn't`} picked anyone.`;
  const parts = targets.map((target) => `${called(target)} on ${daysOf(nights.filter((_, i) => picks[i] === target)).replace('day', 'night')}`);
  const last = parts.pop()!;
  return `${name} suspected ${parts.length ? `${parts.join(', ')}, and ` : ''}${last}.`;
}

/**
 * The third tab: a row for each player with whom they picked on every night so far, and each night's top suspect.
 * A night shows from the next morning, and the last night is the vote.
 */
export function suspectsSoFar({ days, players, seat: you, nights: picks }: Pick<View, 'days' | 'players' | 'seat' | 'nights'>) {
  const nights = days.filter(({ suspected }) => suspected).map(({ day }) => day);
  const youFirst = (a: Seat, b: Seat) => Number(b === you) - Number(a === you) || a - b;
  const called = (seat: Seat) => (seat === you ? 'you' : players[seat]!.name);
  const rows = players
    .map((_, seat) => seat)
    .sort(youFirst)
    .map((seat) => {
      const own = nights.map((_, i) => picks[i]![seat]?.whom ?? null);
      const name = seat === you ? 'You' : players[seat]!.name;
      return { seat, name, picks: own, said: suspectedOn(name, own, nights, called) };
    });
  const tops = nights.map((night, i) => {
    // The same count and the same rule as the round table, so the two always agree.
    const counts = tally(picks[i]!, players.length);
    const seats = leaders(counts).sort(youFirst);
    const most = seats.length ? counts[seats[0]!]! : 0;
    const who = seats.length ? `Top suspect${seats.length > 1 ? 's' : ''}: ${list(seats.map(called))}, ${most} picks${seats.length > 1 ? ' each' : ''}.` : 'Nobody agreed.';
    return { night, seats, picks: most, said: `${nightHead(night)}. ${who}` };
  });
  return { nights, rows, tops };
}

/** Puts each "You saw" box under its own day. If two would touch, the second goes on the next line. `at` is the arrow's place. */
export function placeBoxes(boxes: readonly { column: number; width: number }[], columns: number, room: number) {
  const lines: [from: number, to: number][][] = [];
  return boxes.map(({ column, width }) => {
    const at = ((column + 0.5) * room) / columns;
    const x = Math.max(0, Math.min(room - width, at - width / 2));
    let line = 0;
    while (lines[line]?.some(([from, to]) => x < to + 8 && x + width > from - 8)) line++;
    (lines[line] ??= []).push([x, x + width]);
    return { x, line, at };
  });
}
