import { Shoe } from '@/screens/shoe';
import { NightContext } from '@/theme';
import { StatusBar } from '@/ui/status-bar';

export default function ShoeRoute() {
  return <NightContext value={false}><StatusBar /><Shoe /></NightContext>;
}
