import bridgeData from '../data/bridge.json' with { type: 'json' };
import lacingData from '../data/lacing.json' with { type: 'json' };
import mapsData from '../data/maps.json' with { type: 'json' };
import picturesData from '../data/pictures.json' with { type: 'json' };
import printsData from '../data/prints.json' with { type: 'json' };
import townsData from '../data/towns.json' with { type: 'json' };
import travellersData from '../data/travellers.json' with { type: 'json' };
import unmaskingData from '../data/unmasking.json' with { type: 'json' };
import type { Box, Drawing, Matrix, Shape } from './shapes.ts';

export type Mood = 'neutral' | 'shocked' | 'suspicious' | 'laughing' | 'nervous' | 'smug' | 'innocent';
export type ShoeId = keyof typeof travellersData;
export type PictureId = keyof typeof picturesData;
type Moods = { neutral: Drawing } & Partial<Record<Mood, Drawing>>;
type Strip = { plain: Drawing; mirrored: Drawing };
type Hidden = { name: string; rim: readonly [number, number] } & Record<'behind' | 'rise' | 'shoe' | 'paws' | 'face', Drawing>;

// TypeScript reads lists in a JSON file as number[], so each box and matrix needs its real type here.
export const travellers = travellersData as unknown as Record<ShoeId, { name: string; stand: Moods; portrait: Moods }>;
export const pictures = picturesData as unknown as Record<PictureId, Drawing>;
export type MapPicture = { drawing: Drawing; here: readonly [number, number]; towns: { name: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; fill: string }[] };
/** The map by day or by night, in parts, back to front. `coast` is which shape of the ground is the white coast at the top left. `asleep` and `awake` are the boot's eyes. `ahead` and `reached` have two shapes for each town. */
export type DayMap = Record<'ground' | 'asleep' | 'awake' | 'road' | 'ahead' | 'reached' | 'fog', Drawing> & { coast: number; lace: Shape; towns: MapPicture['towns'] };
export type Stop = { km: number; at: readonly [number, number]; bend: readonly [number, number] };
export const maps = mapsData as unknown as { romeNight: MapPicture; day: DayMap; night: DayMap; road: readonly Stop[] };
/** The underside. `inside` places the edge that cuts off the treads, which are drawn in the tread's colour when `on`. */
export const prints = printsData as unknown as { rufus: { box: Box; plate: string; inside: Matrix; treads: { d: string; on: boolean }[] } };
export const unmasking = unmaskingData as unknown as {
  sky: Drawing;
  far: Strip;
  middle: Strip;
  near: Strip;
  pisa: Drawing;
  rome: Drawing;
  road: Drawing;
  fog: Drawing;
  rays: Drawing;
  /** Each shoe with the mole climbing out. */
  who: Record<ShoeId, Hidden>;
};
type Side = Record<'sky' | 'sun' | 'land' | 'foggy', Drawing>;
/** The towns on the way, from Calais to Rome. `km` is what's left when you get there. */
export const towns = townsData as unknown as { id: string; km: number; day: Side; night: Side }[];
export const bridge = bridgeData as unknown as Record<'behind' | 'burst' | 'bits' | 'laces' | 'posts' | 'loose', Drawing> & { planks: { drawing: Drawing; x: number; y: number }[] };
export const lacing = lacingData as unknown as Record<'bow' | 'bush', Drawing>;
