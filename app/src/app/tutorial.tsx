import { Choice } from '@/screens/choice';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function Tutorial() {
  return (
    <NightContext value={false}>
      <StatusBar />
      <Choice />
    </NightContext>
  );
}
