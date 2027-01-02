import { use, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, ScrollView, View, type ViewStyle } from 'react-native';

import { tokens, NightContext, useColours, useLayout } from '@/theme';
import type { useHolding } from '@/use-holding';

import { Button, CoverSole } from './controls';
import { TrackerEnd, trackerSpoken, useTrackerBeside, type Line } from './errand';
import { useMap } from './map-open';
import { Part } from './guide-part';
import { FootReach } from './page';
import { Body, Small } from './text';

/** A green button and its panel lie over the page. A clip over the whole screen has to go above this. */
export const COVER_LAYER = 6;

/** `errand` is what the button's end says about errands. `short` is for a phone with little height. */
type Props = { label: string; holding: ReturnType<typeof useHolding>; children: ReactNode; errand?: Line; short?: boolean };

type GreenButton = ComponentRef<typeof View>;
/** When what a button opened has shut, a screen reader goes back to the button. If the map shut it, the map has the focus now. */
export function useReturnTo(open: boolean) {
  const map = useMap();
  const button = useRef<GreenButton>(null);
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !open && !map.open && button.current) AccessibilityInfo.sendAccessibilityEvent(button.current, 'focus');
    was.current = open;
  }, [open, map.open]);
  return button;
}

function CoverButton({ label, holding, errand = null, short, ref }: Omit<Props, 'children'> & { ref: Ref<GreenButton> }) {
  const c = useColours();
  const { stacked, small } = useLayout();
  const beside = useTrackerBeside();
  // On the smallest phones the errand needs the sole's room.
  const sole = !stacked && !(small && errand);
  return (
    <View
      ref={ref}
      {...holding.touch}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}. Hold, or tap twice${errand ? `.${trackerSpoken(errand)}` : ''}`}
      accessibilityState={{ expanded: holding.open }}
      style={{ minHeight: short ? tokens.height.dock : tokens.height.button, borderRadius: tokens.radius.button, backgroundColor: holding.pressed ? c.mine2 : c.mine, flexDirection: beside || !errand ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: beside ? 8 : 0, paddingVertical: short ? 3 : 6, paddingHorizontal: small ? 12 : 16 }}>
      {sole && <View style={{ width: 24, alignItems: 'center' }}><CoverSole /></View>}
      <View style={{ flex: beside || !errand ? 1 : undefined }}>
        <Body weight={500} line={1.15} colour={c.white} center style={{ fontFamily: 'Figtree-Bold' }}>{label}</Body>
        <Small line={1.2} colour={c.white} center>Hold, or tap twice</Small>
      </View>
      {errand ? <TrackerEnd line={errand} colour={c.white} edge="#FFFFFF66" /> : sole && <View style={{ width: 24 }} />}
    </View>
  );
}

/** Between the button and its panel, and above the panel. */
const GAP = 8;
const CLOSED = { room: 0, tall: 0 };

/**
 * Shows its panel above the button while you hold. What's inside doesn't exist until then, not even for a screen reader.
 * What goes inside is one `Panel`. At stacked sizes it opens under the button.
 */
/** `spot` lets the guide about your notes light the button. */
export function PeekCover({ label, holding, children, errand, short, spot }: Props & { spot?: boolean }) {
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
    <View pointerEvents="box-none" style={[{ zIndex: COVER_LAYER }, room > 0 && { marginTop: -room, paddingTop: room }]}>
      <Part spot={spot ? 'notes' : undefined} when={!open}>
        <CoverButton ref={button} label={label} holding={holding} errand={errand} short={short} />
      </Part>
      {open && (
        // White by day and by night.
        <NightContext value={false}>
          <View onTouchStart={holding.touched} style={[{ backgroundColor: c.white, borderRadius: tokens.radius.card + 3, borderWidth: 3, borderColor: c.mine, overflow: 'hidden' }, place]}>
            {children}
          </View>
        </NightContext>
      )}
    </View>
  );
}

/** The inside of an open `PeekCover`. `atLeast` is how tall the part that scrolls stays. A panel that is too tall for its space scrolls, once a double tap has left it open. `foot` stays in place under it. */
export function Panel({ children, foot, look, atLeast, onHeight }: { children: ReactNode; foot?: ReactNode; look?: ViewStyle; atLeast?: number; onHeight?: (height: number) => void }) {
  const c = useColours();
  const { stacked, tight } = useLayout();
  const inside: ViewStyle = stacked ? { padding: 14, gap: 14, ...look } : { paddingTop: tight ? 8 : 10, paddingHorizontal: tight ? 7 : 10, paddingBottom: 6, ...look };
  return (
    <>
      {stacked ? <View style={inside}>{children}</View> : <ScrollView onLayout={(e) => onHeight?.(e.nativeEvent.layout.height)} style={{ flexGrow: 0, flexShrink: 1, minHeight: atLeast }} contentContainerStyle={inside} alwaysBounceVertical={false} nestedScrollEnabled persistentScrollbar>{children}</ScrollView>}
      {foot && <View style={{ borderTopWidth: 2, borderColor: c.soft, paddingTop: tight ? 7 : 9, paddingBottom: tight ? 8 : 11, paddingHorizontal: stacked ? 14 : 13 }}>{foot}</View>}
    </>
  );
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
