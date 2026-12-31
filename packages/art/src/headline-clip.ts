// The Headline as a drawing of time. From design/screens/moments.js.
// It's given only what everybody is told: whether there was a sabotage, and the town they slept in last night.
import { back, mix, out, part, smooth } from './curves.ts';
import { bridge, towns, type ShoeId } from './data.ts';
import { DARK, landscape, roadRow, SEATS, type Frame, type Layer, type Place } from './layers.ts';
import { roadFor } from './road.ts';
import { place, type Box, type Drawing } from './shapes.ts';

export type HeadlineOptions = {
  w: number;
  h: number;
  struck: boolean;
  /** Where the large bridge is, and where it ends up. */
  bridge: BridgeMove;
  /** How far down the words are once the distance, the counts and the box have come in. All of it is measured from what everyone sees. */
  rise: readonly [distance: number, counts: number, box: number];
};
/** Points for each unit of the large bridge's picture, and the move from there to its place on the page. */
export type BridgeMove = { unit: number; x: number; y: number; size: number };

/** When night falls, and when the page has come in. */
export const NIGHT_AT = 1.55;

export function headlineFrame(t: number, { w, h, struck, bridge, rise }: HeadlineOptions): Frame {
  'worklet';
  const { unit } = bridge;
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
  // 2. What everybody is told, one after another. The words rise to make room for each, under a bridge that fills the screen. At the end everything takes its place.
  const settled = smooth(part(t, 6.6, 7));
  const up1 = mix(rise[0], rise[1], smooth(part(t, 3.45, 3.7)));
  const down = mix(up1, rise[2], smooth(struck ? part(t, 5.85, 6.05) : part(t, 5.55, 5.8))) * (1 - settled);
  // Further apart, while there is room.
  const apart = down > 0 ? 1 - settled : 0;
  const lower = (key: string, more: number) => {
    f[key] = [0, down + more * apart, 0, 1, 1, 1];
  };
  lower('panel', 0);
  lower('distance', 4);
  lower('bar', 7);
  lower('counts', 10);
  lower('boxPlace', 13);
  show('lost', struck && t >= 5.8 ? 1 : 0);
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
  // 3. The bridge creaks. Then it blows up, or holds. Last, it gets smaller.
  f.bridgePlace = [bridge.x * settled, bridge.y * settled, 0, mix(1, bridge.size, settled), mix(1, bridge.size, settled), 1];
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
  // What broke off falls out of sight.
  f.bits = [0, (mix(-110, 0, out(part(t, 5.85, 6.5))) + 160 * part(t, 6.5, 7) ** 2) * unit, 0, 1, 1, x > 0 ? 1 - part(t, 6.6, 6.9) : 0];
  f.loose = [0, 0, Math.sin(t * 7) * 3 * (1 - part(t, 6.2, 7.4)), mix(0.55, 1, back(part(t, 5.85, 6.4))), 1, x > 0.06 ? 1 : 0];
  show('flash', !struck || t < 5.8 ? 0 : 1 - part(t, 5.84, 6.1));
  // 4. What everybody said, and the buttons.
  show('said', part(t, 6.95, 7.15));
  for (let i = 0; i < SEATS; i++) {
    const k = part(t, 7 + i * 0.13, 7.22 + i * 0.13);
    f[`face${i}`] = [0, 0, 0, back(k), back(k), k > 0 ? 1 : 0];
  }
  const up = out(part(t, 8.1, 8.6));
  f.foot = [0, (1 - up) * 60, 0, 1, 1, up];
  return f;
}

/** The town the group had reached with this many kilometres left, of all the way to Rome. */
export const townAt = (left: number, rome: number) => towns[Math.max(0, roadFor(rome).filter(({ km }) => km >= left).length - 1)]!;

/** The space around the sun. It's in the same place over every town. */
const SUN = [140, 174, 64, 64] as const;

/** The road by day and by night, in front of the page. `foggy` is the last day, when nobody knows how far they are. */
export function headlineLayers(w: number, h: number, seats: readonly ShoeId[], left: number, rome: number, foggy: boolean): Layer[] {
  const { at, seen } = landscape(w, h);
  const full = { x: 0, y: 0, w, h };
  const { day, night } = townAt(left, rome);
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

/** The large bridge of the clip: how many units go across, and the first one below the title. */
const LARGE = { phone: { across: 350, top: -62 }, small: { across: 400, top: -12 } } as const;
/** From the large bridge to the place it has on the page, in a space of w by h. */
export function bridgeMove(w: number, h: number, small: boolean): BridgeMove {
  const { across, top } = small ? LARGE.small : LARGE.phone;
  const unit = w / across;
  const { scale, x, y } = bridgeAt(w, h);
  const size = scale / unit;
  return { unit, size, x: x - size * (w / 2 - 200 * unit), y: y + size * top * unit };
}

/** What each part needs of the picture, with room for its edges: x, y, width and height. */
const PARTS = { burst: [70, -14, 260, 244], bits: [84, 204, 232, 120], laces: [92, 78, 216, 72], posts: [60, 40, 280, 144], loose: [90, 10, 220, 234] } as const;
/** How far the hills and the ground go on both sides, and how deep the gorge is. */
const [EDGES, DEEP] = [[-420, 820], 600] as const;

/** The lace bridge in the parts that fly apart, large, for a space of w by `tall`. It ends up in one of w by h. Without a sabotage it only creaks. */
export function bridgeLayers(w: number, h: number, tall: number, small: boolean, struck: boolean): Layer[] {
  const { top } = small ? LARGE.small : LARGE.phone;
  const { unit } = bridgeMove(w, h, small);
  const [left, up] = [w / 2 - 200 * unit, -top * unit];
  const part = (id: string, drawing: Drawing, [x, y, bw, bh]: Box, key?: string, pivot?: readonly [number, number]): Layer => ({
    id, key, drawing: { ...drawing, box: [x, y, bw, bh] }, x: left + x * unit, y: up + y * unit, w: bw * unit, h: bh * unit, pivot: pivot && [(pivot[0] - x) * unit, (pivot[1] - y) * unit],
  });
  const middle = [200, 110] as const;
  // Enough of the land for the small bridge at the end, and for the shaking.
  const across = Math.max(w / unit, w / bridgeAt(w, h).scale) + 40;
  const from = Math.max(EDGES[0], 200 - across / 2);
  const land: Box = [from, top - 20, Math.min(EDGES[1], 200 + across / 2) - from, Math.min(DEEP, Math.ceil(tall / unit) + top + 20) - top + 20];
  const all = { x: 0, y: 0, w, h: tall };
  return [{
    id: 'bridgePlace', key: 'bridgePlace', ...all, pivot: [0, 0],
    children: [{
      id: 'bridge', key: 'bridge', ...all,
      children: [
        part('behind', bridge.behind, land),
        ...(struck ? [part('burst', bridge.burst, PARTS.burst, 'burst', middle), { ...part('bits', bridge.bits, PARTS.bits, 'bits'), fades: true }] : []),
        part('laces', bridge.laces, PARTS.laces, struck ? 'whole' : undefined),
        ...bridge.planks.map((plank, i) => part(`plank${i}`, plank.drawing, [plank.x - 20, plank.y - 9, 40, 18], struck ? `plank${i}` : undefined, [plank.x, plank.y])),
        part('posts', bridge.posts, PARTS.posts),
        ...(struck ? [part('loose', bridge.loose, PARTS.loose, 'loose', middle)] : []),
      ],
    }],
  }];
}
