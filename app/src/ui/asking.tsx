import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref, type RefObject } from 'react';
import { AccessibilityInfo, Platform, View, type ScrollView, type TextInput } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { hasReader, isCalm } from '@/clips/calm';
import { tokens, useColours, useLayout } from '@/theme';
import { ASKS } from '@/words/words';

import { scrollFor } from './into-view';
import { FOOT_FADE } from './page';
import { Body } from './text';

// The main button was pressed too early: what's missing gets a frame with the message inside.
// A day's Done is pale until its own answers are all there. Nothing else is greyed out, because that could give a secret away.

export type Asked = keyof typeof ASKS;

/** How far the frame reaches out over the page's side margins, and how thick its line is. */
const [OUT, LINE] = [10, 3.5];
/** From the message to the faces. Their antennas stick out above them. */
const ABOVE_FACES = 14;
/** The "!" beside ordinary text. */
const MARK = 18;

/** What's missing, in bold. The "!" shows that it isn't a second heading. It stays beside the first line. */
function Missing({ children }: { children: string }) {
  const c = useColours();
  const { body } = useLayout();
  return (
    <View style={{ flexDirection: 'row', gap: 7 * body }}>
      <View testID="mark" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: MARK * body, height: tokens.size.body * tokens.lineHeight.body * body, justifyContent: 'center' }}>
        <Svg width={MARK * body} height={MARK * body} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={12} fill={c.t} />
          <Path d="M12 6V12.800M12 17.800v.01" fill="none" stroke={c.soft} strokeWidth={3.5} strokeLinecap="round" />
        </Svg>
      </View>
      <Body weight={700} accessibilityLiveRegion="assertive" accessibilityRole="alert" style={{ flexShrink: 1 }}>{children}</Body>
    </View>
  );
}

/** One question with its answers. With a message it gets a frame, and the message is under the title, or above the faces when there's no title. */
export function Group({ title, message, gap, children, ref }: { title?: ReactNode; message: string | null; gap: number; children: ReactNode; ref?: Ref<ComponentRef<typeof View>> }) {
  const c = useColours();
  const asking = message !== null;
  return (
    <View ref={ref} style={[{ gap }, asking && { marginHorizontal: -OUT, padding: OUT - LINE, borderWidth: LINE, borderColor: c.t, borderRadius: 32, backgroundColor: c.soft }]}>
      {(title !== undefined || asking) && (
        <View style={[{ gap: 3 }, asking && { paddingTop: 2, paddingHorizontal: OUT }, title === undefined && { marginBottom: ABOVE_FACES - gap }]}>
          {title}
          {asking && <Missing>{message}</Missing>}
        </View>
      )}
      {children}
    </View>
  );
}

/** `ask` says what's missing: a screen reader hears it, and the page scrolls there. A second press does it again. `answered` takes it away. `field` is for a page that asks for text: a screen reader ends there, and while its keyboard is open the page stays at its end. */
export function useAsking(field?: RefObject<ComponentRef<typeof TextInput> | null>) {
  const { insets, stacked } = useLayout();
  const [asked, setAsked] = useState<{ what: Asked } | null>(null);
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const framed = useRef<ComponentRef<typeof View>>(null);
  /** Scrolls only when `view` is out of sight. */
  const reveal = (view: ComponentRef<typeof View>) => {
    const [mine, all, room] = [view, page.current?.getInnerViewRef(), page.current?.getNativeScrollRef()].map((each) => each?.getBoundingClientRect?.());
    if (!mine || !all || !room) return;
    const y = scrollFor({ top: mine.top - all.top, bottom: mine.bottom - all.top }, { from: insets.top, to: room.height - (stacked || field ? insets.bottom : FOOT_FADE) }, room.top - all.top);
    if (y !== null) page.current?.scrollTo({ y, animated: !isCalm() });
  };
  useEffect(() => {
    if (!asked || !framed.current) return;
    if (field?.current?.isFocused()) page.current?.scrollToEnd();
    else reveal(framed.current);
    // Android reads the message by itself. An iPhone has to be told. Then both go on to what's missing.
    const to = field?.current ?? framed.current;
    const goThere = () => {
      if (hasReader()) AccessibilityInfo.sendAccessibilityEvent(to, 'focus');
    };
    if (Platform.OS !== 'ios') {
      const timer = setTimeout(goThere, READ_MS);
      return () => clearTimeout(timer);
    }
    const heard = AccessibilityInfo.addEventListener('announcementFinished', goThere);
    AccessibilityInfo.announceForAccessibilityWithOptions(ASKS[asked.what], { queue: true });
    return () => heard.remove();
    // Only when the button is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);
  return {
    page,
    reveal,
    ask: (what: Asked) => setAsked({ what }),
    answered: () => setAsked(null),
    /** For the group that asks for this. */
    group: (what: Asked) => (asked?.what === what ? { ref: framed, message: ASKS[what] } : { message: null }),
  };
}
/** About as long as the longest message takes to read. */
const READ_MS = 2000;
