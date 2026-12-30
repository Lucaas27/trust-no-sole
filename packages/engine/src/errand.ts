import { costOf, EXTRA, GOAL } from './balance.ts';
import { byNight } from './headline.ts';
import type { ErrandView, Seat, Trip } from './types.ts';

/** How one seat's errand is going. It reads this seat's own choices and results, and nobody else's. */
export function trackErrand({ errands, seats, history, balance: { errandsBy }, phase, day }: Trip, seat: Seat): ErrandView {
  const errand = errands[seat]!;
  const { errandDone: doneOn, freeUsed, energy } = seats[seat]!;
  const daysLeft = Math.max(0, errandsBy - history.length);
  // The last night's picks are counted after the last Headline, which is too late.
  const nightsCounted = phase === 'day' ? day - 1 : history.filter(({ suspects }) => suspects).length;
  const chances = byNight(errand) ? Math.max(0, errandsBy - 1 - nightsCounted) : daysLeft;
  const picks = history.slice(0, errandsBy - 1).flatMap(({ suspects }, i) => (suspects ? [{ day: i + 1, who: suspects[seat] ?? null }] : []));
  // Errands are given out after the first Headline, so nobody followed on day 1 counts.
  const followed = history.slice(1, errandsBy).flatMap(({ deeds }, i) => deeds[seat]!.follows.map(({ who }) => ({ day: i + 2, who })));
  const soFar = errand === 4 ? picks.flatMap(({ day, who }) => (who === null ? [] : [{ day, who }])) : errand === 5 ? followed : [];

  /** Days it still needs, and the pace it needs on each. */
  const days = errand === 5 && !followed.length ? 2 : 1;
  const pace = errand === 8 ? EXTRA : errand === 1 || errand === 2 || errand === 5 ? GOAL : 0;
  const possible =
    chances >= days &&
    (energy === null || energy >= days * costOf(pace)) &&
    (errand !== 4 || new Set(soFar.map(({ who }) => who)).size === picks.length);

  const ended = doneOn === null && !daysLeft;
  return { errand, doneOn, ended, status: doneOn !== null ? (freeUsed ? 'used' : 'done') : ended ? 'missed' : possible ? 'open' : 'blocked', daysLeft, chances, soFar };
}
