import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AppState, Platform, type GestureResponderEvent } from 'react-native';

import { buzz } from './clips/buzz';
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

/** `holdMs` is how long to hold. `quiet` leaves the vibration to the screen. */
export function useHolding(kind: Kind, { holdMs = HOLD_MS, quiet = false } = {}) {
  const [now, step] = useReducer((state: Holding, next: Move) => move(kind, state, next), CLOSED);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const close = useCallback(() => {
    clearTimeout(timer.current);
    step({ type: 'close' });
  }, []);
  useLeavingApp(close);
  // Leaving the screen shuts it too.
  useFocusEffect(useCallback(() => close, [close]));

  /** Any touch inside an open cover starts its 15 seconds again. */
  const touched = useCallback(() => {
    clearTimeout(idle.current);
    idle.current = setTimeout(close, CLOSE_AFTER_MS);
  }, [close]);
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
