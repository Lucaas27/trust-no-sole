// The road on the map, as in design/scenes/scenes.js. Everything here runs on the phone's drawing thread, so each function is a worklet.
import { mix, part, smooth } from './curves.ts';
import { maps } from './data.ts';

const { road } = maps;

/** The stretch between two towns that has this distance left, and how far along it that is, from 0 to 1. */
function stretch(km: number) {
  'worklet';
  let i = 0;
  while (i < road.length - 2 && km < road[i + 1].km) i++;
  return { i, along: part(road[i].km - km, 0, road[i].km - road[i + 1].km) };
}
const bent = (a: number, bend: number, b: number, t: number) => {
  'worklet';
  return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * bend + t * t * b;
};

/** Where the group is on the map with `km` left to Rome. */
export function roadAt(km: number): [number, number] {
  'worklet';
  const { i, along } = stretch(km);
  const [a, b] = [road[i], road[i + 1]];
  return [bent(a.at[0], a.bend[0], b.at[0], along), bent(a.at[1], a.bend[1], b.at[1], along)];
}

/** The road from Calais to there, as SVG path data. */
export function roadTo(km: number): string {
  'worklet';
  const { i: last, along } = stretch(km);
  let d = `M${road[0].at[0]} ${road[0].at[1]}`;
  for (let i = 0; i <= last; i++) {
    const [a, b] = [road[i], road[i + 1]];
    const t = i < last ? 1 : along;
    d += `Q${mix(a.at[0], a.bend[0], t)} ${mix(a.at[1], a.bend[1], t)} ${bent(a.at[0], a.bend[0], b.at[0], t)} ${bent(a.at[1], a.bend[1], b.at[1], t)}`;
  }
  return d;
}

/** The map waits for its page to slide in, then the group moves for 2 seconds. */
export const MAP_WAITS = 0.4;
export const MAP_SECONDS = MAP_WAITS + 2;
/** What's left at a moment of the movement, not rounded. */
export function kmOnMap(t: number, from: number, to: number) {
  'worklet';
  return mix(from, to, smooth(part(t, MAP_WAITS, MAP_SECONDS)));
}
