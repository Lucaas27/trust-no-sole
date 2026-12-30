import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { ReduceMotion, useAnimatedReaction, useFrameCallback, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Clip } from './book';
import { buzz } from './buzz';
import { isCalm } from './calm';

/** A slow moment holds the clip back instead of jumping over what it missed. */
const LONGEST_FRAME_MS = 100;
const FADE_MS = 260;

export type Playing = {
  /** Seconds since the clip began. Everything is drawn from this. It stays at the end afterwards. */
  t: SharedValue<number>;
  /** Fades the short version's pictures in. */
  fade: SharedValue<number>;
  on: boolean;
  /** Jumps to the last picture, and silences the rest. */
  skip: () => void;
};

/**
 * Plays a clip once, from when its screen opens. One clock moves the picture and the vibration.
 * `then` runs after it ends or is skipped. If the app was left, it waits until you're back.
 */
export function useClip({ seconds, cues, stills }: Clip, play: boolean, then?: () => void): Playing {
  const [on, setOn] = useState(play);
  const [calm] = useState(isCalm);
  const t = useSharedValue(play ? (calm ? stills[0]!.at : 0) : seconds);
  const fade = useSharedValue(1);

  const end = useCallback(() => {
    t.set(seconds);
    setOn(false);
  }, [seconds, t]);
  const skip = useCallback(() => {
    fade.set(1);
    end();
  }, [end, fade]);

  const clock = useFrameCallback(
    useCallback(({ timeSincePreviousFrame }) => {
      'worklet';
      const before = t.get();
      if (before >= seconds) return;
      const now = Math.min(seconds, before + Math.min(timeSincePreviousFrame ?? 0, LONGEST_FRAME_MS) / 1000);
      t.set(now);
      for (const cue of cues) if (cue.at > before && cue.at <= now) scheduleOnRN(buzz, cue.buzz);
      if (now >= seconds) scheduleOnRN(end);
    }, [cues, end, seconds, t]),
    false,
  );
  useEffect(() => {
    clock.setActive(on && !calm);
  }, [calm, clock, on]);

  // The short version: a few pictures that fade in, with one light tap each.
  useEffect(() => {
    if (!on || !calm) return;
    let timer: ReturnType<typeof setTimeout>;
    const show = (i: number) => {
      const still = stills[i];
      if (!still) return end();
      t.set(still.at);
      fade.set(0);
      fade.set(withTiming(1, { duration: FADE_MS, reduceMotion: ReduceMotion.Never }));
      buzz('light');
      timer = setTimeout(() => show(i + 1), still.hold * 1000);
    };
    show(0);
    return () => clearTimeout(timer);
  }, [calm, end, fade, on, stills, t]);

  // Leaving the app ends it at once.
  const away = useRef(false);
  const next = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    const leave = () => {
      away.current = true;
      skip();
    };
    const back = () => {
      away.current = false;
      next.current?.();
      next.current = undefined;
    };
    const listeners = [AppState.addEventListener('change', (state) => (state === 'active' ? back() : leave()))];
    if (Platform.OS === 'android') listeners.push(AppState.addEventListener('blur', leave), AppState.addEventListener('focus', back));
    return () => listeners.forEach((one) => one.remove());
  }, [skip]);
  const done = useRef(!play);
  useEffect(() => {
    if (on || done.current) return;
    done.current = true;
    if (away.current) next.current = then;
    else then?.();
  }, [on, then]);

  return useMemo(() => ({ t, fade, on, skip }), [t, fade, on, skip]);
}

/** Has the clip reached this moment? For what isn't part of the drawing, such as the clock at the top. */
export function useReached({ t, on }: Playing, seconds: number) {
  const [reached, setReached] = useState(!on);
  useAnimatedReaction(() => t.get() >= seconds, (now, before) => {
    if (now !== before) scheduleOnRN(setReached, now);
  });
  return reached || !on;
}
