import { useLocalSearchParams } from 'expo-router';

import { Day } from '@/screens/day';
import { Headline } from '@/screens/headline';
import { Role } from '@/screens/role';
import { Turn } from '@/screens/turn';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

const SCREENS = { day: Day, turn: Turn, headline: Headline, role: Role };

export default function Sample() {
  const { id, night } = useLocalSearchParams<{ id: keyof typeof SCREENS; night?: string }>();
  const Screen = SCREENS[id] ?? Day;
  return (
    <NightContext value={night === '1'}>
      <StatusBar night={night === '1'} />
      <Screen />
    </NightContext>
  );
}
