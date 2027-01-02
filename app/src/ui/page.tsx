import { createContext, useRef, useState, type ComponentRef, type ReactNode, type Ref, type RefObject } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';

import { tokens, useColours, useLayout } from '@/theme';

import { FootContext, Part, ScrollerContext, useGuide } from './guide-part';
import { useMap } from './map-open';

/** An open green panel tells the page how far it goes up over it, so that its touches land inside the buttons' space. */
export const FootReach = createContext<(up: number) => void>(() => {});

/** The page fades out under the top of the buttons, over this height. */
export const FOOT_FADE = 14;

/** What scrolls, with the buttons at the bottom. `scrollButtons` lets the buttons scroll too. `bar` stays at the top. `onRoom` runs when the space for it changes. `shrinks` is for a page inside a KeyboardAvoidingView. `spills` lets something move out over the buttons. `foot` is the buttons with the space around them. `close` puts the buttons closer together. */
/** The guides whose lit part is in the page itself, not in its buttons. */
const IN_PAGE = ['pace', 'stop', 'say', 'numbers', 'talk', 'sabotage'] as const;

export function Page({ bar, children, buttons, foot: under, scrollButtons, scroller, onRoom, shrinks, spills, close }: { bar?: ReactNode; children: ReactNode; buttons?: ReactNode; foot?: Ref<ComponentRef<typeof View>>; scrollButtons?: boolean; scroller?: RefObject<ComponentRef<typeof ScrollView> | null>; onRoom?: () => void; shrinks?: boolean; spills?: boolean; close?: boolean }) {
  const c = useColours();
  const { insets, side, small, stacked } = useLayout();
  const [up, setUp] = useState(0);
  // An iPhone counts a tap near the top as "scroll up", also on what lies over the page, such as the map's cross.
  const map = useMap();
  const guide = useGuide();
  const own = useRef<ComponentRef<typeof ScrollView>>(null);
  const view = scroller ?? own;
  // Without a `bar` the top bar scrolls away, and what follows it would show behind the clock.
  const [scrolled, setScrolled] = useState(false);
  const moved = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrolled(e.nativeEvent.contentOffset.y > 0);
    guide?.moved();
  };
  const loose = stacked || scrollButtons || buttons === undefined;
  const foot = buttons === undefined ? <View style={{ height: Math.max(insets.bottom, 28) }} /> : (
    <View ref={under} style={{ paddingHorizontal: side, paddingTop: loose ? 22 : FOOT_FADE, paddingBottom: Math.max(insets.bottom, 12), gap: small || close ? 7 : tokens.space.list, marginTop: loose ? 'auto' : undefined, backgroundImage: loose ? undefined : `linear-gradient(to bottom, ${c.bg}00, ${c.bg} ${FOOT_FADE}px)` }}>
      <FootContext value>{buttons}</FootContext>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {bar}
      <ScrollView ref={view} onScroll={moved} scrollEventThrottle={16} scrollsToTop={!map.open} onLayout={onRoom} onContentSizeChange={onRoom} style={[{ flex: 1 }, spills && { overflow: 'visible', zIndex: 1 }]} contentContainerStyle={{ flexGrow: 1, paddingBottom: loose ? 0 : FOOT_FADE }} contentInsetAdjustmentBehavior="never" automaticallyAdjustKeyboardInsets={!shrinks} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        {/* Buttons that scroll with the page are scrolled to by a guide that lights one. */}
        <ScrollerContext value={view}>
          <Part holds={IN_PAGE} style={guide ? { flexGrow: 1 } : undefined}>{children}</Part>
          {loose && foot}
        </ScrollerContext>
      </ScrollView>
      {bar === undefined && scrolled && <View testID="under-clock" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: c.bg, zIndex: 2 }} />}
      {!loose && <FootReach value={setUp}><View pointerEvents="box-none" style={{ marginTop: -FOOT_FADE - up, paddingTop: up }}>{foot}</View></FootReach>}
    </View>
  );
}

/** The page's words, with its side margins. `middle` puts a short page in the middle of the screen. */
export function Content({ children, middle, gap = tokens.space.block, style }: { children: ReactNode; middle?: boolean; gap?: number; style?: StyleProp<ViewStyle> }) {
  const { side } = useLayout();
  return <View style={[{ paddingHorizontal: side, gap }, middle && { flexGrow: 1, justifyContent: 'center' }, style]}>{children}</View>;
}
