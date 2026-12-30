import caughtData from '../data/caught.json' with { type: 'json' };
import mapsData from '../data/maps.json' with { type: 'json' };
import picturesData from '../data/pictures.json' with { type: 'json' };
import printsData from '../data/prints.json' with { type: 'json' };
import travellersData from '../data/travellers.json' with { type: 'json' };
import unmaskingData from '../data/unmasking.json' with { type: 'json' };
import type { Box, Drawing, Matrix } from './shapes.ts';

export type Mood = 'neutral' | 'shocked' | 'suspicious' | 'laughing' | 'nervous' | 'smug' | 'innocent';
export type ShoeId = keyof typeof travellersData;
export type PictureId = keyof typeof picturesData;
type Moods = { neutral: Drawing } & Partial<Record<Mood, Drawing>>;
type Strip = { plain: Drawing; mirrored: Drawing };
type Hidden = { name: string; rim: readonly [number, number] } & Record<'behind' | 'rise' | 'shoe' | 'paws' | 'face', Drawing>;

// TypeScript reads lists in a JSON file as number[], so each box and matrix needs its real type here.
export const travellers = travellersData as unknown as Record<ShoeId, { name: string; stand: Moods; portrait: Moods }>;
export const pictures = picturesData as unknown as Record<PictureId, Drawing>;
/** Each shoe with the mole climbing out. */
export const caught = caughtData as unknown as Record<ShoeId, Drawing>;
export type MapPicture = { drawing: Drawing; here: readonly [number, number]; towns: { name: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; fill: string }[] };
export const maps = mapsData as unknown as { romeNight: MapPicture };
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
  who: { magda: Hidden };
};
