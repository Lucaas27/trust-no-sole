/** Between what the page scrolls to and the edge. */
const AIR = 8;

/** How far down a page has to be scrolled to show something whole, or null if it already does. `room` is the part of the screen between the clock and the buttons, and `now` is how far down it is. */
export function scrollFor({ top, bottom }: { top: number; bottom: number }, { from, to }: { from: number; to: number }, now: number): number | null {
  if (top - now >= from && bottom - now <= to) return null;
  const toTop = Math.max(0, top - from - AIR);
  return top - now < from ? toTop : Math.min(toTop, bottom - to + AIR);
}
