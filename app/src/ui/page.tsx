import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { tokens, useColours, useLayout } from '@/theme';

/** What scrolls, with the buttons at the bottom. `scrollButtons` lets the buttons scroll too. */
export function Page({ children, buttons, scrollButtons }: { children: ReactNode; buttons: ReactNode; scrollButtons?: boolean }) {
  const c = useColours();
  const { insets, side, small, stacked } = useLayout();
  const loose = stacked || scrollButtons;
  const foot = (
    <View style={{ paddingHorizontal: side, paddingTop: loose ? 22 : 14, paddingBottom: Math.max(insets.bottom, 12), gap: small ? 7 : tokens.space.list, marginTop: loose ? 'auto' : -14, backgroundImage: loose ? undefined : `linear-gradient(to bottom, ${c.bg}00, ${c.bg} 14px)` }}>
      {buttons}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom: loose ? 0 : 14 }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        {children}
        {loose && foot}
      </ScrollView>
      {!loose && foot}
    </View>
  );
}
