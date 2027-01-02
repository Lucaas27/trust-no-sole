import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { isCalm } from '@/clips/calm';
import { GUIDES, type GuideId, type Seen } from '@/game/flow';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { ANSWERED, GUIDE_WORDS } from '@/words/guides';

import { Button } from './controls';
import { COVER_LAYER } from './cover';
import { around, shade, type Lit, type Rect } from './guide-dark';
import { GuideContext, type Guiding, type Joined } from './guide-part';
import { scrollFor } from './into-view';
import { FOOT_FADE } from './page';
import { Body } from './text';

/** How long after a page or an answer its guide comes, so the page is seen first. */
const AFTER_MS = 500;
/** Again once the page has stopped moving. */
const SETTLED_MS = 400;
/** Room around the lit part, more at its sides, and between it and the words. */
const ROOM = 6;
const SIDE_ROOM = 10;
const GAP = 14;

/** Scrolls a lit part into view before the dark comes. */
function reveal({ ref, scroller }: Joined, room: { top: number; bottom: number }) {
  const view = scroller?.current;
  const [mine, all, frame] = [ref.current, view?.getInnerViewRef(), view?.getNativeScrollRef()].map((each) => each?.getBoundingClientRect?.());
  if (!view || !mine || !all || !frame) return;
  const y = scrollFor({ top: mine.top - all.top, bottom: mine.bottom - all.top }, { from: room.top, to: frame.height - room.bottom }, frame.top - all.top);
  if (y !== null) view.scrollTo({ y, animated: false });
}

/** The tutorial's guides over a page: one part is lit and works for real, the rest is dark. */
export function Guides({ game, children }: { game: Seen; children: ReactNode }) {
  if (!game.tutorial) return children;
  return <Guided done={game.guides ?? NONE}>{children}</Guided>;
}
const NONE: readonly GuideId[] = [];

function Guided({ done, children }: { done: readonly GuideId[]; children: ReactNode }) {
  const parts = useRef(new Map<string, Joined>());
  const root = useRef<ComponentRef<typeof View>>(null);
  const [changes, setChanges] = useState(0);
  const join = useCallback((key: string, part: Joined) => {
    parts.current.set(key, part);
    setChanges((n) => n + 1);
    return () => {
      parts.current.delete(key);
      setChanges((n) => n + 1);
    };
  }, []);
  const [candidate, setCandidate] = useState<GuideId | null>(null);
  useEffect(() => {
    const here = new Set([...parts.current.values()].map(({ spot }) => spot));
    setCandidate(GUIDES.find((id) => here.has(id) && !done.includes(id)) ?? null);
  }, [changes, done]);
  const [ready, setReady] = useState<GuideId | null>(null);
  useEffect(() => {
    if (!candidate) return;
    const timer = setTimeout(() => setReady(candidate), AFTER_MS);
    return () => {
      clearTimeout(timer);
      setReady(null);
    };
  }, [candidate]);
  const showing = ready === candidate ? ready : null;

  // Where everything is, measured from this page's own corner.
  const [found, setFound] = useState<Found | null>(null);
  const measure = useCallback(() => {
    root.current?.measureInWindow((left, top, width, height) => {
      const boxes = new Map<string, Box>();
      const all = [...parts.current];
      let waits = all.length;
      for (const [key, { ref, spot, keep, holder }] of all) {
        ref.current?.measureInWindow((x, y, w, h) => {
          boxes.set(key, { x: x - left, y: y - top, width: w, height: h, spot, keep, holder });
          if (--waits === 0) setFound({ width, height, boxes });
        });
      }
    });
  }, []);
  const { width, height, insets, stacked } = useLayout();
  const room = useRef({ top: 0, bottom: 0 });
  useEffect(() => void (room.current = { top: insets.top, bottom: stacked ? insets.bottom : FOOT_FADE }), [insets, stacked]);
  useEffect(() => {
    if (!showing) return;
    const words = GUIDE_WORDS[showing];
    AccessibilityInfo.announceForAccessibilityWithOptions(`${words.bold} ${words.text}`, { queue: true });
    for (const part of parts.current.values()) if (part.spot === showing) reveal(part, room.current);
    const first = setTimeout(measure, 0);
    const second = setTimeout(measure, SETTLED_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
      setFound(null);
    };
  }, [showing, measure, width, height]);

  // A part came or went, as when the notes change tab, so the lit one may be somewhere else now.
  useEffect(() => {
    if (!showing) return;
    const first = setTimeout(measure, 0);
    const second = setTimeout(measure, SETTLED_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [changes, showing, measure]);

  const finish = useCallback((id: GuideId) => store.guided(id), []);
  const colours = useColours();
  const [card, setCard] = useState<{ id: GuideId; tall: number } | null>(null);
  const tall = card && card.id === showing ? card.tall : 0;
  const onTall = useCallback((tall: number) => showing && setCard({ id: showing, tall }), [showing]);
  // A lit part too tall to leave room for the words: they stay at the bottom, and the page stops above them.
  const [squeezed, setSqueezed] = useState<GuideId | null>(null);
  const squeeze = showing !== null && squeezed === showing;
  const layout = useLayers(showing, found, tall, squeeze);
  if (layout.over && tall && !squeeze) setSqueezed(showing);
  const below = squeeze ? tall + GAP + Math.max(insets.bottom, 12) : 0;
  useEffect(() => {
    if (!showing || !below) return;
    // The page is shorter now, so the lit part can be scrolled up above the words.
    const first = setTimeout(() => {
      for (const part of parts.current.values()) if (part.spot === showing) reveal(part, { top: insets.top, bottom: 0 });
      measure();
    }, 0);
    const second = setTimeout(measure, SETTLED_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [showing, below, insets.top, measure]);
  const cutKeys = layout.cut.join();
  const cut = useMemo(() => new Set(cutKeys ? cutKeys.split(',') : []), [cutKeys]);
  const moved = useCallback(() => {
    if (showing) measure();
  }, [showing, measure]);
  const guiding = useMemo<Guiding>(() => ({ showing, cut, join, finish, moved }), [showing, cut, join, finish, moved]);

  return (
    <View ref={root} collapsable={false} style={below ? { flex: 1, backgroundColor: colours.bg } : { flex: 1 }}>
      <View style={below ? { flex: 1, marginBottom: below } : { flex: 1 }}>
        <GuideContext value={guiding}>{children}</GuideContext>
      </View>
      {showing && <Layer id={showing} layout={layout} onTall={onTall} onNext={() => finish(showing)} />}
    </View>
  );
}

type Box = Rect & { spot?: GuideId; keep?: boolean; holder?: boolean };
type Found = { width: number; height: number; boxes: ReadonlyMap<string, Box> };
type Layout = { holes: readonly Rect[]; dark: readonly Rect[]; shape: string; top: number | null; cut: readonly string[]; over: boolean };

/** Where the dark and the words go. Nothing is dark until the lit part has been found. */
function useLayers(showing: GuideId | null, found: Found | null, tall: number, squeeze: boolean): Layout {
  const { insets } = useLayout();
  const none: Layout = { holes: [], dark: [], shape: '', top: null, cut: [], over: false };
  if (!showing || !found) return none;
  const lit: Rect[] = [];
  const kept: Rect[] = [];
  for (const box of found.boxes.values()) {
    const { spot, keep } = box;
    if (spot === showing) lit.push({ x: box.x - SIDE_ROOM, y: box.y - ROOM, width: box.width + 2 * SIDE_ROOM, height: box.height + 2 * ROOM });
    else if (keep) kept.push(box);
  }
  if (!lit.length) return none;
  const first = Math.min(...lit.map(({ y }) => y));
  const last = Math.max(...lit.map(({ y, height }) => y + height));
  const bottom = found.height - Math.max(insets.bottom, 8);
  // Under the lit part, or over it, and never over the way back. With room for neither, at the bottom.
  const back = Math.max(insets.top, ...kept.map(({ y, height }) => y + height));
  const under = !squeeze && last + GAP + tall <= bottom;
  const above = !squeeze && !under && first - GAP - tall >= back;
  const top = under ? last + GAP : above ? first - GAP - tall : bottom - tall;
  // Then the light ends where the page does, above the words.
  const holes = squeeze ? lit.map((one) => ({ ...one, height: Math.max(0, Math.min(one.height, top - ROOM - one.y)) })) : lit;
  const words = { x: 0, y: squeeze ? top - GAP : top, width: found.width, height: squeeze ? tall + GAP : tall };
  const cut = [...found.boxes].filter(([, box]) => box.spot !== showing && !box.keep && !box.holder && halved(box, words)).map(([key]) => key);
  // The way back and Home get a round one.
  const round: Lit[] = [...holes.map((one) => ({ ...one, radius: tokens.radius.card })), ...kept.map((one) => ({ ...one, radius: Math.min(one.width, one.height) / 2 }))];
  return { holes, dark: around(found, [...holes, ...kept]), shape: shade(found, round), top, cut, over: !under && !above };
}
/** Part of it shows above or below the words, and part of it is under them. */
const halved = (a: Rect, b: Rect) => a.height > 0 && a.y < b.y + b.height && b.y < a.y + a.height && (a.y < b.y || a.y + a.height > b.y + b.height);

function Layer({ id, layout: { holes, dark, shape, top }, onTall, onNext }: { id: GuideId; layout: Layout; onTall: (tall: number) => void; onNext: () => void }) {
  const c = useColours();
  const night = useNight();
  const { side, insets, tight } = useLayout();
  const { bold, text } = GUIDE_WORDS[id];
  const hole = holes[0];
  const under = hole !== undefined && top !== null && top > hole.y;
  const card = night ? c.lilac : c.card;
  const point = hole && <View style={{ position: 'absolute', left: Math.min(Math.max(hole.x + hole.width / 2 - side - 8, 16), hole.width), [under ? 'top' : 'bottom']: -7, width: 14, height: 14, backgroundColor: card, transform: [{ rotate: '45deg' }] }} />;
  return (
    <Animated.View entering={isCalm() ? undefined : FadeIn.duration(200)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: COVER_LAYER + 1 }]}>
      {dark.map((one, i) => (
        <View key={i} onStartShouldSetResponder={() => true} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: one.x, top: one.y, width: one.width, height: one.height }} />
      ))}
      {shape !== '' && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%"><Path d={shape} fill="#000" fillOpacity={night ? 0.72 : 0.6} fillRule="evenodd" /></Svg>
        </View>
      )}
      {holes.map((one, i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left: one.x, top: one.y, width: one.width, height: one.height, borderWidth: 3, borderColor: c.white, borderRadius: tokens.radius.card }} />
      ))}
      <View
        onLayout={(e) => onTall(Math.ceil(e.nativeEvent.layout.height))}
        style={{ position: 'absolute', left: side, right: side, ...(top === null ? { bottom: Math.max(insets.bottom, 12) } : { top }) }}>
        {point}
        <View style={{ backgroundColor: card, borderRadius: tokens.radius.card, paddingVertical: tight ? 9 : 12, paddingHorizontal: tight ? 14 : 16, gap: 9 }}>
          <View accessible accessibilityLabel={`${bold} ${text}`}>
            <Body size={tight ? 15 : undefined} line={1.3} colour={c.ink}><Body size={tight ? 15 : undefined} line={1.3} weight={800} colour={c.ink}>{bold}</Body>{` ${text}`}</Body>
          </View>
          {!ANSWERED.includes(id) && <Button label="Next" short ink onPress={onNext} />}
        </View>
      </View>
    </Animated.View>
  );
}
