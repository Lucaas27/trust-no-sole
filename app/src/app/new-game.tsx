import { WhichRole } from '@/screens/which-role';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function NewGameRoute() {
  return <NightContext value={false}><StatusBar /><WhichRole /></NightContext>;
}
