// The unmasking's pictures, and where each one sits. Both drawing layers build the same scene from this.
import { travellers, unmasking, type Mood, type ShoeId } from './data.ts';
import type { Drawing, Fit } from './shapes.ts';

/** One picture, or a group of them. `key` names its line in a Frame. Positions are inside the parent. */
export type Layer = {
  id: string;
  key?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  drawing?: Drawing;
  fit?: Fit;
  /** The point it turns and grows about, from its own top left. The middle if left out. */
  pivot?: readonly [number, number];
  colour?: string;
  round?: boolean;
  /** It can be half visible. Everything else is only ever shown or hidden. */
  fades?: boolean;
  children?: readonly Layer[];
};

export function unmaskScene(w: number, h: number, seats: readonly ShoeId[], short: boolean): Layer[] {
  const u = unmasking;
  const unit = Math.max(w / 400, h / 420);
  // The landscape sits on the bottom edge, centred, as in the design.
  const [left, top] = [(w - 400 * unit) / 2, h - 420 * unit];
  const land = (id: string, drawing: Drawing, move = 0): Layer => {
    const [x, y, bw, bh] = drawing.box;
    return { id, drawing, x: left + (x + move) * unit, y: top + y * unit, w: bw * unit, h: bh * unit };
  };
  const strip = (id: string, s: { plain: Drawing; mirrored: Drawing }, tiles: number) =>
    Array.from({ length: tiles }, (_, i) => land(`${id}${i}`, i % 2 ? s.mirrored : s.plain, i * 400));
  const full = { x: 0, y: 0, w, h };
  const shoe = (id: ShoeId, mood: Mood) => travellers[id].stand[mood] ?? travellers[id].stand.neutral;
  const pair = (key: string, id: ShoeId, size: number, a: Mood, b: Mood): Layer[] => [
    { id: `${key}a`, key: `${key}a`, x: 0, y: 0, w: size, h: size, drawing: shoe(id, a) },
    { id: `${key}b`, key: `${key}b`, x: 0, y: 0, w: size, h: size, drawing: shoe(id, b) },
  ];

  const row = w * 0.94;
  const runner = row * 0.19;
  const seat = w * 0.3;
  const one = w * 0.7;
  const pool = w * 0.92;
  const light = w * 0.41;
  const fog = land('fog', u.fog);
  const who = u.who.magda;
  const artTop = 54;
  const artHeight = h * 0.42;
  const [bx, by, bw, bh] = who.shoe.box;
  const art = Math.min(w / bw, artHeight / bh);
  const rim = [(w - bw * art) / 2 + (who.rim[0] - bx) * art, (artHeight - bh * art) / 2 + (who.rim[1] - by) * art] as const;
  const inArt = (id: string, drawing: Drawing, key?: string): Layer => ({ id, key, drawing, x: 0, y: 0, w, h: artHeight, pivot: rim });
  // Big enough to reach the furthest corner from the middle of the burst, whichever way it turns.
  const reach = Math.hypot(w / 2, h * 0.68) + 4;

  return [
    {
      id: 'caught', key: 'caught', ...full, colour: '#2A0B35',
      children: [
        { id: 'orange', key: 'orange', ...full, colour: '#FF7A1A' },
        { id: 'rays', key: 'rays', x: w / 2 - reach, y: h * 0.32 - reach, w: reach * 2, h: reach * 2, drawing: u.rays },
        {
          id: 'art', key: 'art', x: 0, y: artTop, w, h: artHeight,
          children: [inArt('behind', who.behind), inArt('rise', who.rise, 'rise'), inArt('shoe', who.shoe), inArt('paws', who.paws, 'paws'), inArt('face', who.face)],
        },
      ],
    },
    {
      id: 'road', key: 'road', fades: true, ...full, colour: '#2A0B35',
      children: [
        land('sky', u.sky),
        { id: 'far', key: 'far', ...full, children: strip('far', u.far, 3) },
        { id: 'middle', key: 'middle', ...full, children: [...strip('middle', u.middle, 4), land('pisa', u.pisa), land('rome', u.rome, 800)] },
        { id: 'near', key: 'near', ...full, children: strip('near', u.near, 4) },
        land('ground', u.road),
        { ...fog, key: 'fog', fades: true, pivot: [left - fog.x, top - fog.y] },
        ...seats.map((id, i): Layer => ({
          id: `run${i}`, key: `run${i}`, w: runner, h: runner,
          x: w * 0.03 + row * (-0.012 + i * 0.1668), y: h * 0.985 - runner,
          pivot: [runner / 2, runner * 0.88],
          children: pair(`run${i}`, id, runner, 'neutral', short ? 'nervous' : 'laughing'),
        })),
      ],
    },
    // The last shoe's background sits behind the other shoes, so they show while they fade.
    { id: 'floor', key: 'alone', ...full, colour: '#2A0B35' },
    {
      id: 'dark', key: 'dark', fades: true, ...full, colour: '#2A0B35',
      children: [
        { id: 'light', key: 'light', x: -light / 2, y: -light / 2, w: light, h: light, colour: '#CDB6F5', round: true },
        ...seats.map((id, i): Layer => ({
          id: `seat${i}`, w: seat, h: seat, x: w * (0.05 + 0.3 * (i % 3)), y: h * (i > 2 ? 0.6 : 0.4) - w * 0.16,
          children: pair(`seat${i}`, id, seat, 'neutral', 'nervous'),
        })),
      ],
    },
    {
      id: 'alone', key: 'alone', ...full,
      children: [
        { id: 'pool', key: 'pool', x: (w - pool) / 2, y: h * 0.41 - pool / 2, w: pool, h: pool, colour: '#CDB6F5', round: true },
        { id: 'one', key: 'one', x: (w - one) / 2, y: h * 0.41 - w * 0.38, w: one, h: one, drawing: shoe('magda', 'innocent') },
      ],
    },
  ];
}
