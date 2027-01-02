// The practice mystery's own place on the phone. It never touches the game's save.
import { getRandomValues } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { advance, newPractice, readPractice, type PracticeStep } from './practice';
import { game } from './store';

export const PRACTICE_KEY = 'trust-no-sole-practice';

let practice = readPractice(Storage.getItemSync(PRACTICE_KEY));
const listeners = new Set<() => void>();
const write = (to: typeof practice) => {
  practice = to;
  Storage.setItemSync(PRACTICE_KEY, to ? JSON.stringify(to) : '');
  listeners.forEach((tell) => tell());
};
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

export const usePractice = () => useSyncExternalStore(subscribe, () => practice);
export const practiceStore = {
  start: () => {
    const { player } = game.now();
    if (player) write(newPractice(player, getRandomValues(new Uint32Array(1))[0]!));
  },
  next: (from: PracticeStep, choice?: Parameters<typeof advance>[2]) => {
    if (practice) write(advance(practice, from, choice));
  },
  leave: () => write(null),
};
