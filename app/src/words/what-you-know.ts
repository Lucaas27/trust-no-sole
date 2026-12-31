// What your own days and what you saw add to everybody's numbers, in the approved words. Only for inside the green cover of Your notes.
// Never import it from hint.ts or a page: the hint there goes by what everybody was told, and looks the same for every role.
import { certain, type Certain, type Move, type Reason, type Seat, type View } from '@trust-no-sole/engine';

import { daysOf, hintFor, list, provenBy } from './hint.ts';

export const OTHERS_MAY_NOT = 'The others may not know this.';

/** The box at the top. With `trick`, "a trick" comes after `text`, and then `end`. `yours`: the others may not know it. */
export type Box = { bold: string; text: string; trick: boolean; end: string; yours: boolean };
/** Sightings of one day that say the same thing. `text` goes before "a trick" when there is one. */
export type Seen = { day: number; same: boolean; text: string; trick: boolean };
export type Known = {
  box: Box;
  /** Who can't be the mole. Empty when naming them would name the last player. */
  out: Seat[];
  /** The reasons that aren't in the box. */
  older: string[];
  /** Under the table: only what a trick could still explain. */
  under: Seen[];
  /** Everything you saw, on Your days. */
  saw: Seen[];
  /** If a trick could still explain what you saw of this player that day. */
  couldBeTrick: (day: number, who: Seat) => boolean;
};

const DID: Record<Move, string> = { stay: 'stayed', slip: 'slipped away' };

let last: { key: string; found: Certain } | null = null;
/** Worked out once after each Headline, not each time something is drawn. */
function once(view: View): Certain {
  const key = JSON.stringify([view.seat, view.players.length, view.you.mole, view.days.map(({ day, sabotage, slippedAway, lied, alibis }) => [day, sabotage, slippedAway, lied, alibis]), view.you.days.map(({ move, saw }) => [move, saw])]);
  if (last?.key !== key) last = { key, found: certain(view) };
  return last.found;
}

export function whatYouKnow(view: View): Known {
  const { players, you } = view;
  const found = once(view);
  const { could, ruledOut, bySight } = found;
  const named = (who: readonly Seat[], word?: string) => list(who.map((seat) => players[seat]!.name), word);
  const hint = hintFor(view);
  const seen = found.sightings;
  const together = (what: (one: (typeof seen)[number]) => string) => {
    const groups = new Map<string, typeof seen>();
    for (const one of seen) {
      const key = [one.day, one.saw, one.said, what(one)].join();
      groups.set(key, [...(groups.get(key) ?? []), one]);
    }
    return [...groups.values()].map((group) => ({ ...group[0]!, who: named(group.map(({ who }) => who)), two: group.length > 1 }));
  };

  /** `alone`: the bold words before it have just named the same players. */
  const because = (who: readonly Seat[], reason: Reason, alone = false) => {
    const { day } = reason;
    switch (reason.kind) {
      case 'numbers':
        return provenBy({ ...reason, slipped: reason.slippedAway }, alone && who.length > 1 ? 'they' : named(who));
      case 'yourLie':
        return `The one who lied on day ${day} was you, so ${named(who)} really stayed, while the mole slipped away.`;
      case 'yourDay':
        return `You know what you did on day ${day}. With the numbers, that rules out ${named(who)}.`;
      case 'oneOfTwo':
        return `Two slipped away on day ${day}, and one was you. You saw ${named(reason.slips)} slip away, so the mole is one of them.`;
      case 'bothFake':
        return `Two slipped away on day ${day}, and one was you. You saw ${named([reason.slip])} slip away and ${named(who)} stay. One trick can't fake both.`;
      case 'sawDay':
        return `What you saw on day ${day} and the numbers don't fit ${named(who, 'or')}, even with a trick.`;
      case 'twice':
        return `You saw ${named(who)} stay on ${daysOf(reason.days)}, both with a sabotage. The mole can fake that only once a game.`;
      case 'all':
        return `All you saw and the numbers don't fit ${named(who, 'or')}, even with a trick.`;
    }
  };

  /** The newest sighting of somebody who is the mole or was framed, when nobody can be ruled out. */
  const framed = ruledOut.length ? undefined : seen.filter(({ means }) => means === 'either').at(-1);
  const plain = (bold: string, text: string, yours = false): Box => ({ bold, text, trick: false, end: '', yours });
  const box = (): Box => {
    // Before the first sabotage, and for the mole, it's what everybody can work out.
    if (you.mole || hint.kind === 'none') return plain(hint.bold, hint.text);
    if (could.length === 1) return plain('Only one player could be the mole.', `Nobody else fits the numbers${bySight ? ' and what you saw' : ''}. You can work out who.`, hint.kind !== 'one');
    if (ruledOut.length) {
      const [{ who, reason }] = ruledOut as [Certain['ruledOut'][number]];
      const bold = could.length === 2 ? 'Only two players could be the mole.' : `It isn't ${named(outs, 'or')}.`;
      return plain(bold, because(who, reason, could.length > 2 && ruledOut.length === 1), ruledOut.some((one) => one.reason.kind !== 'numbers'));
    }
    const trick = { trick: true, end: '.', yours: true };
    if (framed) return { bold: hint.bold, text: `The mole slipped away on day ${framed.day}. ${named([framed.who])} is the mole, or was framed by `, ...trick };
    const stayed = could.filter((seat) => seen.some(({ who, means }) => who === seat && means === 'stay'));
    if (stayed.length) return { bold: hint.bold, text: `But it isn't ${named(stayed, 'or')}, unless you saw `, ...trick };
    return plain(hint.bold, seen.some(({ means }) => means !== 'plain') ? hint.text.replace('but the numbers', 'but what you saw and the numbers') : hint.text);
  };
  const outs = players.map((_, seat) => seat).filter((seat) => (you.mole ? hint.out.includes(seat) : could.length > 1 && ruledOut.some(({ who }) => who.includes(seat))));

  return {
    box: box(),
    out: outs,
    older: you.mole || could.length === 1 ? [] : ruledOut.slice(1).map(({ who, reason }) => because(who, reason)),
    under: together(({ means, trick, who }) => (means === 'either' && !framed ? `${who}` : `${trick}`)).flatMap(({ day, saw, said, means, trick, who }) =>
      trick ? [{ day, same: saw === said, trick, text: means === 'either' && !framed ? `Day ${day}: ${who} is the mole, or was framed by ` : `Day ${day}: you saw ${who} ${saw === 'slip' ? 'slip away' : 'stay'}, or ` }] : [],
    ),
    saw: together(({ means, who }) => (means === 'either' ? `${who}` : means)).map(({ day, saw, said, means, who, two }) => {
      const [more, trick] = {
        plain: ['', false] as const,
        // Saying more would name the last player.
        bare: ['', false] as const,
        cant: [two ? '. Neither can be the mole' : ". Can't be the mole", false] as const,
        stay: [two ? '. Neither is the mole, unless one was ' : '. Not the mole, unless it was ', true] as const,
        sure: ['. Could be the mole', false] as const,
        slip: ['. Could be the mole, unless it was ', true] as const,
        either: ['. Is the mole, or was framed by ', true] as const,
      }[means];
      return { day, same: saw === said, trick, text: `${who} ${means === 'sure' ? 'really ' : ''}${DID[saw]}${said !== saw ? `, but said ${DID[said]}` : ''}${more}` };
    }),
    couldBeTrick: (day, who) => seen.some((one) => one.day === day && one.who === who && one.trick),
  };
}
