import { Redirect } from 'expo-router';

import { usePractice } from '@/game/practice-store';
import { useSaved } from '@/game/store';
import { PracticeScreen } from '@/screens/practice';

export default function PracticeRoute() {
  const { player } = useSaved();
  const practice = usePractice();
  if (!player || !practice) return <Redirect href="/" />;
  return <PracticeScreen key={practice.at} practice={practice} />;
}
