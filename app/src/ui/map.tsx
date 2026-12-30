// What lies over the picture of the map: the towns' names, and the marker with your own shoe.
import { travellers, type MapPicture, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useColours } from '@/theme';

import { Body } from './text';

/** Where the drawing lies on the screen, and how big it is. */
export type Spot = { scale: number; x: number; y: number };

const LEFT = { start: 0, middle: -60, end: -120 } as const;
const SIDE = { start: 'left', middle: 'center', end: 'right' } as const;

/** They're part of the picture, so they grow with it and not with the phone's text size. */
export const TownNames = memo(function TownNames({ towns, scale, x, y }: Spot & { towns: MapPicture['towns'] }) {
  return towns.map((town) => (
    <Body key={town.name} weight={700} size={15 * scale} line={1.2} colour={town.fill} style={{ position: 'absolute', width: 120, left: x + town.x * scale + LEFT[town.anchor], top: y + town.y * scale - 15 * scale, textAlign: SIDE[town.anchor], fontSize: 15 * scale, lineHeight: 18 * scale }}>{town.name}</Body>
  ));
});

/** Its tip is this far from its own left and top, in the drawing's own units. */
export const TIP = [24, 66] as const;
export const Marker = memo(function Marker({ shoe, scale }: { shoe: ShoeId; scale: number }) {
  const c = useColours();
  return (
    <>
      <Svg style={{ position: 'absolute' }} width={48 * scale} height={66 * scale} viewBox="0 0 48 66"><Path d="M13 0h22a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13h-22a13 13 0 0 1-13-13v-22a13 13 0 0 1 13-13ZM24 63L13 46H35Z" fill={c.ink} /></Svg>
      <View style={{ position: 'absolute', left: 3 * scale, top: 3 * scale, backgroundColor: c.tile, borderRadius: 10 * scale, overflow: 'hidden' }}><Picture drawing={travellers[shoe].portrait.neutral} width={42 * scale} height={42 * scale} /></View>
    </>
  );
});
