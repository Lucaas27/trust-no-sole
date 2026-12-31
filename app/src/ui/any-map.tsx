// The map that opens from the road to Rome bar. It lies over the page, which stays as it was: nothing on it is closed, scrolled or sent.
import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { hasReader, isCalm } from '@/clips/calm';
import type { Seen } from '@/game/flow';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { mapNow } from '@/words/road';

import { Tap } from './controls';
import { MapContext } from './map-open';
import { shortest } from './map-place';
import { RoadMap } from './road-map';
import { Body, Display } from './text';

const [IN_MS, OUT_MS] = [250, 200];

function OpenMap({ view, gone }: { view: Seen['view']; gone: () => void }) {
  const c = useColours();
  const night = useNight();
  const { width, height, insets, stacked, body } = useLayout();
  /** Large text and the narrowest phones put the words above the map, as on the pages that open a day. */
  const above = stacked || width < tokens.smallPhone.widthUnder;
  const { left, fog, title, distance, under, line, spoken } = mapNow(view);
  const shoes = useMemo(() => [view.players[view.seat]!.shoe], [view.players, view.seat]);
  const still = useSharedValue(Infinity);
  const [room, setRoom] = useState(0);

  const [calm] = useState(isCalm);
  const shown = useSharedValue(calm ? 1 : 0);
  const fading = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const closing = useRef(false);
  useEffect(() => {
    if (!calm) shown.set(withTiming(1, { duration: IN_MS }));
  }, [calm, shown]);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (isCalm()) return gone();
    shown.set(withTiming(0, { duration: OUT_MS }, () => scheduleOnRN(gone)));
  }, [gone, shown]);

  // Android's own back closes only the map. An iPhone's swipe from the edge would take the page with it, so it waits.
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => back.remove();
  }, [close]);
  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: undefined });
  }, [navigation]);

  const heading = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (hasReader() && heading.current) AccessibilityInfo.sendAccessibilityEvent(heading.current, 'focus');
  }, []);

  const align = above ? 'left' : 'right';
  const words = (
    // At night the card has the page's own colour: a card's is almost the colour of the land behind it.
    <View style={[{ borderRadius: 20, backgroundColor: night && !above ? c.bg : c.card, paddingVertical: 10, paddingHorizontal: 16 }, above && { flex: 1 }]}>
      <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={title}><Display size={27} style={{ textAlign: align }}>{title}</Display></View>
      <View accessible accessibilityLabel={spoken} style={{ marginTop: 7 }}>
        <Display size={21} line={1.15} spacing={0} style={{ textAlign: align }}>{distance}</Display>
        {under !== '' && <Body style={{ textAlign: align }}>{under}</Body>}
      </View>
      {line !== '' && (
        <View style={{ marginTop: 8, marginBottom: 2, paddingTop: 8, borderTopWidth: 2, borderColor: c.soft, alignItems: above ? 'flex-start' : 'flex-end' }}>
          <Body weight={700} line={1.2} style={{ textAlign: align, maxWidth: above ? undefined : 11 * tokens.size.body * body }}>{line}</Body>
        </View>
      )}
    </View>
  );
  const cross = (
    <Tap onPress={close} accessibilityLabel="Close" style={{ width: tokens.height.tap, height: tokens.height.tap, borderRadius: 22, backgroundColor: c.main, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M5 5L19 19M19 5L5 19" fill="none" stroke={c.maint} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Tap>
  );
  const map = { t: still, km: left, from: left, to: left, rome: view.balance.rome, fog, shoes, bare: true, width, stacked: above };
  const top = insets.top + 4;
  return (
    <Animated.View accessibilityViewIsModal onAccessibilityEscape={close} needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }, fading]}>
      {above ? (
        <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10, paddingTop: top, paddingHorizontal: tokens.space.sideStacked, paddingBottom: 10 }}>
            {words}
            {cross}
          </View>
          <View style={{ flexGrow: 1, minHeight: shortest(width) }} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}>
            {room > 0 && <View style={{ position: 'absolute' }}><RoadMap {...map} height={room} /></View>}
          </View>
        </ScrollView>
      ) : (
        <>
          <RoadMap {...map} height={height} />
          <View style={{ position: 'absolute', right: 16, top }}>{words}</View>
          <View style={{ position: 'absolute', left: 16, top }}>{cross}</View>
        </>
      )}
    </Animated.View>
  );
}

/** Goes around a page that has the bar. */
export function WithMap({ view, children }: { view: Seen['view']; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const gone = useCallback(() => setOpen(false), []);
  const map = useMemo(() => ({ open, show: () => setOpen(true) }), [open]);
  return (
    <MapContext value={map}>
      <View style={{ flex: 1 }} accessibilityElementsHidden={open} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}>{children}</View>
      {open && <OpenMap view={view} gone={gone} />}
    </MapContext>
  );
}
