import { createContext, use, useId, useLayoutEffect, useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { View, type ScrollView, type StyleProp, type ViewStyle } from 'react-native';

import type { GuideId } from '@/game/flow';

export type Joined = { spot?: GuideId; keep?: boolean; holder?: boolean; ref: RefObject<ComponentRef<typeof View> | null>; scroller: Scroller | null };
type Scroller = RefObject<ComponentRef<typeof ScrollView> | null>;
export type Guiding = {
  /** The guide on the screen now. */
  showing: GuideId | null;
  /** What the guide's words would cut in half. It's hidden whole. */
  cut: ReadonlySet<string>;
  join: (key: string, part: Joined) => () => void;
  finish: (id: GuideId) => void;
  /** The page moved under the dark. */
  moved: () => void;
};

/** Null outside the tutorial, where a `Part` is only what's in it. */
export const GuideContext = createContext<Guiding | null>(null);
/** The scroller of the page around a part. */
export const ScrollerContext = createContext<Scroller | null>(null);
/** A page's buttons are never lit, unless they say so themselves. */
export const FootContext = createContext(false);

export const useGuide = () => use(GuideContext);

type Props = {
  /** Lit by this guide, while `when` is true. */
  spot?: GuideId;
  when?: boolean;
  /** Always lit: the way back and Home. */
  keep?: boolean;
  /** Has the lit parts of these guides inside it. */
  holds?: readonly GuideId[];
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A part of a page a guide can light. Every other part is dark while a guide shows, and a screen reader passes over it. */
export function Part({ spot, when = true, keep, holds, style, children }: Props) {
  const guide = use(GuideContext);
  const scroller = use(ScrollerContext);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const key = useId();
  const join = guide?.join;
  const lights = when ? spot : undefined;
  const holder = holds !== undefined;
  useLayoutEffect(() => join?.(key, { spot: lights, keep, holder, ref, scroller }), [join, key, lights, keep, holder, scroller]);
  if (!guide) return style ? <View style={style}>{children}</View> : children;
  const { showing, cut } = guide;
  const unlit = showing !== null && !keep && lights !== showing && !holds?.includes(showing);
  return (
    <View ref={ref} collapsable={false} accessibilityElementsHidden={unlit} importantForAccessibility={unlit ? 'no-hide-descendants' : 'auto'} style={[style, cut.has(key) && { opacity: 0 }]}>
      {children}
    </View>
  );
}
