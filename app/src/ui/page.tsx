import type { ComponentRef, ReactNode, Ref } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';

import { tokens, useColours, useLayout } from '@/theme';

/** What scrolls, with the buttons at the bottom. `scrollButtons` lets the buttons scroll too. `bar` stays at the top. `onRoom` runs when the space for it changes. `shrinks` is for a page inside a KeyboardAvoidingView. `spills` lets something move out over the buttons. `foot` is the buttons with the space around them. */
export function Page({ bar, children, buttons, foot: under, scrollButtons, scroller, onRoom, shrinks, spills }: { bar?: ReactNode; children: ReactNode; buttons?: ReactNode; foot?: Ref<ComponentRef<typeof View>>; scrollButtons?: boolean; scroller?: Ref<ComponentRef<typeof ScrollView>>; onRoom?: () => void; shrinks?: boolean; spills?: boolean }) {
  const c = useColours();
  const { insets, side, small, stacked } = useLayout();
  const loose = stacked || scrollButtons || buttons === undefined;
  const foot = buttons === undefined ? <View style={{ height: Math.max(insets.bottom, 28) }} /> : (
    <View ref={under} style={{ paddingHorizontal: side, paddingTop: loose ? 22 : 14, paddingBottom: Math.max(insets.bottom, 12), gap: small ? 7 : tokens.space.list, marginTop: loose ? 'auto' : -14, backgroundImage: loose ? undefined : `linear-gradient(to bottom, ${c.bg}00, ${c.bg} 14px)` }}>
      {buttons}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {bar}
      <ScrollView ref={scroller} onLayout={onRoom} onContentSizeChange={onRoom} style={[{ flex: 1 }, spills && { overflow: 'visible', zIndex: 1 }]} contentContainerStyle={{ flexGrow: 1, paddingBottom: loose ? 0 : 14 }} contentInsetAdjustmentBehavior="never" automaticallyAdjustKeyboardInsets={!shrinks} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        {children}
        {loose && foot}
      </ScrollView>
      {!loose && foot}
    </View>
  );
}

/** The page's words, with its side margins. `middle` puts a short page in the middle of the screen. */
export function Content({ children, middle, gap = tokens.space.block, style }: { children: ReactNode; middle?: boolean; gap?: number; style?: StyleProp<ViewStyle> }) {
  const { side } = useLayout();
  return <View style={[{ paddingHorizontal: side, gap }, middle && { flexGrow: 1, justifyContent: 'center' }, style]}>{children}</View>;
}
