// The Headline as a drawing of time. From design/screens/moments.js.
// It's given only what everybody is told: whether there was a sabotage, and the town they slept in last night.
import { back, mix, out, part, smooth } from './curves.ts';
import { bridge, towns, type ShoeId } from './data.ts';
import { DARK, landscape, roadRow, SEATS, type Frame, type Layer, type Place } from './layers.ts';
import { place, type Drawing } from './shapes.ts';

export type HeadlineOptions = {
  w: number;
  h: number;
  struck: boolean;
  /** Points for each unit of the bridge's picture. */
  bridge: number;
};

/** When night falls, and when the page has come in. */
export const NIGHT_AT = 1.55;

export function headlineFrame(t: number, { w, h, struck, bridge: unit }: HeadlineOptions): Frame {
  'worklet';
  const f: Record<string, Place> = {};
  const show = (key: string, opacity: number) => {
    f[key] = [0, 0, 0, 1, 1, opacity];
  };
  // 1. The sun goes down on the road, and the night comes down over it. Then the page pushes it aside.
  const wipe = out(part(t, NIGHT_AT, 1.95));
  const go = smooth(part(t, 2.15, 2.6));
  show('day', t > 2 ? 0 : 1);
  f.sun = [0, mix(-120, 70, part(t, 0, NIGHT_AT)) * Math.max(w / 400, h / 420), 0, 1, 1, 1];
  // A window that opens downwards: it moves down, and what's inside moves up by as much.
  f.night = [-go * w * 1.02, -(1 - wipe) * h, 0, 1, 1, t < NIGHT_AT || t > 2.6 ? 0 : 1];
  f.inNight = [0, (1 - wipe) * h, 0, 1, 1, 1];
  const shocked = t > 1.6 && t < 2.6;
  const jump = -Math.sin(part(t, 1.6, 1.9) * Math.PI) * 26;
  for (let i = 0; i < SEATS; i++) {
    const wave = t * 8.5 + i * 1.1;
    f[`day${i}`] = [0, -Math.abs(Math.sin(wave)) * 9, Math.sin(wave) * 5, 1, 1, 1];
    show(`day${i}a`, 1);
    show(`day${i}b`, 0);
    f[`night${i}`] = [0, jump, 0, 1, 1, 1];
    show(`night${i}a`, shocked ? 0 : 1);
    show(`night${i}b`, shocked ? 1 : 0);
  }
  f.page = [(1 - go) * w, 0, 0, 1, 1, t < 2.15 ? 0 : 1];
  // 2. What everybody is told, one after another.
  show('question', part(t, 2.5, 2.7));
  const slam = (key: string, at: number) => {
    const k = part(t, at, at + 0.2);
    const size = mix(1.9, 1, out(k));
    f[key] = [0, 0, 0, size, size, Math.min(1, k * 3)];
  };
  slam('slipped', 3.7);
  slam('lied', 4.3);
  if (struck) slam('box', 6.05);
  else show('box', part(t, 5.8, 6.1));
  // 3. The bridge creaks. Then it blows up, or holds.
  const x = struck ? part(t, 5.8, 6.7) : 0;
  const creak = t > 5 && t < 5.8 ? Math.sin(t * 60) * 1.3 : 0;
  const shake = x > 0 ? 1 - part(t, 5.8, 6.5) : 0;
  f.bridge = [creak + Math.sin(t * 91) * 12 * shake, Math.cos(t * 83) * 9 * shake, 0, 1, 1, 1];
  show('whole', x > 0 ? 0 : 1);
  for (let i = 0; i < 5; i++) {
    f[`plank${i}`] = [(i - 2) * 66 * out(x) * unit, (-150 * x + 560 * x * x) * unit, (i % 2 ? 1 : -1) * 420 * x, 1, 1, x < 1 ? 1 : 0];
  }
  const burst = x > 0 ? back(part(t, 5.8, 6.15)) : 0;
  f.burst = [0, 0, (1 - out(part(t, 5.8, 6.3))) * -40, burst, burst, x > 0 ? 1 : 0];
  f.bits = [0, mix(-110, 0, out(part(t, 5.85, 6.5))) * unit, 0, 1, 1, x > 0 ? 1 : 0];
  f.loose = [0, 0, Math.sin(t * 7) * 3 * (1 - part(t, 6.2, 7.4)), mix(0.55, 1, back(part(t, 5.85, 6.4))), 1, x > 0.06 ? 1 : 0];
  show('flash', !struck || t < 5.8 ? 0 : 1 - part(t, 5.84, 6.1));
  // 4. What everybody said, and the buttons.
  show('said', part(t, 6.75, 6.95));
  for (let i = 0; i < SEATS; i++) {
    const k = part(t, 6.9 + i * 0.13, 7.12 + i * 0.13);
    f[`face${i}`] = [0, 0, 0, back(k), back(k), k > 0 ? 1 : 0];
  }
  const up = out(part(t, 8.1, 8.6));
  f.foot = [0, (1 - up) * 60, 0, 1, 1, up];
  return f;
}

/** The distance counts up in whole tens. */
export function kmCounted(t: number, covered: number) {
  'worklet';
  return Math.round((covered * out(part(t, 2.5, 3.4))) / 10) * 10;
}

/** The town the group had reached with this many kilometres left. */
export const townAt = (left: number) => towns.filter(({ km }) => km >= left).at(-1) ?? towns[0]!;

/** The space around the sun. It's in the same place over every town. */
const SUN = [140, 174, 64, 64] as const;

/** The road by day and by night, in front of the page. `foggy` is the last day, when nobody knows how far they are. */
export function headlineLayers(w: number, h: number, seats: readonly ShoeId[], left: number, foggy: boolean): Layer[] {
  const { at, seen } = landscape(w, h);
  const full = { x: 0, y: 0, w, h };
  const { day, night } = townAt(left);
  // By day the sun moves, between the sky and the land. By night nothing does, so that is one picture.
  const sun = { box: SUN, shapes: day.sun.shapes };
  const byDay = [at('sky', seen(day.sky)), ...(foggy ? [] : [{ ...at('sun', sun), key: 'sun' }]), at('land', seen(foggy ? day.foggy : day.land))];
  const byNight = at('road', seen({ box: night.sky.box, shapes: [night.sky, ...(foggy ? [] : [night.sun]), foggy ? night.foggy : night.land].flatMap(({ shapes }) => shapes) }));
  return [
    { id: 'day', key: 'day', ...full, colour: '#CDB6F5', children: [...byDay, ...roadRow('day', w, h, seats, 'neutral', 'shocked')] },
    { id: 'night', key: 'night', ...full, clip: true, children: [{ id: 'inNight', key: 'inNight', ...full, colour: DARK, children: [byNight, ...roadRow('night', w, h, seats, 'neutral', 'shocked')] }] },
    { id: 'flash', key: 'flash', fades: true, ...full, colour: '#FF7A1A' },
  ];
}

/** How much of the picture has to show, from its top, for the whole bridge and what falls off it. */
const WHOLE = 250;
/** The bridge's picture for a space of w by h. Where the bridge would be cut off, this shows more on both sides instead, so all of it fits, smaller. */
export function bridgeWhole(drawing: Drawing, w: number, h: number): Drawing {
  const [x, y, across] = drawing.box;
  if (h <= 0 || h / w >= WHOLE / across) return drawing;
  const wide = (WHOLE * w) / h;
  return { ...drawing, box: [x + (across - wide) / 2, y, wide, WHOLE] };
}

/** Where the bridge's picture lands in a space of w by h. */
export const bridgeAt = (w: number, h: number) => place(bridgeWhole(bridge.behind, w, h).box, w, h, 'slice-top');

/** The lace bridge in the parts that fly apart. Without a sabotage it only creaks. */
export function bridgeLayers(w: number, h: number, struck: boolean): Layer[] {
  const { scale, x, y } = bridgeAt(w, h);
  const part = (id: string, drawing: Drawing, key?: string, pivot?: readonly [number, number]): Layer => ({
    id, key, drawing: bridgeWhole(drawing, w, h), x: 0, y: 0, w, h, fit: 'slice-top', pivot: pivot && [x + pivot[0] * scale, y + pivot[1] * scale],
  });
  const middle = [200, 110] as const;
  return [{
    id: 'bridge', key: 'bridge', x: 0, y: 0, w, h,
    children: [
      part('behind', bridge.behind),
      ...(struck ? [part('burst', bridge.burst, 'burst', middle), part('bits', bridge.bits, 'bits')] : []),
      part('laces', bridge.laces, struck ? 'whole' : undefined),
      ...bridge.planks.map((plank, i) => part(`plank${i}`, plank.drawing, struck ? `plank${i}` : undefined, [plank.x, plank.y])),
      part('posts', bridge.posts),
      ...(struck ? [part('loose', bridge.loose, 'loose', middle)] : []),
    ],
  }];
}
