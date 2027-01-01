import { View } from 'react-native';

import { tokens, useColours, useLayout, useNight } from '@/theme';
import type { Lesson } from '@/words/first-game';

import { Body } from './text';

/** The line that teaches the day's new thing in a first game: white by day, and lilac with dark words by night. `snug` is for the busy Headline with a sabotage. */
export function Tip({ lesson, snug }: { lesson: Lesson | null; snug?: boolean }) {
  const c = useColours();
  const night = useNight();
  const { tight } = useLayout();
  if (!lesson) return null;
  const close = tight || snug;
  return (
    <View accessible accessibilityLabel={`${lesson.bold} ${lesson.text}`} style={{ backgroundColor: night ? c.lilac : c.card, borderRadius: tokens.radius.card, paddingVertical: close ? 9 : 12, paddingHorizontal: close ? 14 : 16 }}>
      <Body size={tight ? 15 : undefined} line={1.3} colour={c.ink}><Body size={tight ? 15 : undefined} line={1.3} weight={800} colour={c.ink}>{lesson.bold}</Body>{` ${lesson.text}`}</Body>
    </View>
  );
}
