import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { AppState, Platform, type GestureResponderEvent } from 'react-native';

import { buzz } from './clips/buzz';
import { useMap } from './ui/map-open';
import { CLOSE_AFTER_MS, CLOSED, HOLD_MS, move, type Holding, type Kind, type Move } from './holding';

/** Runs when the app stops being in front, before the phone takes its picture for the app switcher. */
export function useLeavingApp(leave: () => void) {
  useEffect(() => {
    const listeners = [AppState.addEventListener('change', (state) => state !== 'active' && leave())];
    // Android says this first, also when the notification shade covers the app.
    if (Platform.OS === 'android') listeners.push(AppState.addEventListener('blur', leave));
    return () => listeners.forEach((one) => one.remove());
  }, [leave]);
}

/** `holdMs` is how long to hold. `closeAfterMs` is how long it stays open without a touch. `quiet` leaves the vibration to the screen. `stays` keeps it open with no touch. */
export function useHolding(kind: Kind, { holdMs = HOLD_MS, closeAfterMs = CLOSE_AFTER_MS, quiet = false, stays = false } = {}) {
  const [now, step] = useReducer((state: Holding, next: Move) => move(kind, state, next), CLOSED);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const close = useCallback(() => {
    clearTimeout(timer.current);
    step({ type: 'close' });
  }, []);
  useLeavingApp(close);
  // The map opening over the page shuts it, before the map is seen.
  const map = useMap();
  useLayoutEffect(() => {
    if (map.open) close();
  }, [map.open, close]);
  // Leaving the screen shuts it too.
  useFocusEffect(useCallback(() => close, [close]));

  /** Any touch inside an open cover starts its time again. */
  const touched = useCallback(() => {
    clearTimeout(idle.current);
    if (!stays) idle.current = setTimeout(close, closeAfterMs);
  }, [close, closeAfterMs, stays]);
  useEffect(() => {
    if (now.open === 'kept') touched();
    return () => clearTimeout(idle.current);
  }, [now.open, touched]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // One light tap when it opens, whatever is inside.
  const open = now.open !== 'no';
  useEffect(() => {
    if (open && !quiet) buzz('light');
  }, [open, quiet]);

  const release = (e: GestureResponderEvent) => {
    clearTimeout(timer.current);
    step({ type: 'release', at: e.nativeEvent.timestamp });
  };
  return {
    open,
    /** Left open by a double tap, not only while a finger is on it. */
    kept: now.open === 'kept',
    pressed: now.pressed,
    close,
    touched,
    /** For the view under the finger. A finger that slides off still counts until it lifts. */
    touch: {
      onStartShouldSetResponder: () => true,
      onResponderTerminationRequest: () => false,
      onResponderGrant: (e: GestureResponderEvent) => {
        clearTimeout(timer.current);
        step({ type: 'press', at: e.nativeEvent.timestamp });
        timer.current = setTimeout(() => step({ type: 'held' }), holdMs);
      },
      onResponderRelease: release,
      onResponderTerminate: close,
      // Screen readers can't hold, so their double tap opens it.
      accessibilityActions: [{ name: 'activate' }],
      onAccessibilityAction: () => step({ type: now.open === 'no' ? 'open' : 'close' }),
    },
  };
}

type Cover = Pick<ReturnType<typeof useHolding>, 'open' | 'close'>;
/** Opening one green view shuts the other, before both are ever seen. */
export function useOneOpen({ open: first, close: closeFirst }: Cover, { open: second, close: closeSecond }: Cover) {
  useLayoutEffect(() => {
    if (first) closeSecond();
  }, [first, closeSecond]);
  useLayoutEffect(() => {
    if (second) closeFirst();
  }, [second, closeFirst]);
}
