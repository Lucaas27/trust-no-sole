// The first game teaches one new thing a day. A part that hasn't been taught yet isn't on the page at all, not even in grey.
// Everything here follows from the game itself, so closing the app on any page changes nothing. An ordinary game shows everything and teaches nothing.
import type { View } from '@trust-no-sole/engine';

import { NUMBERS } from './hint.ts';
import { whatYouKnow } from './what-you-know.ts';
import { SPY_ONE_DAY } from './your-notes.ts';
import { thousands, verdictAbout } from './words.ts';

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

/** The line that teaches the day's new thing. Its own first sentence is in bold. */
export type Lesson = { bold: string; text: string };
/** The place of each line: the first three on a day's page, then the Headline and the Verdict. */
export type Lessons = Record<'pace' | 'spying' | 'saying' | 'news' | 'vote', Lesson | null>;

export function lessons(view: View): Lessons {
  const { firstGame, day, days, players, balance } = view;
  if (!firstGame) return { pace: null, spying: null, saying: null, news: null, vote: null };
  const today = days.find((one) => one.day === day);
  const [decides, win] = verdictAbout(view).split(/(?<=\.) /);
  // Always on its own day, whatever you choose.
  const on = (when: number, bold: string, text: string) => (day === when ? { bold, text } : null);
  return {
    pace: on(1, `The ${NUMBERS[players.length]} of you need ${thousands(balance.rome)} km to reach Rome.`, "Choose how many you'll add today."),
    spying: on(2, 'The mole has to slip away to cause trouble.', 'Spy on a player to find out if they slipped away.'),
    saying: on(3, 'Tonight everyone says if they stayed or slipped away.', 'Anyone can lie, even you.'),
    news: today ? on(4, `One of the ${today.slippedAway} who slipped away did it.`, "Anyone who stayed isn't the mole.") : null,
    vote: on(balance.days, decides!, win!),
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
