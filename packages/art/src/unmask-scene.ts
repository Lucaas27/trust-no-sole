// The unmasking's pictures, and where each one sits. Both drawing layers build the same scene from this.
import { unmasking, type ShoeId } from './data.ts';
import { DARK, darkSeats, landscape, LILAC, roadRow, stand, type Layer } from './layers.ts';
import type { Drawing } from './shapes.ts';

/** The burst behind the mole. Big enough to reach the furthest corner from its middle, whichever way it turns. */
export function burstLayers(w: number, h: number): Layer[] {
  const reach = Math.hypot(w / 2, h * 0.68) + 4;
  return [
    { id: 'orange', key: 'orange', x: 0, y: 0, w, h, colour: '#FF7A1A' },
    { id: 'rays', key: 'rays', x: w / 2 - reach, y: h * 0.32 - reach, w: reach * 2, h: reach * 2, drawing: unmasking.rays },
  ];
}

/** The mole climbing out of a shoe, in a space of w by h. `scale` is what unmaskFrame calls `art`. */
export function moleScale(id: ShoeId, w: number, h: number) {
  const [, , bw, bh] = unmasking.who[id].shoe.box;
  return Math.min(w / bw, h / bh);
}
export function moleLayers(id: ShoeId, w: number, h: number): Layer[] {
  const who = unmasking.who[id];
  const [bx, by, bw, bh] = who.shoe.box;
  const art = moleScale(id, w, h);
  const rim = [(w - bw * art) / 2 + (who.rim[0] - bx) * art, (h - bh * art) / 2 + (who.rim[1] - by) * art] as const;
  const inArt = (name: string, drawing: Drawing, key?: string): Layer => ({ id: name, key, drawing, x: 0, y: 0, w, h, pivot: rim });
  return [{ id: 'art', key: 'art', x: 0, y: 0, w, h, children: [inArt('behind', who.behind), inArt('rise', who.rise, 'rise'), inArt('shoe', who.shoe), inArt('paws', who.paws, 'paws'), inArt('face', who.face)] }];
}

/** Everything before the mole climbs out: the run to Rome, the light, and the last shoe. */
export function chaseLayers(w: number, h: number, seats: readonly ShoeId[], short: boolean, last: ShoeId): Layer[] {
  const u = unmasking;
  const { left, top, at: land, seen } = landscape(w, h);
  // The tiles overlap a little, or a thin line shows between them.
  const strip = (id: string, s: { plain: Drawing; mirrored: Drawing }, tiles: number) =>
    Array.from({ length: tiles }, (_, i) => land(`${id}${i}`, i % 2 ? s.mirrored : s.plain, i * 399));
  const full = { x: 0, y: 0, w, h };
  const one = w * 0.7;
  const pool = w * 0.92;
  const fog = land('fog', u.fog);
  return [
    {
      id: 'road', key: 'road', fades: true, ...full, colour: DARK,
      children: [
        land('sky', seen(u.sky)),
        { id: 'far', key: 'far', ...full, children: strip('far', u.far, 3) },
        { id: 'middle', key: 'middle', ...full, children: [...strip('middle', u.middle, 4), land('pisa', u.pisa), land('rome', u.rome, 800)] },
        { id: 'near', key: 'near', ...full, children: strip('near', u.near, 4) },
        land('ground', seen(u.road)),
        { ...fog, key: 'fog', fades: true, pivot: [left - fog.x, top - fog.y] },
        ...roadRow('run', w, h, seats, 'neutral', short ? 'nervous' : 'laughing'),
      ],
    },
    // The last shoe's background sits behind the other shoes, so they show while they fade.
    { id: 'floor', key: 'alone', ...full, colour: DARK },
    { id: 'dark', key: 'dark', fades: true, ...full, colour: DARK, children: darkSeats('seat', 'light', w, h, seats) },
    {
      id: 'alone', key: 'alone', ...full,
      children: [
        { id: 'pool', key: 'pool', x: (w - pool) / 2, y: h * 0.41 - pool / 2, w: pool, h: pool, colour: LILAC, round: true },
        { id: 'one', key: 'one', x: (w - one) / 2, y: h * 0.41 - w * 0.38, w: one, h: one, drawing: stand(last, 'innocent') },
      ],
    },
  ];
}

/** The whole clip in one scene, as the drawing test plays it. */
export function unmaskScene(w: number, h: number, seats: readonly ShoeId[], short: boolean, mole: ShoeId): Layer[] {
  const tall = h * 0.42;
  return [
    { id: 'caught', key: 'caught', x: 0, y: 0, w, h, colour: DARK, children: [...burstLayers(w, h), { id: 'mole', x: 0, y: 54, w, h: tall, children: moleLayers(mole, w, tall) }] },
    ...chaseLayers(w, h, seats, short, mole),
  ];
}
