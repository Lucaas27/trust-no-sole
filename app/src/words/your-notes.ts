// What each tab of Your notes says. Only for inside its green cover: it has what you did, what you saw and what it could mean.
import type { Move, Seat, View } from '@trust-no-sole/engine';

import { daysOf, hintFor } from './hint.ts';

export const TABS = ['What everyone said', 'Your days'] as const;
export const NO_DAYS = 'Your days will show here after each Headline.';
/** Under Your days on day 1 only, for someone who stayed. */
export const SPY_ONE_DAY = "You didn't spy on anyone. Slip away one day to spy on someone.";
export const CAN_BE = 'Could be the mole';
export const CANT_BE = "Can't be the mole";
export const TRICKS_CANT = "Tricks can't change the Headline.";
export const WHAT_THEY_SAID = 'What they said';
export const SABOTAGE = 'Sabotage';
export const EVERYONE = 'Everyone, counting you';
export const YOU_SAW = 'What you saw';
/** Always a link to the explanation. */
export const A_TRICK = 'a trick';

export const DID: Record<Move, string> = { stay: 'Stayed', slip: 'Slipped away' };
const low = (move: Move) => DID[move].toLowerCase();
const list = (names: readonly string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const MOVES = ['stay', 'slip'] as const;

/** A line of what you saw. With `trick`, "a trick" comes after `text`, and then `end`. */
export type Line = { day: number; text: string; trick: boolean; end: string; mark?: Mark };
/** Beside what you saw: the same as they said, or not. 'other' never means a lie, because the mole can fake what you see. */
export type Mark = 'same' | 'other';
/** What you saw that day: the players and what they seemed to do. */
type Sight = { who: Seat; saw: Move };
/** `clash` is a sighting that isn't what they told everyone. */
export type Square = { day: number; said: Move; clash: Move | null; mark: Mark | null; spoken: string };
export type Row = { seat: Seat; name: string; squares: Square[]; /** The same as words, for large text. */ said: string[]; saw: Line[] };

/** Under Your days, before the vote. The group's distance is still a secret then, and yours isn't. */
const afterTheVote = (day: number, km = 'km') => `The group's ${km} for day ${day} come after the vote.`;

/** After a sabotage, what you saw could be a trick. The mole knows what they did, so they are never told it could be. */
const days = ({ days: all, you }: View) =>
  all.map((one) => {
    const struck = one.sabotage !== 'none';
    return { ...one, struck, trick: struck && !you.mole, saw: (you.days.find(({ day }) => day === one.day)?.saw ?? []) as Sight[] };
  });

const markOf = (saw: Move, said: Move): Mark => (saw === said ? 'same' : 'other');

/** The first tab: who could be the mole, who can't, and what everyone said, from day 1. */
export function whatEveryoneSaid(view: View) {
  const all = days(view);
  const { players, seat: you } = view;
  const { kind, out, bold, text } = hintFor(view);
  const struck = all.filter((one) => one.struck).map(({ day }) => day);
  const row = (seat: Seat): Row => {
    const { name } = players[seat]!;
    const seen = all.flatMap(({ day, trick, saw }) => saw.filter(({ who }) => who === seat).map((one) => ({ day, trick, saw: one.saw })));
    return {
      seat,
      name,
      squares: all.map(({ day, alibis }) => {
        const said = alibis[seat]!;
        const mine = seen.find((one) => one.day === day);
        const mark = mine ? markOf(mine.saw, said) : null;
        return { day, said, clash: mark === 'other' ? mine!.saw : null, mark, spoken: `${name}, day ${day}, said they ${low(said)}.${mine ? ` You saw ${mark === 'same' ? 'the same' : `something else: ${low(mine.saw)}`}${mine.trick ? `, or ${A_TRICK}` : ''}.` : ''}` };
      }),
      said: (['slip', 'stay'] as const).flatMap((move) => {
        const on = all.filter(({ alibis }) => alibis[seat] === move).map(({ day }) => day);
        return on.length ? [`Said they ${low(move)}: ${daysOf(on)}`] : [];
      }),
      saw: seen.map(({ day, trick, saw }) => ({ day, text: `You saw: ${low(saw)}, day ${day}${trick ? ', or ' : ''}`, trick, end: '', mark: markOf(saw, all.find((one) => one.day === day)!.alibis[seat]!) })),
    };
  };
  const others = players.map((_, seat) => seat).filter((seat) => seat !== you);
  const named = kind === 'out';
  return {
    title: named ? CAN_BE : bold,
    text: named ? `The mole slipped away on ${daysOf(struck)}.` : text,
    struck,
    days: all.map(({ day, struck: sabotage }) => ({ day, sabotage })),
    rows: others.filter((seat) => !out.includes(seat)).map(row),
    /** Under the table. A clash has its own box, and a line too when a trick could explain it. */
    saw: all.flatMap(({ day, trick, saw, alibis }) =>
      MOVES.flatMap((move) =>
        (['same', 'other'] as const).flatMap((mark): Line[] => {
          if (mark === 'other' && !trick) return [];
          const names = saw.filter((one) => one.saw === move && markOf(move, alibis[one.who]!) === mark).map(({ who }) => players[who]!.name);
          return names.length ? [{ day, text: `Day ${day}: you saw ${list(names)} ${move === 'slip' ? 'slip away' : 'stay'}${trick ? ', or ' : ''}`, trick, end: '.', mark }] : [];
        }),
      ),
    ),
    ruledOut: named ? { title: CANT_BE, text: `${text.replace(/, while the mole slipped away\.$/, '.')} ${TRICKS_CANT}`, rows: out.map(row) } : null,
  };
}

/** The second tab: your own days, from day 1. "Spied on you" is true even after a trick. Never add what they saw: a False Trail can change it, and you aren't told. */
export function yourDays(view: View) {
  const all = days(view);
  const { players, seat, you } = view;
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
    saw: all.flatMap(({ day, trick, saw, alibis }) =>
      MOVES.flatMap((move): Line[] => {
        const those = saw.filter((one) => one.saw === move);
        if (!those.length) return [];
        const [one] = those as [Sight];
        const but = those.length === 1 && alibis[one.who] !== move ? `, but said ${low(alibis[one.who]!)}` : '';
        const means = trick ? `. ${move === 'slip' ? 'Could be the mole' : 'Probably not the mole'}, unless it was ` : '';
        return [{ day, text: `${list(those.map(({ who }) => players[who]!.name))} ${low(move)}${but}${means}`, trick, end: '' }];
      }),
    ),
    waits: hidden ? afterTheVote(hidden.day) : null,
    tip: all.length === 1 && !all[0]!.saw.length ? SPY_ONE_DAY : null,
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
