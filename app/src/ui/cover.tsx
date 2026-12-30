import { useEffect, useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, View, type ViewStyle } from 'react-native';

import { tokens, NightContext, useColours, useLayout } from '@/theme';
import type { useHolding } from '@/use-holding';

import { Button, CoverSole } from './controls';
import { Body, Small } from './text';

type Props = { label: string; holding: ReturnType<typeof useHolding>; children: ReactNode };

type GreenButton = ComponentRef<typeof View>;
/** When a cover shuts, a screen reader goes back to its green button. */
function useReturnTo(open: boolean) {
  const button = useRef<GreenButton>(null);
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !open && button.current) AccessibilityInfo.sendAccessibilityEvent(button.current, 'focus');
    was.current = open;
  }, [open]);
  return button;
}

function CoverButton({ label, holding, ref }: Omit<Props, 'children'> & { ref: Ref<GreenButton> }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <View
      ref={ref}
      {...holding.touch}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}. Hold, or tap twice`}
      accessibilityState={{ expanded: holding.open }}
      style={{ minHeight: tokens.height.button, borderRadius: tokens.radius.button, backgroundColor: holding.pressed ? c.mine2 : c.mine, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 16 }}>
      {!stacked && <View style={{ width: 24, alignItems: 'center' }}><CoverSole /></View>}
      <View style={{ flex: 1 }}>
        <Body weight={500} line={1.15} colour={c.white} center style={{ fontFamily: 'Figtree-Bold' }}>{label}</Body>
        <Small line={1.2} colour={c.white} center>Hold, or tap twice</Small>
      </View>
      {!stacked && <View style={{ width: 24 }} />}
    </View>
  );
}

/** Shows its panel above the button while you hold. What's inside doesn't exist until then, not even for a screen reader. */
export function PeekCover({ label, holding, children }: Props) {
  const c = useColours();
  const { stacked } = useLayout();
  const button = useReturnTo(holding.open);
  const place: ViewStyle = stacked ? { marginTop: 11 } : { position: 'absolute', left: 0, right: 0, bottom: '100%', marginBottom: 8 };
  return (
    <View style={{ zIndex: 6 }}>
      <CoverButton ref={button} label={label} holding={holding} />
      {holding.open && (
        // White by day and by night.
        <NightContext value={false}>
          <View style={[{ backgroundColor: c.white, borderRadius: tokens.radius.card + 3, borderWidth: 3, borderColor: c.mine, paddingVertical: 14, paddingHorizontal: 16, gap: 7 }, place]}>{children}</View>
        </NightContext>
      )}
    </View>
  );
}

/** Replaces the button with its panel until Hide, 15 seconds without a touch, or leaving. */
export function StayCover({ label, holding, children }: Props) {
  const c = useColours();
  const button = useReturnTo(holding.open);
  if (!holding.open) return <CoverButton ref={button} label={label} holding={holding} />;
  return (
    <View onTouchStart={holding.touched} style={{ backgroundColor: c.card, borderRadius: tokens.radius.card, paddingTop: 16, paddingHorizontal: 14, paddingBottom: 12, gap: 7 }}>
      {children}
      <Button label="Hide" second onPress={holding.close} />
    </View>
  );
}
