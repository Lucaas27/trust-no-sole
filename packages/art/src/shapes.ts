// A drawing is a flat list of shapes, back to front. Both drawing layers, svg.tsx and skia.tsx, read this.

/** a, b, c, d, e, f, as in SVG's matrix(). */
export type Matrix = readonly [number, number, number, number, number, number];

export type Shape = {
  /** SVG path data. Circles and rectangles are turned into paths too. */
  d: string;
  fill?: string;
  evenOdd?: boolean;
  stroke?: string;
  width?: number;
  cap?: 'round';
  join?: 'round';
  dash?: readonly number[];
  opacity?: number;
  matrix?: Matrix;
};

/** x, y, width, height. */
export type Box = readonly [number, number, number, number];

export type Drawing = { box: Box; shapes: readonly Shape[] };

/** How a drawing fills its space. `slice` covers it and cuts off the rest. */
export type Fit = 'meet' | 'slice' | 'slice-top' | 'slice-bottom';

/** Where the drawing lands in a space of w by h. */
export function place(box: Box, w: number, h: number, fit: Fit = 'meet') {
  const [bx, by, bw, bh] = box;
  const scale = fit === 'meet' ? Math.min(w / bw, h / bh) : Math.max(w / bw, h / bh);
  const free = h - bh * scale;
  const y = fit === 'slice-top' ? 0 : fit === 'slice-bottom' ? free : free / 2;
  return { scale, x: (w - bw * scale) / 2 - bx * scale, y: y - by * scale };
}
