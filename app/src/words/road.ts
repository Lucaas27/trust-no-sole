// What the road to Rome says on each page. It takes only what everyone was told, so no role can change it.
import type { View } from '@trust-no-sole/engine';

import { CLOSER, dayTitle, FOG_AHEAD, inRome, LEFT_TO_ROME, nextTown, PERFECT_NEXT, plural, thousands, toRome } from './words.ts';

/** All it may ever be given. Nothing in it is private, and the last day's distances are null until the vote is over. */
type Told = Pick<View, 'day' | 'phase' | 'left' | 'days' | 'balance'> & { ending: { spare: number } | null };
export type Road = {
  /** Where the bar ends. */
  left: number;
  /** What the mole took today, of how much. Only on that day's own Headline. */
  lost: number;
  of: number;
  /** Today is hidden until the vote is over. The bar stays at this morning's place. */
  fog: boolean;
  words: string;
  right: string;
  spoken: string;
};

const kilometres = (words: string) => words.replace(/\bkm\b/g, 'kilometres');
const sentences = (...all: string[]) => all.filter(Boolean).map((one) => `${kilometres(one)}.`).join(' ');
export const AFTER_THE_VOTE = 'Today: after the vote';
export const lostWords = (lost: number, of: number) => `${thousands(lost)} of ${thousands(of)} km lost`;
export const closerToday = (km: number) => `${thousands(km)} km ${CLOSER}`;
export const closerSpoken = (km: number) => sentences(closerToday(km));
const [THIS_MORNING, SHORT] = ['left this morning', 'short of Rome'];

/** The bar on every page but the Headline. */
export function roadNow({ day, phase, left, days, balance, ending }: Told): Road {
  const bar = { left, lost: 0, of: 0, fog: false };
  if (ending) {
    const short = Math.max(0, -ending.spare);
    const lost = days.reduce((km, one) => km + (one.lost ?? 0), 0);
    const words = short ? `${thousands(short)} km ${SHORT}` : inRome;
    const right = lost ? `${thousands(lost)} km lost to the mole` : '';
    return { ...bar, left: short, words, right, spoken: sentences(words, right) };
  }
  // Nothing can undo reaching Rome, so there's nothing left to hide or to count.
  if (!left) return { ...bar, words: inRome, right: '', spoken: sentences(inRome) };
  if (days.at(-1)?.left === null) {
    const words = `${thousands(left)} km ${THIS_MORNING}`;
    return { ...bar, fog: true, words, right: AFTER_THE_VOTE, spoken: sentences(words, "Today's distance comes after the vote") };
  }
  // By day today still counts. At night only the days to come do. The last day's title says that it's the last.
  const toGo = balance.days - day + (phase === 'day' ? 1 : 0);
  const right = day < balance.days ? `${plural(toGo, 'day')} to go` : '';
  return { ...bar, words: toRome(left), right, spoken: sentences(toRome(left), right) };
}

/** The same on a day's own Headline: with what the mole took, and without the days, which the next page has. On the last day nothing is told yet. */
export function roadToday(view: Told): Road {
  const road = roadNow(view);
  const { covered, lost, sabotage } = view.days.at(-1)!;
  if (covered === null || lost === null) return road;
  const words = toRome(view.left);
  const struck = sabotage !== 'none';
  return { ...road, left: view.left, words, right: '', ...(struck && { lost, of: covered }), spoken: sentences(words, struck ? lostWords(lost, covered) : '') };
}

export type MapWords = {
  /** Where your shoe stands: the bar's own place. */
  left: number;
  fog: boolean;
  title: string;
  distance: string;
  /** What the distance is. Nothing in Rome. */
  under: string;
  line: string;
  /** The distance for a screen reader. */
  spoken: string;
};

/** The map that opens from the bar. It's made from the bar and gets no more than the bar does, so it can't say more. */
export function mapNow(view: Told): MapWords {
  const { day, phase, balance, ending } = view;
  const { left, fog: hidden, words, right } = roadNow(view);
  const morning = phase === 'day' && day === balance.days;
  const line = ending || hidden ? right : !left ? PERFECT_NEXT : morning ? FOG_AHEAD : nextTown(left, balance.rome);
  return {
    left,
    fog: left > 0 && !ending && (hidden || morning),
    title: dayTitle(day, balance),
    distance: left ? `${thousands(left)} km` : inRome,
    under: !left ? '' : ending ? SHORT : hidden ? THIS_MORNING : LEFT_TO_ROME,
    line,
    spoken: kilometres(words),
  };
}
