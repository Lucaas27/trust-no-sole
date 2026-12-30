import { use, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, ScrollView, View, type ViewStyle } from 'react-native';

import { tokens, NightContext, useColours, useLayout } from '@/theme';
import type { useHolding } from '@/use-holding';

import { Button, CoverSole } from './controls';
import { TrackerEnd, trackerSpoken, useTrackerBeside, type Line } from './errand';
import { FootReach } from './page';
import { Body, Small } from './text';

/** `errand` is what the button's end says about errands. `short` is for a phone with little height. */
type Props = { label: string; holding: ReturnType<typeof useHolding>; children: ReactNode; errand?: Line; short?: boolean };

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

/** `narrow` is for a button that shares its row. */
function CoverButton({ label, holding, errand = null, narrow, short, ref }: Omit<Props, 'children'> & { narrow?: boolean; ref: Ref<GreenButton> }) {
  const c = useColours();
  const { stacked, small } = useLayout();
  const beside = useTrackerBeside();
  // On the smallest phones the errand needs the sole's room, and so does a button beside it.
  const sole = !stacked && !narrow && !(small && errand);
  return (
    <View
      ref={ref}
      {...holding.touch}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}. Hold, or tap twice${errand ? `.${trackerSpoken(errand)}` : ''}`}
      accessibilityState={{ expanded: holding.open }}
      style={{ flexGrow: narrow ? 1 : undefined, minHeight: short ? tokens.height.dock : tokens.height.button, borderRadius: tokens.radius.button, backgroundColor: holding.pressed ? c.mine2 : c.mine, flexDirection: beside || !errand ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: beside ? 8 : 0, paddingVertical: short ? 3 : 6, paddingHorizontal: small ? 12 : narrow ? 14 : 16 }}>
      {sole && <View style={{ width: 24, alignItems: 'center' }}><CoverSole /></View>}
      <View style={{ flex: beside || !errand ? 1 : undefined }}>
        <Body weight={500} line={1.15} colour={c.white} center style={{ fontFamily: 'Figtree-Bold' }}>{label}</Body>
        <Small line={1.2} colour={c.white} center>Hold, or tap twice</Small>
      </View>
      {errand ? <TrackerEnd line={errand} colour={c.white} edge="#FFFFFF66" hug={narrow} /> : sole && <View style={{ width: 24 }} />}
    </View>
  );
}

/** Between the button and its panel, and above the panel. */
const GAP = 8;
const CLOSED = { room: 0, tall: 0 };

/**
 * Shows its panel above the button while you hold. What's inside doesn't exist until then, not even for a screen reader.
 * A panel that is too tall for the space above scrolls, once a double tap has left it open.
 * `foot` stays in place under a panel that scrolls.
 * `beside` is a small button that shares the row. The panel is as wide as both. At stacked sizes it goes above the green one.
 */
export function PeekCover({ label, holding, children, errand, foot, beside, short }: Props & { foot?: ReactNode; beside?: ReactNode }) {
  const c = useColours();
  const { stacked, insets } = useLayout();
  const button = useReturnTo(holding.open);
  const { open } = holding;
  // Where the button is. Android only scrolls what is inside its parents, so they reach up over the panel while it's open.
  const [{ room, tall }, setButton] = useState(CLOSED);
  const reach = use(FootReach);
  const over = open && !stacked;
  useLayoutEffect(() => {
    const at = over ? button.current?.getBoundingClientRect?.() : undefined;
    if (!at) return;
    const now = Math.max(0, Math.floor(at.top - insets.top));
    setButton({ room: now, tall: at.height });
    reach(now);
    return () => {
      setButton(CLOSED);
      reach(0);
    };
  }, [over, button, insets.top, reach]);
  const place: ViewStyle = stacked ? { marginTop: 11 } : { position: 'absolute', left: 0, right: 0, bottom: room ? tall + GAP : '100%', maxHeight: room ? room - 2 * GAP : undefined };
  return (
    <View pointerEvents="box-none" style={[{ zIndex: 6 }, room > 0 && { marginTop: -room, paddingTop: room }]}>
      {beside ? (
        <View pointerEvents="box-none" style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? tokens.space.list : tokens.space.pair }}>
          <View>{beside}</View>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: stacked ? 'auto' : 0 }}><CoverButton ref={button} label={label} holding={holding} errand={errand} narrow short={short} /></View>
        </View>
      ) : <CoverButton ref={button} label={label} holding={holding} errand={errand} short={short} />}
      {open && (
        // White by day and by night.
        <NightContext value={false}>
          <View onTouchStart={holding.touched} style={[{ backgroundColor: c.white, borderRadius: tokens.radius.card + 3, borderWidth: 3, borderColor: c.mine, overflow: 'hidden' }, place]}>
            {stacked ? <View style={INSIDE}>{children}</View> : <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={INSIDE} alwaysBounceVertical={false} nestedScrollEnabled persistentScrollbar>{children}</ScrollView>}
            {foot && <Foot>{foot}</Foot>}
          </View>
        </NightContext>
      )}
    </View>
  );
}
const INSIDE: ViewStyle = { paddingVertical: 14, paddingHorizontal: 16, gap: 7 };
/** On its own, so that its line has the white panel's colour at night too. */
function Foot({ children }: { children: ReactNode }) {
  const c = useColours();
  return <View style={{ borderTopWidth: 2, borderColor: c.soft, paddingTop: 10, paddingBottom: 12, paddingHorizontal: 16 }}>{children}</View>;
}

/** Replaces the button with its panel until Hide, 15 seconds without a touch, or leaving. */
export function StayCover({ label, holding, children, short }: Omit<Props, 'errand'>) {
  const c = useColours();
  const button = useReturnTo(holding.open);
  if (!holding.open) return <CoverButton ref={button} label={label} holding={holding} short={short} />;
  return (
    <View onTouchStart={holding.touched} style={{ backgroundColor: c.card, borderRadius: tokens.radius.card, paddingTop: 16, paddingHorizontal: 14, paddingBottom: 12, gap: 7 }}>
      {children}
      <Button label="Hide" second onPress={holding.close} />
    </View>
  );
}
