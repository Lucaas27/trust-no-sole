// The first game teaches one new thing a day. A part that hasn't been taught yet isn't on the page at all, not even in grey.
// Everything here follows from the game itself, so closing the app on any page changes nothing. An ordinary game shows everything and teaches nothing.
import { EASY, kmAdded, type View } from '@trust-no-sole/engine';

import { whatYouKnow } from './what-you-know.ts';
import { SPY_ONE_DAY } from './your-notes.ts';
import { verdictAbout } from './words.ts';

/** What a page may show. */
export type Parts = {
  /** Spying on the pace cards, what you'll do, and how many slipped away. */
  spying: boolean;
  /** What you'll tell everyone, how many lied, and who said what. */
  saying: boolean;
  /** Whether there was a sabotage. */
  sabotage: boolean;
  /** The last day's hint that the mole must slip away. */
  vote: boolean;
  /** Your role's button. Errands, tricks and suspects don't exist in a first game's rules, so their pages never come. */
  rest: boolean;
  /** Your notes: from the first Headline that has something to keep. */
  notes: boolean;
};
export function shows({ firstGame, day, days }: View): Parts {
  const from = (first: number) => !firstGame || day >= first;
  return { spying: from(2), saying: from(3), sabotage: from(4), vote: from(5), rest: !firstGame, notes: !firstGame || days.length > 1 };
}

/** The line that teaches the day's new thing. */
export type Lesson = { bold: string; text: string };
const lesson = (what: string, text: string): Lesson => ({ bold: `New: ${what}.`, text });
/** The place of each line: the first three on a day's page, then the Headline and the Verdict. */
export type Lessons = Record<'pace' | 'spying' | 'saying' | 'news' | 'vote', Lesson | null>;

/** A Slow day has nothing to choose but the pace. Its distance is the only one that small. */
const wasSlow = ({ you, balance, players }: View, day: number) => you.days.find((one) => one.day === day)!.km === kmAdded(balance, players.length, EASY, 'stay');

export function lessons(view: View): Lessons {
  const { firstGame, day, days } = view;
  if (!firstGame) return { pace: null, spying: null, saying: null, news: null, vote: null };
  const today = days.find((one) => one.day === day);
  /** Every day before today was Slow. */
  const unseen = days.every((one) => one.day < 2 || one.day === day || wasSlow(view, one.day));
  const news = () => {
    if (!today) return null;
    if (day === 4) return lesson('sabotage', `One of the ${today.slippedAway} who slipped away did it. Anyone who stayed isn't the mole.`);
    return day === 3 && wasSlow(view, day) ? lesson('what people say', 'Anyone can lie. The Headline counts the lies, but not who told them.') : null;
  };
  return {
    pace: day === 1 ? lesson('your pace', "You have 7 soles for all five days, so you can't go Fast every day.") : null,
    spying: day > 1 && unseen ? lesson('spying', 'The mole has to slip away to cause trouble. Spy on a player to find out if they slipped away.') : null,
    saying: day === 3 ? lesson('what you say', 'Tonight everyone says if they stayed or slipped away. Anyone can lie, even you.') : null,
    news: news(),
    vote: day === view.balance.days ? lesson('your vote', verdictAbout(view)) : null,
  };
}

/** Your notes in a first game: no tabs and no table. Only what you saw and, once there's been a sabotage, what that proves. */
export function notesOf(view: View) {
  const { box, saw } = whatYouKnow(view);
  const days = [...new Set(saw.map(({ day }) => day))];
  const [never] = SPY_ONE_DAY.split(/(?<=\.) /);
  return {
    box: shows(view).sabotage && view.days.some(({ sabotage }) => sabotage !== 'none') ? { bold: box.bold, text: box.text.join('') } : null,
    saw: days.map((day) => ({ day, lines: saw.filter((one) => one.day === day).map(({ text }) => text) })),
    /** In place of what you saw. After the last day there's no day left to spy on. */
    none: days.length ? null : view.phase === 'vote' ? never! : SPY_ONE_DAY,
  };
}
