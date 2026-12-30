import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

import { BUZZ_MS, type Buzz } from './book';

const { Light, Medium, Heavy, Soft, Rigid } = Haptics.ImpactFeedbackStyle;
const STYLE = { light: Light, medium: Medium, heavy: Heavy, soft: Soft, rigid: Rigid } as const satisfies Record<Buzz, Haptics.ImpactFeedbackStyle>;

/** One vibration. An iPhone has its own five styles. On Android the names are lengths. */
export function buzz(name: Buzz) {
  if (Platform.OS === 'android') Vibration.vibrate(BUZZ_MS[name]);
  else Haptics.impactAsync(STYLE[name]).catch(() => {});
}
