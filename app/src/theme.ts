import { createContext, use } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The one source of colours and sizes, read by script from the approved design.
import tokens from '../../design/handoff/tokens.json';

export { tokens };

/** Night is part of the game, never the phone's dark mode. */
export const NightContext = createContext(false);
export const useNight = () => use(NightContext);

export function useColours() {
  const night = useNight();
  return { ...tokens.colour.always, ...(night ? tokens.colour.night : tokens.colour.day), white: '#FFFFFF' };
}
export type Colours = ReturnType<typeof useColours>;

/** Under this height, a page with many choices needs tighter spacing to show everything without scrolling. It's a 4.7-inch iPhone. */
const TIGHT_UNDER = 700;
/** Under this one, a day's page has everything a little closer together, to fit while you're choosing whom to spy on. */
const CLOSE_UNDER = 880;

/** How far each kind of text grows, from the phone's text size. See section 6 of the build notes. */
export function textScale(fontScale: number, small: boolean) {
  const t = tokens.textScale;
  const body = Math.min(fontScale, small ? t.bodyMaxSmallPhone : t.bodyMax);
  const display = body <= 1 ? 1 : Math.min(t.displayMax, 1 + (0.12 * (body - 1)) / 2.1);
  return { body, display, stacked: fontScale > t.stackedAbove };
}

export function useLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const small = width < tokens.smallPhone.widthUnder || height < tokens.smallPhone.heightUnder;
  const scale = textScale(fontScale, small);
  const [tight, close] = [TIGHT_UNDER, CLOSE_UNDER].map((under) => !scale.stacked && height < under) as [boolean, boolean];
  return { width, height, insets, small, tight, close, ...scale, side: scale.stacked ? tokens.space.sideStacked : tokens.space.side };
}
