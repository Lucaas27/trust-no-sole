import { maps, place, roadAt, type Box } from '@trust-no-sole/art';

import { TIP } from '../ui/marker.ts';

const { box } = maps.day.ground;
/** A short phone cuts off this much at the top, and the rest at the bottom, so that Calais stays under the words and Rome above the button. */
const CUT = 24;
/** The drawing goes on this far past its middle on both sides, and past that there is nothing. */
const HALF = 246;
/** Large text: the part of the drawing to show, from above the marker at Calais to under the boot's sole. */
const TOP = -14;
/** On day 1 the marker is higher, with two rows of shoes. */
const TOP_FIRST = -30;
const MIDDLE = 298;
const TALL = 676;
/** It's drawn this much larger than would just fit, as nothing stands at its edges. */
const LARGER = 1.05;

/** Day 1's words are at most this wide, before the text grows. */
export const WORDS = 152;

/** Large text puts the map under the words. It never gets shorter than this, so all six towns fit. The page scrolls instead. */
export const shortest = (width: number) => width * 1.1;

/** Where the map lies in its space, and the part of the drawing that shows there. */
export function placeMap(w: number, h: number, stacked: boolean, first = false): { scale: number; x: number; y: number; box: Box } {
  let { scale, x, y } = place(box, w, h, 'slice');
  if (stacked) {
    scale = Math.max(LARGER * Math.min(h / TALL, w / box[2]), w / HALF / 2);
    x = w / 2 - (box[0] + box[2] / 2) * scale;
    y = -Math.min(MIDDLE - h / scale / 2, first ? TOP_FIRST : TOP) * scale;
  } else y = Math.max(y, -CUT * scale - box[1] * scale);
  return { scale, x, y, box: [-x / scale, -y / scale, w / scale, h / scale] };
}

/** On day 1, would the words on the map touch the marker with everyone's shoes? Then they go above it, as with large text. `body` is how much the text grows. */
export function touchesShoes(w: number, h: number, body: number) {
  const { scale, x } = placeMap(w, h, false, true);
  const shoes = x + (roadAt(maps.road[0]!.km)[0] + TIP[0]) * scale;
  return w - 16 - (WORDS * body + 32) < shoes + 4;
}
