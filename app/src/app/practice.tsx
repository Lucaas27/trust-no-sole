import { Redirect } from 'expo-router';

import { usePractice } from '@/game/practice-store';
import { useSaved } from '@/game/store';
import { PracticeScreen } from '@/screens/practice';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function PracticeRoute() {
  const { player } = useSaved();
  const practice = usePractice();
  if (!player || !practice) return <Redirect href="/" />;
  const night = practice.at === 'night1' || practice.at === 'news1' || practice.at === 'news2';
  return <NightContext value={night}><StatusBar night={night} /><PracticeScreen key={practice.at} practice={practice} /></NightContext>;
}
