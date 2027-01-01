// What each tab of Your notes says. Only for inside its green cover: it has what you did, what you saw and what it could mean.
import type { Move, Seat, View } from '@trust-no-sole/engine';

import { daysOf, list } from './hint.ts';
import { whatYouKnow, type Seen } from './what-you-know.ts';
import { ranked } from './words.ts';
import { claimed } from './talk.ts';

export const TABS = ['What everyone said', 'Your days', 'Suspects'] as const;
export const NO_DAYS = 'Your days will show here after each Headline.';
/** Under Your days on day 1 only, for someone who stayed. */
export const SPY_ONE_DAY = "You didn't spy on anyone. Slip away one day to spy on someone.";
export const CANT_BE = "Can't be the mole";
export const WHAT_THEY_SAID = 'What they said';
export const SABOTAGE = 'Sabotage';
export const EVERYONE = 'Everyone, counting you';
export const YOU_SAW = 'What you saw';
export const GROUP_SUSPECTS = 'Who the group suspects';
/** On Suspects, before the first morning. */
export const NO_NIGHTS = 'Who the group suspects will show here each morning.';
export const THE_MOST = 'The most that night';
/** In large text, under its own night. */
export const NOBODY_PICKED = 'Nobody picked a suspect.';
/** Always a link to the explanation. */
export const A_TRICK = 'a trick';

export const DID: Record<Move, string> = { stay: 'Stayed', slip: 'Slipped away' };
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

/** The second tab: your own days, from day 1. "Spied on you" is true even after a trick. Never add what they saw: a False Trail can change it, and you aren't told. */
export function yourDays(view: View) {
  const all = days(view);
  const { seat, you } = view;
  const hidden = all.find(({ covered }) => covered === null);
  return {
    days: all.map(({ day, struck: sabotage, alibis, slippedAway, lied, covered: of }) => {
      const { move: did, followed: spied, km } = you.days.find((one) => one.day === day)!;
      const said = alibis[seat]!;
      const lie = did !== said;
      return {
        day,
        sabotage,
        did,
        said,
        lie,
        spied,
        /** What you added, of what the whole group did before any loss. Null until the vote is over. */
        km,
        of,
        added: of === null ? `You added ${km} kilometres. ${afterTheVote(day, 'kilometres')}` : `You added ${km} of the group's ${of} kilometres.`,
        slippedAway,
        lied,
        spoken: `Day ${day}. You ${low(did)} and said you ${low(said)}${lie ? ', a lie' : ''}. ${spied ? 'Someone' : 'Nobody'} spied on you.`,
        counted: { slippedAway: `Day ${day}: ${slippedAway || 'nobody'} slipped away.`, lied: `Day ${day}: ${lied || 'nobody'} lied.` },
      };
    }),
    saw: whatYouKnow(view).saw.map((one) => lineOf(one)),
    waits: hidden ? afterTheVote(hidden.day) : null,
    tip: all.length === 1 && !all[0]!.saw.length ? SPY_ONE_DAY : null,
  };
}

/** The third tab: the same totals as each morning's page. Never your own pick, or who picked whom. A night shows from the next morning, and the last night is the vote. */
export function suspectsSoFar({ days: all, players, seat: you }: Pick<View, 'days' | 'players' | 'seat'>) {
  const name = (seat: Seat) => (seat === you ? 'You' : players[seat]!.name);
  const nights = all.flatMap(({ day: night, suspected: counts }) => {
    if (!counts) return [];
    const some = ranked(counts).sort((a, b) => counts[b]! - counts[a]! || Number(b === you) - Number(a === you) || a - b);
    const lines = some.map((seat) => ({ name: name(seat), count: counts[seat]! }));
    return [{ night, counts, most: Math.max(...counts), lines: lines.length && lines.length < counts.length ? [...lines, { name: 'Everyone else', count: 0 }] : lines }];
  });
  const empty = nights.filter(({ most }) => !most).map(({ night }) => night);
  return {
    nights,
    rows: [you, ...players.map((_, seat) => seat).filter((seat) => seat !== you)].map((seat) => ({
      seat,
      name: name(seat),
      spoken: [name(seat), ...nights.map(({ night, counts, most }) => `Night ${night}, ${counts[seat]}${most && counts[seat] === most ? `, ${THE_MOST.toLowerCase()}` : ''}`)].join('. ') + '.',
    })),
    /** What the dark number means, once there is one. */
    key: empty.length < nights.length,
    nobody: empty.length ? `Nobody picked a suspect on night${empty.length > 1 ? 's' : ''} ${list(empty)}.` : null,
  };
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
