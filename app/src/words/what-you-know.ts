// What your own days and what you saw add to everybody's numbers, in the approved words. Only for inside the green cover of Your notes.
// Never import it from hint.ts or a page: the hint there goes by what everybody was told, and looks the same for every role.
import { certain, type Certain, type Move, type Reason, type Seat, type Sighting, type View } from '@trust-no-sole/engine';

import { daysOf, hintFor, list, NUMBERS, provenBy } from './hint.ts';

export const OTHERS_MAY_NOT = 'The others may not know this.';

/** The box at the top. "a trick" goes between each two parts of `text`. `yours`: the others may not know it. */
export type Box = { bold: string; text: string[]; yours: boolean };
/** Sightings of one day that say the same thing. `text` goes before "a trick" when there is one, and `end` after it. */
export type Seen = { day: number; same: boolean; text: string; trick: boolean; end?: string };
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
/** Where "a trick" goes, until the sentence is split there. */
const TRICK = '\n';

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
  /** The first game has none, and its words never mention them. */
  const tricks = view.balance.bag.falseTrail + view.balance.bag.coverStory > 0;
  const evenThen = tricks ? ', even with a trick' : '';
  const named = (who: readonly Seat[], word?: string) => list(who.map((seat) => players[seat]!.name), word);
  const hint = hintFor(view);
  const seen = found.sightings;
  const together = (what: (one: (typeof seen)[number]) => string) => {
    const groups = new Map<string, typeof seen>();
    for (const one of seen) {
      const key = [one.day, one.saw, one.said, what(one)].join();
      groups.set(key, [...(groups.get(key) ?? []), one]);
    }
    return [...groups.values()].map((group) => ({ ...group[0]!, who: named(group.map(({ who }) => who)), /** The first of them. */ group: group[0]!.who, two: group.length > 1 }));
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
        return `What you saw on day ${day} and the numbers don't fit ${named(who, 'or')}${evenThen}.`;
      case 'twice':
        return `You saw ${named(who)} stay on ${daysOf(reason.days)}, both with a sabotage. The mole can fake that only once a game.`;
      case 'all':
        return `All you saw and the numbers don't fit ${named(who, 'or')}${evenThen}.`;
    }
  };

  const name = (seat: Seat) => players[seat]!.name;
  const sabotage = new Set(view.days.filter((one) => one.sabotage !== 'none').map(({ day }) => day));
  /** Who could still be the mole and was caught: you saw them slip away on a day with a sabotage, and they said they stayed. One day they seem to have stayed never clears them. */
  const caught = new Map<Seat, Sighting[]>();
  if (!you.mole && could.length > 1) for (const one of seen) if (sabotage.has(one.day) && one.saw === 'slip' && one.said === 'stay' && could.includes(one.who)) caught.set(one.who, [...(caught.get(one.who) ?? []), one]);
  const most = Math.max(0, ...[...caught.values()].map((all) => all.length));
  /** Caught most often, and at least twice. */
  const top = most > 1 ? [...caught].filter(([, all]) => all.length === most) : [];
  const onlyOne = (all: readonly Sighting[]) => (all.some(({ trick }) => trick) ? ` Only one of those can be ${TRICK}.` : '');
  const alsoStayed = (who: Seat) => seen.flatMap((one) => (one.who === who && one.saw === 'stay' && sabotage.has(one.day) ? [` On day ${one.day} you saw them stay, or ${TRICK}.`] : [])).join('');

  /** The newest sighting of somebody who is the mole or was framed, when nobody can be ruled out. What you saw twice goes before it, unless that was of somebody else. */
  const either = ruledOut.length ? undefined : seen.filter(({ means }) => means === 'either').at(-1);
  const framed = either && !top.some(([who]) => who === either.who) ? either : undefined;
  const plain = (bold: string, text: string, yours = false): Box => ({ bold, text: text.split(TRICK), yours });
  /** Only after others are ruled out for certain. Without that it's right hardly more often than a guess. */
  const pointing = () => {
    if (!top.length) return '';
    const [[who, all]] = top as [(typeof top)[number]];
    if (top.length > 1) return ` ${named(top.map(([seat]) => seat))} look the most suspicious. You saw ${top.length > 2 ? 'them all' : 'both'} slip away on ${NUMBERS[most]} days with a sabotage, but they said they stayed.`;
    return ` ${name(who)} looks the most suspicious. You saw them slip away on ${daysOf(all.map(({ day }) => day))}, but they said they stayed.`;
  };
  /** What you saw of those who were caught, when nobody is ruled out. */
  const facts = () => {
    if (top.length > 1) return `You saw ${top.length > 2 ? '' : 'both '}${named(top.map(([who]) => who))} slip away on ${NUMBERS[most]} days with a sabotage, but they said they stayed.${onlyOne(top.flatMap(([, all]) => all))}`;
    if (top.length) {
      const [[who, all]] = top as [(typeof top)[number]];
      return `You saw ${name(who)} slip away on ${daysOf(all.map(({ day }) => day))}, ${all.length > 2 ? 'all' : 'both'} with a sabotage, but they said they stayed.${alsoStayed(who) || onlyOne(all)}`;
    }
    const once = [...caught.values()].flat();
    if (once.length === 1) {
      const [{ who, day, trick }] = once as [Sighting];
      return `On day ${day} you saw ${name(who)} slip away${trick ? `, or ${TRICK}. They` : ', but they'} said they stayed.${alsoStayed(who)}`;
    }
    const days = [...new Set(once.map(({ day }) => day))].sort((a, b) => a - b);
    return `You saw ${list(days.map((day, i) => `${named(once.filter((one) => one.day === day).map(({ who }) => who))}${i ? '' : ' slip away'} on day ${day}`))}, but they said they stayed.${onlyOne(once)}`;
  };
  const box = (): Box => {
    // Before the first sabotage, and for the mole, it's what everybody can work out.
    if (you.mole || hint.kind === 'none') return plain(hint.bold, hint.text);
    if (could.length === 1) return plain('Only one player could be the mole.', `Nobody else fits the numbers${bySight ? ' and what you saw' : ''}. You can work out who.`, hint.kind !== 'one');
    if (ruledOut.length) {
      const [{ who, reason }] = ruledOut as [Certain['ruledOut'][number]];
      const bold = could.length === 2 ? 'Only two players could be the mole.' : `It isn't ${named(outs, 'or')}.`;
      return plain(bold, because(who, reason, could.length > 2 && ruledOut.length === 1) + pointing(), top.length > 0 || ruledOut.some((one) => one.reason.kind !== 'numbers'));
    }
    if (framed) return plain(hint.bold, `The mole slipped away on day ${framed.day}. ${name(framed.who)} is the mole, or was framed by ${TRICK}.`, true);
    const stayed = could.filter((seat) => !caught.has(seat) && seen.some(({ who, means }) => who === seat && means === 'stay'));
    const but = stayed.length && !top.length ? `But it isn't ${named(stayed, 'or')}, unless you saw ${TRICK}.` : '';
    if (caught.size) return plain(hint.bold, `${but && `${but} `}${facts()}`, true);
    if (but) return plain(hint.bold, but, true);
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
    saw: together(({ means, who }) => (means === 'either' || (means === 'stay' && caught.has(who)) ? `${who}` : means)).map(({ day, saw, said, means, who, two, group }) => {
      const other = said !== saw ? `, but said ${DID[said]}` : '';
      // They were caught on another day, so this doesn't speak for them.
      if (means === 'stay' && caught.has(group)) return { day, same: saw === said, trick: true, text: `${who} stayed, unless it was `, end: other };
      // Without tricks, whoever you saw stay on a day with a sabotage really did.
      const sure = means === 'bare' && !tricks && saw === 'stay' ? 'cant' : means;
      const [more, trick] = {
        plain: ['', false] as const,
        // Saying more would name the last player.
        bare: ['', false] as const,
        cant: [two ? '. Neither can be the mole' : ". Can't be the mole", false] as const,
        stay: [two ? '. Neither is the mole, unless one was ' : '. Not the mole, unless it was ', true] as const,
        sure: ['. Could be the mole', false] as const,
        slip: ['. Could be the mole, unless it was ', true] as const,
        either: ['. Is the mole, or was framed by ', true] as const,
      }[sure];
      return { day, same: saw === said, trick, text: `${who} ${means === 'sure' && tricks ? 'really ' : ''}${DID[saw]}${other}${more}` };
    }),
    couldBeTrick: (day, who) => seen.some((one) => one.day === day && one.who === who && one.trick),
  };
}
