// The sizes of the map's marker, in the drawing's own units. Its point is where the group is.
import { travellers, type ShoeId } from '@trust-no-sole/art';

/** The point of one shoe's marker is this far from its own left and top. */
export const TIP = [24, 66] as const;

const [TILE, GAP, EDGE] = [28, 3, 3];
/** Day 1's marker has everyone's shoe, in two rows. Its point and its right edge stay where one shoe has them. `up` is from its top to its point. */
export function crewMarker(shoes: readonly ShoeId[]) {
  const columns = Math.ceil(shoes.length / 2);
  const w = columns * (TILE + GAP) - GAP + 2 * EDGE;
  const h = 2 * TILE + GAP + 2 * EDGE;
  const tiles = shoes.map((shoe, i) => {
    const [row, column] = i < columns ? [0, i] : [1, i - columns];
    // A shorter second row is in the middle.
    const inset = row ? ((2 * columns - shoes.length) * (TILE + GAP)) / 2 : 0;
    return { shoe, x: EDGE + inset + column * (TILE + GAP), y: EDGE + row * (TILE + GAP), size: TILE, face: travellers[shoe].portrait.neutral };
  });
  return { w, h, up: h + 18, tip: w - TIP[0], tiles };
}
