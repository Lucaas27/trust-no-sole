import { AccessibilityInfo } from 'react-native';

// Kept up to date from the moment the app opens, so a clip knows at once which version to play.
const now = { reduced: false, reader: false };
AccessibilityInfo.isReduceMotionEnabled().then((on) => (now.reduced = on)).catch(() => {});
AccessibilityInfo.isScreenReaderEnabled().then((on) => (now.reader = on)).catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => (now.reduced = on));
AccessibilityInfo.addEventListener('screenReaderChanged', (on) => (now.reader = on));

/** Reduced motion is on, or a screen reader. Both get still pictures in place of clips. */
export const isCalm = () => now.reduced || now.reader;
export const hasReader = () => now.reader;
