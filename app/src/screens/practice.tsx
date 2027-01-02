// The practice mystery, thirteen pages. Every choice is saved before the page changes.
import { pictures, type Mood, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path, Polygon } from 'react-native-svg';

import { buzz } from '@/clips/buzz';
import type { Pair, Practice, Seat, Who } from '@/game/practice';
import { practiceStore } from '@/game/practice-store';
import { tokens, useLayout } from '@/theme';
import { Tap } from '@/ui/controls';
import { Art, Chosen, Confetti, CREAM, FLOOR, GREEN, HUE, INK, LILAC, Mole, NIGHT, Rays, Divider, RomeBar, Shoe, Stood, Town, Unknown, YELLOW, type Place } from '@/ui/practice-art';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display } from '@/ui/text';
import {
  accuseButton, claim, clueRows, happened, nameOf, newsRows, PRACTICE, replies, roadLines, sayButton, says, sawYesterday, shareButton, shoeName, shoeOf, spyButton, talkOpening, verdict, type Part,
} from '@/words/practice';

const home = () => router.dismissTo('/');
const skip = () => {
  home();
  practiceStore.leave();
};
const WHITE = '#FFFFFF';
const SEAT_ROWS: readonly (readonly Seat[])[] = [[0, 1], [2, 3, 4], [5, 6]];

type Props = { practice: Practice };

export function PracticeScreen({ practice }: Props) {
  switch (practice.at) {
    case 'meet': return <Meet practice={practice} />;
    case 'road': return <Road practice={practice} />;
    case 'spy1': return <SpyOne practice={practice} />;
    case 'say1': return <Say practice={practice} />;
    case 'news1': return <News practice={practice} />;
    case 'saw1': return <SawYesterday practice={practice} />;
    case 'talk': return <Talk practice={practice} />;
    case 'replies': return <Replies practice={practice} />;
    case 'gift': return <Gift practice={practice} />;
    case 'spy2': return <SpyTwo practice={practice} />;
    case 'say2': return <Say practice={practice} />;
    case 'news2': return <NewsAgain practice={practice} />;
    case 'saw2': return <SawToday practice={practice} />;
    case 'vote': return <Vote practice={practice} />;
    case 'reveal': return <Reveal practice={practice} />;
  }
}

/** The design's sizes, made narrower on a narrower phone. */
const useScale = () => Math.min(1.12, useLayout().width / 375);

/** A page: what scrolls, its buttons below, and the way out at the top right. `dark`: the top is dark, so the clock is light. */
function Stage({ bg, dark, foot, footBg, children }: { bg: string; dark?: boolean; foot: ReactNode; footBg?: string; children: ReactNode }) {
  const { insets } = useLayout();
  const [scrolled, setScrolled] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar night={dark} />
      <ScrollView onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 0)} scrollEventThrottle={16} contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} alwaysBounceVertical={false} bounces={false}>
        {children}
      </ScrollView>
      <View style={{ backgroundColor: footBg ?? bg, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16), gap: 8 }}>{foot}</View>
      {scrolled && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: bg }} />}
      <Tap onPress={home} accessibilityLabel={PRACTICE.leave} style={{ position: 'absolute', top: insets.top, right: 4, width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={30} height={30} viewBox="0 0 30 30">
          <Path d="M1 15a14 14 0 1 0 28 0a14 14 0 1 0 -28 0Z" fill={INK} opacity={0.55} />
          <Path d="M10 10l10 10M20 10L10 20" stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
        </Svg>
      </Tap>
    </View>
  );
}

const LOOKS = { ink: [INK, WHITE], lilac: [LILAC, INK], white: [WHITE, INK], soft: ['#E3D6FB', INK], pale: ['#7C5C9E', WHITE] } as const;

function Cta({ label, look = 'ink', onPress }: { label: string; look?: keyof typeof LOOKS; onPress: () => void }) {
  const { small } = useLayout();
  const [bg, ink] = LOOKS[look];
  return (
    <Tap onPress={onPress} style={{ minHeight: small ? tokens.height.buttonSmallPhone : tokens.height.button, borderRadius: 27, backgroundColor: bg, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 8 }}>
      <Body weight={700} size={18} line={1.2} colour={ink} center>{label}</Body>
    </Tap>
  );
}

const Next = ({ practice, label = PRACTICE.next, look }: Props & { label?: string; look?: keyof typeof LOOKS }) => <Cta label={label} look={look} onPress={() => practiceStore.next(practice.at)} />;

const Link = ({ label, colour = INK, onPress }: { label: string; colour?: string; onPress: () => void }) => (
  <Tap onPress={onPress} style={{ minHeight: tokens.height.tap, justifyContent: 'center', paddingHorizontal: 18 }}>
    <Body weight={700} line={1.2} colour={colour} center style={{ textDecorationLine: 'underline' }}>{label}</Body>
  </Tap>
);

/** The page's big words. It starts below the clock and keeps clear of the way out. */
function Title({ children, size = 35, colour = INK, left, sub, at }: { children: string; size?: number; colour?: string; left?: boolean; sub?: string; at?: string }) {
  const { insets, stacked } = useLayout();
  // `at` is the word that starts the second line, unless large text is wrapping it anyway.
  const broken = at && !stacked ? children.replace(` ${at}`, `\n${at}`) : children;
  const k = useScale();
  return (
    <View style={{ paddingTop: insets.top + 24, paddingHorizontal: left ? 20 : 30, paddingBottom: 8, gap: 6, paddingRight: 44 }}>
      <Display size={size * Math.min(1, k)} line={1.12} colour={colour} center={!left} style={left ? undefined : { paddingLeft: 14 }} accessibilityRole="header" accessibilityLabel={children}>{broken}</Display>
      {sub !== undefined && <Body weight={600} size={17} line={1.25} colour={colour} center={!left}>{sub}</Body>}
    </View>
  );
}

/** Something a traveller says. It may be false. */
function Bubble({ name, line, size = 22, tail, colour = WHITE, ink = INK, cap }: { name: string; line: string; size?: number; tail?: 'left' | 'right' | 'down'; colour?: string; ink?: string; cap?: number }) {
  const { stacked, body } = useLayout();
  const k = useScale();
  return (
    <View accessible accessibilityLabel={says(name, line)} style={{ backgroundColor: colour, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 15 }}>
      {stacked ? <Body weight={800} size={cap ? 18 * Math.min(1, cap / body) : 18} line={1.25} colour={ink}>{line}</Body> : <Display size={size * k} line={1.17} colour={ink}>{line}</Display>}
      {tail && (
        <Svg width={20} height={20} viewBox="0 0 20 20" style={{ position: 'absolute', ...(tail === 'left' ? { left: -13, bottom: 16 } : tail === 'right' ? { right: -13, bottom: 16 } : { bottom: -13, left: 30 }) }}>
          <Polygon points={tail === 'left' ? '20,0 20,20 0,12' : tail === 'right' ? '0,0 0,20 20,12' : '0,0 20,0 10,19'} fill={colour} />
        </Svg>
      )}
    </View>
  );
}

function Meet({ practice }: Props) {
  const words = PRACTICE.meet;
  // Where each stands. Your shoe is the eighth.
  const places: [Seat | 'you', number, number, number, Mood, boolean?][] = [
    [5, 68, 420, 134, 'suspicious'], [4, 190, 410, 134, 'laughing'], [0, 308, 420, 132, 'suspicious', true], [6, 66, 498, 134, 'suspicious'],
    [2, 188, 494, 130, 'innocent'], [3, 309, 500, 134, 'neutral', true], [1, 118, 574, 138, 'nervous'], ['you', 252, 574, 142, 'neutral'],
  ];
  const id = (who: Seat | 'you') => (who === 'you' ? practice.you : shoeOf(practice, who));
  return (
    <Stage bg="#F4EEFF" foot={<><Next practice={practice} label={words.go} /><Link label={PRACTICE.skip} onPress={skip} /></>}>
      <View style={{ backgroundColor: LILAC }}><Title size={42} at="is">{words.title}</Title></View>
      <Art from={168} to={580} style={{ backgroundColor: LILAC }}>
        {(at) => (
          <>
            <Town i={0} road={392} place={at} />
            <View style={{ position: 'absolute', left: 0, right: 0, top: at.y(392), bottom: 0, backgroundColor: '#F4EEFF' }} />
            {places.map(([who, x, y, size, mood, flip]) => <Stood key={String(who)} id={id(who)} mood={mood} flip={flip} x={at.x(x)} y={at.y(y)} size={size * at.k} />)}
            <View style={{ position: 'absolute', left: at.x(20), bottom: at.h - at.y(288) }}>
              <Bubble name={nameOf(practice, 5)} line={words.notMe} size={16} tail="down" />
            </View>
          </>
        )}
      </Art>
    </Stage>
  );
}

/** Up to three panels, each someone saying something, one side and then the other. */
function Panels({ practice, rows, gap = WHITE, animate, children }: Props & { rows: readonly { seat: Seat; line: string; mood: Mood }[]; gap?: string; animate?: boolean; children?: ReactNode }) {
  const foot = WHITE;
  const { insets, stacked, height } = useLayout();
  const k = useScale();
  const size = Math.min(160 * k, (height - insets.top - 230) / rows.length);
  return (
    <View style={{ flexGrow: 1, backgroundColor: foot }}>
      {rows.map((row, i) => {
        const right = i % 2 === 1;
        const id = shoeOf(practice, row.seat);
        return (
          <Animated.View key={i} entering={animate ? FadeInDown.delay(i * 220).duration(260) : undefined} style={{ flexGrow: 1, minHeight: size + 28 + (i === 0 ? insets.top : 0), paddingTop: i === 0 ? insets.top + 30 : 16, paddingBottom: 12, backgroundColor: HUE[id] }}>
            <Divider above={i === 0 ? undefined : HUE[shoeOf(practice, rows[i - 1]!.seat)]} line={gap} below={i === rows.length - 1 ? foot : undefined} />
            <View style={{ flexGrow: 1, flexDirection: stacked ? 'column' : right ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, gap: 10 }}>
              <Shoe id={id} mood={row.mood} size={size} flip={right} />
              <View style={stacked ? { alignSelf: 'stretch' } : { flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
                <Bubble name={nameOf(practice, row.seat)} line={row.line} size={rows.length === 2 ? 22 : 19} tail={stacked ? undefined : right ? 'right' : 'left'} />
              </View>
            </View>
          </Animated.View>
        );
      })}
      {children}
    </View>
  );
}

/** How each looks as they talk on the road: their own way, whatever their part. */
const ROAD_MOOD: Record<ShoeId, Mood> = { pip: 'nervous', magda: 'innocent', stan: 'neutral', juno: 'suspicious', bramble: 'suspicious', otto: 'laughing', duchess: 'suspicious', rufus: 'innocent' };

function Road({ practice }: Props) {
  return (
    <Stage bg={WHITE} foot={<><Next practice={practice} label={PRACTICE.meet.choose} /><Link label={PRACTICE.skip} onPress={skip} /></>}>
      <Panels practice={practice} animate rows={roadLines(practice).map((one) => ({ ...one, mood: ROAD_MOOD[shoeOf(practice, one.seat)] }))} />
    </Stage>
  );
}

/** How each stands on the choosing pages, and how big. */
const WALL: Record<ShoeId, { mood: Mood; size: number }> = {
  juno: { mood: 'neutral', size: 142 }, otto: { mood: 'suspicious', size: 150 }, magda: { mood: 'innocent', size: 122 }, stan: { mood: 'neutral', size: 120 },
  pip: { mood: 'laughing', size: 114 }, bramble: { mood: 'neutral', size: 132 }, duchess: { mood: 'suspicious', size: 146 }, rufus: { mood: 'neutral', size: 130 },
};

/** The seven as slanted panels, edge to edge. Each is a button. At `night` the ones not chosen are dark, with a floor under their soles. */
function Wall({ practice, chosen, many, night, onChoose }: Props & { chosen: readonly Seat[]; many?: boolean; night?: boolean; onChoose: (seat: Seat) => void }) {
  const { width, height, insets, body, stacked } = useLayout();
  const k = width / 375;
  const h = stacked ? Math.max(138, 62 + 56 * body) : Math.max(112, Math.min(190 * k, (height - insets.top - insets.bottom - 192) / 3));
  return (
    <View accessibilityRole={many ? undefined : 'radiogroup'} style={{ flexGrow: 1 }}>
      {SEAT_ROWS.map((row, r) => {
        const w = width / row.length;
        const slant = r % 2 ? -9 : 9;
        return (
          <View key={r} style={{ flexDirection: 'row', height: h }}>
            {row.map((seat, i) => {
              const id = shoeOf(practice, seat);
              const on = chosen.includes(seat);
              const lit = !night || on;
              // The panel's corners, in its own picture, which is 20 wider than its place on each side.
              const [left, right] = [20 - (i === 0 ? 20 : 0), 20 + w + (i === row.length - 1 ? 20 : 0)];
              const [a, b] = [i === 0 ? 0 : slant, i === row.length - 1 ? 0 : slant];
              const edge = (side: 'left' | 'right', y: number, inset = 2.5) => (side === 'left' ? left + a - (2 * a * y) / h + inset : right + b - (2 * b * y) / h - inset);
              const shape = (top: number, bottom: number, inset?: number) => `${edge('left', top, inset)},${top} ${edge('right', top, inset)},${top} ${edge('right', bottom, inset)},${bottom} ${edge('left', bottom, inset)},${bottom}`;
              const size = Math.min(WALL[id].size * Math.min(1.12, k), (h - 14) / 0.86);
              return (
                <Tap key={seat} accessibilityRole={many ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }} accessibilityLabel={nameOf(practice, seat)} onPress={() => onChoose(seat)} style={{ width: w, height: h }}>
                  <Svg width={w + 40} height={h} style={{ position: 'absolute', left: -20 }}>
                    <Polygon points={shape(2.5, h - 2.5)} fill={lit ? HUE[id] : ['#4A1D61', '#56276F'][(r + i) % 2]} />
                    {on && <Path d={`M${20 + w / 2 - 56} ${h / 2 + 6}a56 56 0 1 0 112 0a56 56 0 1 0 -112 0Z`} fill={WHITE} opacity={0.45} />}
                    {!lit && <Polygon points={shape(h - h * 0.3, h - 2.5)} fill={FLOOR} />}
                    {on && <Polygon points={shape(6, h - 6, 7)} fill="none" stroke={WHITE} strokeWidth={5} strokeLinejoin="round" />}
                  </Svg>
                  <Shoe id={id} mood={on ? 'nervous' : WALL[id].mood} size={size} style={{ position: 'absolute', left: (w - size) / 2, bottom: 10 - size * 0.117 }} />
                  <View style={{ position: 'absolute', left: 13 + (i === 0 ? 0 : Math.max(0, slant) + 3), top: 9 }}><Body weight={800} size={stacked && row.length === 3 ? Math.min(tokens.size.body, 30 / body) : tokens.size.body} line={1.1} colour={lit ? INK : WHITE}>{nameOf(practice, seat)}</Body></View>
                  {on && <View style={{ position: 'absolute', right: 10, top: 9 }}><Chosen size={24} /></View>}
                </Tap>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

/** The top of a page where you spy: the night's town, and what to do. */
function Dusk({ town, title, sub, size, at: word }: { town: number; title: string; sub?: string; size: number; at?: string }) {
  const { insets, width } = useLayout();
  const at: Place = { w: width, h: 0, k: width / 375, x: (x) => (x * width) / 375, y: () => 0 };
  return (
    <View style={{ backgroundColor: NIGHT, overflow: 'hidden', minHeight: insets.top + 108 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -30, height: 30 }}><Town i={town} night road={0} place={{ ...at, y: () => 30 }} /></View>
      <Title left size={size} colour={WHITE} sub={sub} at={word}>{title}</Title>
    </View>
  );
}

function SpyOne({ practice }: Props) {
  const [chosen, setChosen] = useState<Seat | null>(null);
  const press = () => {
    if (chosen === null) return;
    practiceStore.next('spy1', chosen);
    buzz('heavy');
  };
  return (
    <Stage bg={NIGHT} dark foot={<Cta label={chosen === null ? PRACTICE.spy.chooseOne : spyButton([nameOf(practice, chosen)])} look={chosen === null ? 'pale' : 'lilac'} onPress={press} />}>
      <Dusk town={1} title={PRACTICE.spy.one} size={29} at="spy" />
      <Wall practice={practice} night chosen={chosen === null ? [] : [chosen]} onChoose={setChosen} />
    </Stage>
  );
}

function SpyTwo({ practice }: Props) {
  const [chosen, setChosen] = useState<readonly Seat[]>([]);
  // A third choice takes the place of the first.
  const choose = (seat: Seat) => setChosen((now) => (now.includes(seat) ? now.filter((one) => one !== seat) : [...now, seat].slice(-2)));
  const press = () => {
    if (chosen.length < 2) return;
    practiceStore.next('spy2', [chosen[0]!, chosen[1]!] as Pair);
    buzz('heavy');
  };
  return (
    <Stage bg={NIGHT} dark foot={<Cta label={chosen.length < 2 ? PRACTICE.spy.chooseTwo : spyButton(chosen.map((seat) => nameOf(practice, seat)))} look={chosen.length < 2 ? 'pale' : 'lilac'} onPress={press} />}>
      <Dusk town={2} title={PRACTICE.spy.two} sub={PRACTICE.spy.gift} size={29} />
      <Wall practice={practice} many night chosen={chosen} onChoose={choose} />
    </Stage>
  );
}

/** What you'll tell them, on either day. */
function Say({ practice }: Props) {
  const words = PRACTICE.say;
  const [kept, setKept] = useState<boolean | null>(null);
  const press = () => {
    if (kept === null) return;
    practiceStore.next(practice.at, kept);
    buzz('medium');
  };
  const choice = (value: boolean, label: string) => {
    const on = kept === value;
    const [bg, ink] = value ? ['#56276F', WHITE] : [LILAC, INK];
    return (
      <Tap accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setKept(value)} accessibilityLabel={label} style={{ alignSelf: value ? 'flex-end' : 'flex-start', minHeight: tokens.height.tap, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: bg, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 18, borderWidth: 4, borderColor: on ? WHITE : bg }}>
        <Display size={23} colour={ink} style={{ flexShrink: 1 }}>{label}</Display>
        {on && <Chosen />}
        <Svg width={22} height={18} style={{ position: 'absolute', bottom: -17, ...(value ? { right: 44 } : { left: 44 }) }}>
          <Polygon points="0,0 22,0 16,17" fill={on ? WHITE : bg} />
        </Svg>
      </Tap>
    );
  };
  return (
    <Stage bg={NIGHT} dark footBg="#8A68B5" foot={<Cta label={kept === null ? words.choose : sayButton(kept)} look={kept === null ? 'pale' : 'lilac'} onPress={press} />}>
      <Title colour={WHITE} sub={words.note}>{words.ask}</Title>
      <View accessibilityRole="radiogroup" style={{ paddingHorizontal: 20, paddingTop: 10, gap: 18 }}>
        {choice(false, words.stopped)}
        {choice(true, words.kept)}
      </View>
      <Art from={325} to={570}>
        {(at) => (
          <>
            <Town i={practice.at === 'say1' ? 1 : 2} night road={470} place={at} left={-70} width={520} />
            <Stood id={practice.you} x={at.x(187)} y={at.y(552)} size={220 * at.k} />
          </>
        )}
      </Art>
    </Stage>
  );
}

/** The Headline's two numbers: never who. */
function Numbers({ practice, day, height }: Props & { day: 0 | 1; height: number }) {
  const n = newsRows(practice)[day]!.counted;
  const [stoppedCount, liedCount] = n.match(/\d+/g)!;
  const block = (count: string, word: string, bg: string, left: boolean) => (
    <View style={{ flex: 1, minHeight: height, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: left ? 0 : -14, right: left ? -14 : 0 }}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Polygon points={left ? '0,0 100,0 87,100 0,100' : '13,0 100,0 100,100 0,100'} fill={bg} />
        </Svg>
      </View>
      <Display size={height * 0.46} line={1.1}>{count}</Display>
      <Body weight={700} size={19} line={1.2} colour={INK}>{word}</Body>
    </View>
  );
  return (
    <View accessible accessibilityLabel={n} style={{ flexDirection: 'row', backgroundColor: INK }}>
      {block(stoppedCount!, PRACTICE.news.stopped, CREAM, true)}
      {block(liedCount!, PRACTICE.news.lied, YELLOW, false)}
    </View>
  );
}

function News({ practice }: Props) {
  const k = useScale();
  return (
    <Stage bg={INK} dark={false} foot={<Next practice={practice} label={PRACTICE.news.see} look="lilac" />}>
      <View style={{ backgroundColor: LILAC }}><Title>{PRACTICE.news.first}</Title></View>
      <Art from={140} to={424} style={{ backgroundColor: LILAC }}>
        {(at) => (
          <View style={{ position: 'absolute', left: at.x(-34), top: at.y(134) }}>
            <Picture drawing={pictures.bridgeBlownDay} width={443 * at.k} height={290 * at.k} />
          </View>
        )}
      </Art>
      <Numbers practice={practice} day={0} height={140 * k} />
    </Stage>
  );
}

function NewsAgain({ practice }: Props) {
  const words = PRACTICE.news;
  const k = useScale();
  const { height } = useLayout();
  const s = Math.min(112 * k, height * 0.17);
  const pair = (label: string, art: ReactNode) => (
    <View style={{ width: 150 * k, alignItems: 'center' }}>
      {art}
      <Body weight={700} line={1.2} colour={WHITE} center>{label}</Body>
    </View>
  );
  return (
    <Stage bg={GREEN} footBg={GREEN} foot={<Next practice={practice} label={words.see} look="white" />}>
      <View style={{ flexGrow: 1, backgroundColor: LILAC }}>
        <Title>{words.again}</Title>
        <View style={{ flexGrow: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24 }}>
          <Unknown size={s} />
          <Unknown size={s} />
        </View>
      </View>
      <Numbers practice={practice} day={1} height={Math.min(108 * k, height * 0.16)} />
      <View style={{ backgroundColor: GREEN, paddingTop: 12, gap: 4 }}>
        <Body weight={600} line={1.2} colour={WHITE} center>{words.onlyYou}</Body>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
          {pair(PRACTICE.you, <Shoe id={practice.you} size={s} />)}
          {pair(PRACTICE.theMole, <Unknown size={s} colour="#06140F" />)}
        </View>
      </View>
    </Stage>
  );
}

/** A spyhole: a round window on someone at night. */
function Spyhole({ id, mood, size, town, shoe = size * 0.68 }: { id: ShoeId; mood: Mood; size: number; town: number; shoe?: number }) {
  const at: Place = { w: size, h: size, k: size / 333, x: (x) => (x * size) / 333, y: (y) => (y * size) / 333 };
  return (
    <View style={{ width: size + 18, height: size + 18, borderRadius: size, backgroundColor: '#0A5039', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: NIGHT }}>
        <Town i={town} night road={266} place={at} width={430} left={-58} />
        <Stood id={id} mood={mood} x={size / 2} y={size * (shoe > size * 0.7 ? 0.84 : 0.86)} size={shoe} />
      </View>
    </View>
  );
}

function SawYesterday({ practice }: Props) {
  const { width, height, insets, stacked } = useLayout();
  const k = useScale();
  const saw = sawYesterday(practice);
  const size = Math.min(width - 60, (height - insets.top - insets.bottom) * 0.48);
  const tight = stacked && height < 700;
  return (
    <Stage bg={GREEN} dark foot={<Next practice={practice} look="white" />}>
      <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: tight ? 'flex-start' : 'center', gap: tight ? 10 : 14, paddingTop: insets.top + (tight ? 8 : 44), paddingHorizontal: 20 }}>
        <Spyhole id={shoeOf(practice, practice.one!)} mood={saw.stopped ? 'nervous' : 'innocent'} size={tight ? Math.min(size, 250) : size} shoe={size * 0.68} town={1} />
        <Display size={(saw.stopped ? 46 : 38) * Math.min(1, k)} line={1.12} colour={WHITE} center accessibilityRole="header">{saw.title.replace(/ (?=stopped|kept)/, '\n')}</Display>
        <Body weight={600} size={19} line={1.25} colour={WHITE} center>{saw.about}</Body>
        <Body weight={600} size={15} line={1.25} colour={WHITE} center>{PRACTICE.onlyYou}</Body>
      </View>
    </Stage>
  );
}

function SawToday({ practice }: Props) {
  const { width, height, insets, stacked } = useLayout();
  const k = useScale();
  const size = Math.min(width * 0.47, (height - insets.top - insets.bottom - 230) / 2);
  const rows = clueRows(practice).filter((row) => row.day === 'today');
  return (
    <Stage bg={GREEN} dark foot={<Next practice={practice} label={PRACTICE.saw.vote} look="white" />}>
      <Title colour={WHITE} at="saw">{PRACTICE.saw.today}</Title>
      <View style={{ flexGrow: 1, justifyContent: 'center', gap: 18, paddingHorizontal: 12 }}>
        {rows.map((row, i) => (
          <View key={row.seat} accessible accessibilityLabel={row.line.replace(/ today$/, '')} style={{ flexDirection: stacked ? 'column' : i ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Spyhole id={shoeOf(practice, row.seat)} mood={row.stopped ? 'nervous' : 'laughing'} size={size} town={2} />
            <View style={stacked ? undefined : { flex: 1 }}>
              <Display size={26 * Math.min(1, k)} line={1.15} colour={WHITE} center={stacked}>{`${nameOf(practice, row.seat)}\n${row.stopped ? 'stopped' : 'kept going'}`}</Display>
            </View>
          </View>
        ))}
      </View>
    </Stage>
  );
}

function Talk({ practice }: Props) {
  const share = (yes: boolean) => {
    practiceStore.next('talk', yes);
    buzz('medium');
  };
  const [first, second] = talkOpening(practice);
  return (
    <Stage bg={WHITE} foot={<><Cta label={shareButton(practice)} onPress={() => share(true)} /><Cta label={PRACTICE.talk.keep} look="soft" onPress={() => share(false)} /></>}>
      <Panels practice={practice} gap={INK} rows={[{ ...first!, mood: 'innocent' }, { ...second!, mood: 'suspicious' }]} />
    </Stage>
  );
}

function Replies({ practice }: Props) {
  return (
    <Stage bg={WHITE} foot={<Next practice={practice} />}>
      <Panels practice={practice} animate rows={replies(practice)}>
        <View style={{ paddingVertical: 4 }}><Body weight={600} line={1.2} colour={INK} center>{PRACTICE.opinions}</Body></View>
      </Panels>
    </Stage>
  );
}

function Gift({ practice }: Props) {
  const words = PRACTICE.gift;
  const { width, stacked } = useLayout();
  const k = useScale();
  const everyone = (seats: readonly (Seat | 'you')[]) => seats.map((who) => (who === 'you' ? practice.you : shoeOf(practice, who)));
  const back = everyone([5, 2, 6, 1]);
  const front = everyone([3, 0, 'you', 4]);
  const shoe = <Shoe id={practice.you} mood="laughing" size={104 * k} />;
  const journey = (
    <>
      <Art from={140} to={336} style={{ backgroundColor: LILAC }}>
        {(at) => (
          <>
            <Town i={2} road={300} place={at} width={400} left={-12} />
            <View style={{ position: 'absolute', left: 0, right: 0, top: at.y(304), bottom: 0, backgroundColor: CREAM }} />
            {back.map((id, n) => <Stood key={id} id={id} x={at.x(48 + n * 66)} y={at.y(276)} size={74 * at.k} />)}
            {front.map((id, n) => <Stood key={id} id={id} x={at.x(78 + n * 68)} y={at.y(322)} size={78 * at.k} />)}
          </>
        )}
      </Art>
      <View accessible accessibilityRole="image" accessibilityLabel={`${words.here}. ${words.without}. ${words.rome}.`} style={{ backgroundColor: CREAM, paddingBottom: 10, alignItems: 'center' }}>
        <View style={{ alignSelf: 'stretch', paddingLeft: stacked ? 18 : 92 * k, paddingRight: stacked ? 18 : 0 }}><Body weight={700} line={1.2} colour="#9C3F00" center={stacked}>{words.without}</Body></View>
        <RomeBar width={Math.min(width, 420)} />
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18 }}>
          <Body weight={700} line={1.2} colour={INK}>{words.here}</Body>
          <Body weight={700} line={1.2} colour={INK}>{words.rome}</Body>
        </View>
      </View>
    </>
  );
  const gift = (
    <View style={{ backgroundColor: NIGHT, flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 12, paddingBottom: stacked ? 12 : 0 }}>
      {!stacked && shoe}
      <View style={stacked ? { alignSelf: 'stretch' } : { flex: 1 }}>
        <Display size={25 * Math.min(1, k)} line={1.15} colour={WHITE} accessibilityRole="header">{words.two}</Display>
        <Body weight={600} line={1.25} colour={WHITE}>{words.note}</Body>
      </View>
      {stacked && shoe}
    </View>
  );
  return (
    <Stage bg={NIGHT} foot={<Next practice={practice} label={words.choose} look="lilac" />}>
      <View style={{ backgroundColor: LILAC }}><Title size={33}>{words.title}</Title></View>
      {stacked && gift}
      {journey}
      {!stacked && gift}
    </Stage>
  );
}

/** A labelled part of a page of text, on its own colour. */
function Band({ bg, title, colour = INK, children }: { bg: string; title: string; colour?: string; children: ReactNode }) {
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 20, paddingVertical: 12, gap: 8 }}>
      <Display size={20} colour={colour} accessibilityRole="header">{title}</Display>
      {children}
    </View>
  );
}

function Clues({ practice, onClose }: Props & { onClose: () => void }) {
  const words = PRACTICE.clues;
  const said = claim(practice);
  const name = nameOf(practice, said.seat);
  return (
    <Stage bg={LILAC} footBg={LILAC} dark foot={<Cta label={PRACTICE.close} onPress={onClose} />}>
      <View style={{ backgroundColor: GREEN }}><Title left size={31} colour={WHITE}>{words.title}</Title></View>
      <Band bg={GREEN} title={words.saw} colour={WHITE}>
        {clueRows(practice).map((row) => (
          <View key={`${row.day}-${row.seat}`} accessible accessibilityLabel={row.cleared ? `${row.line}. ${words.notMole}` : row.line} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Shoe id={shoeOf(practice, row.seat)} mood={row.stopped ? 'nervous' : 'neutral'} size={56} />
            <View style={{ flex: 1 }}>
              <Body weight={700} line={1.25} colour={WHITE}>{row.line}</Body>
              {row.cleared && <Body weight={800} size={15} line={1.25} colour={YELLOW}>{words.notMole}</Body>}
            </View>
          </View>
        ))}
      </Band>
      <Band bg={CREAM} title={words.news}>
        {newsRows(practice).map((row) => (
          <View key={row.day} accessible accessibilityLabel={`${row.day}: ${row.counted}`} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 }}>
            <Body weight={700} line={1.3} colour={INK} style={{ minWidth: 96 }}>{row.day}</Body>
            <Body weight={700} line={1.3} colour={INK}>{row.counted}</Body>
          </View>
        ))}
      </Band>
      <Band bg={LILAC} title={words.said}>
        <View accessible accessibilityLabel={`${says(name, said.line)} ${words.lie}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Shoe id={shoeOf(practice, said.seat)} mood="nervous" size={80} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ backgroundColor: WHITE, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 14 }}><Body weight={700} line={1.25} colour={INK}>{said.line}</Body></View>
            <Body weight={700} size={15} line={1.25} colour={INK}>{words.lie}</Body>
          </View>
        </View>
      </Band>
    </Stage>
  );
}

function Vote({ practice }: Props) {
  const [chosen, setChosen] = useState<Seat | null>(null);
  const [clues, setClues] = useState(false);
  const { insets, stacked } = useLayout();
  const k = useScale();
  const press = () => {
    if (chosen === null) return;
    practiceStore.next('vote', chosen);
    buzz('rigid');
  };
  if (clues) return <Clues practice={practice} onClose={() => setClues(false)} />;
  return (
    <Stage bg={INK} dark foot={<Cta label={chosen === null ? PRACTICE.vote.choose : accuseButton(nameOf(practice, chosen))} look={chosen === null ? 'pale' : 'lilac'} onPress={press} />}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'flex-end', justifyContent: 'space-between', gap: 8, paddingTop: insets.top + (stacked ? 44 : 28), paddingHorizontal: 20, paddingBottom: 10 }}>
        <Display size={31 * Math.min(1, k)} line={1.12} colour={WHITE} accessibilityRole="header">{stacked ? PRACTICE.vote.ask : PRACTICE.vote.ask.replace(' the', '\nthe')}</Display>
        <Tap onPress={() => setClues(true)} style={{ minHeight: tokens.height.tap, justifyContent: 'center', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 6, backgroundColor: GREEN, borderWidth: 2, borderColor: WHITE }}>
          <Body weight={700} line={1.2} colour={WHITE}>{PRACTICE.clues.title}</Body>
        </Tap>
      </View>
      <Wall practice={practice} chosen={chosen === null ? [] : [chosen]} onChoose={setChosen} />
    </Stage>
  );
}

function Happened({ practice, onClose }: Props & { onClose: () => void }) {
  const { stacked } = useLayout();
  const k = useScale();
  const story = happened(practice);
  const name = (who: Who) => (who === 'you' ? PRACTICE.you : nameOf(practice, who));
  const day = (title: string, bg: string, parts: Part[]) => (
    <Band bg={bg} title={title}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', justifyContent: 'space-around', gap: 8 }}>
        {parts.map((part) => (
          <View key={String(part.who)} accessible accessibilityLabel={`${name(part.who)}. ${part.line}`} style={{ flex: stacked ? undefined : 1, alignItems: 'center', gap: 4 }}>
            <Shoe id={part.who === 'you' ? practice.you : shoeOf(practice, part.who)} mood={part.who === practice.deal.mole ? 'suspicious' : part.who === 'you' ? 'neutral' : 'nervous'} size={100 * k} />
            {part.who !== 'you' && <Body weight={800} line={1.2} colour={INK} center>{name(part.who)}</Body>}
            <Body weight={600} size={15} line={1.25} colour={INK} center>{part.line}</Body>
          </View>
        ))}
      </View>
    </Band>
  );
  return (
    <Stage bg={INK} dark foot={<Cta label={PRACTICE.close} look="lilac" onPress={onClose} />}>
      <Title left size={29} colour={WHITE}>{PRACTICE.reveal.happened}</Title>
      {day(PRACTICE.clues.yesterday, LILAC, story.yesterday)}
      {day(PRACTICE.clues.today, CREAM, story.today)}
      <View style={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}><Body weight={600} line={1.3} colour={WHITE} center>{PRACTICE.reveal.full}</Body></View>
    </Stage>
  );
}

/** Right is bright, with confetti, a worried mole and the others laughing. Wrong is dark, with the mole grinning. */
function Reveal({ practice }: Props) {
  const [story, setStory] = useState(false);
  const { insets, stacked, height } = useLayout();
  const k = useScale();
  const { right, title, note, spoken } = verdict(practice);
  if (story) return <Happened practice={practice} onClose={() => setStory(false)} />;

  const mole = shoeOf(practice, practice.deal.mole);
  const accused = shoeOf(practice, practice.vote!);
  const crowd = [...[5, 4, 3].map((seat) => shoeOf(practice, seat)), practice.you, ...[6, 2, 1, 0].map((seat) => shoeOf(practice, seat))].filter((id) => id !== mole && (right || id !== accused));
  const bg = right ? '#FFE58A' : NIGHT;
  // Otto's drawing of the mole sits lower and is wider than the others'.
  const [top, wide] = mole === 'otto' ? [44, 266] : [84, 221];
  // A short phone gives the mole a little more room under the title.
  const snug = right && !stacked && height < 700;
  // How big the scene is drawn in large text.
  const sceneK = Math.min(1, k) * (height < 700 ? 0.72 : 0.95);
  const happenedLink = <Link label={PRACTICE.reveal.happened} colour={WHITE} onPress={() => setStory(true)} />;
  const noteBand = (
    <View style={{ backgroundColor: INK, paddingHorizontal: 24, paddingTop: stacked ? 6 : 16 }}>
      <Body weight={700} size={18} line={1.3} colour={WHITE} center>{note}</Body>
    </View>
  );
  /** The mole and the shoe you accused (`stage`), and everyone else (`others`). Large text shows them apart. */
  const scene = (at: Place, stage: boolean, others: boolean) => {
    // In large text the mole moves over to the right, which leaves its face clear of the speech bubble.
    const aside = stacked && !right ? at.x(0) : 0;
    return (
      <>
        {!right && <View style={{ position: 'absolute', left: 0, right: 0, top: at.y(400), bottom: 0, backgroundColor: FLOOR }} />}
        {stage && (
          <Animated.View entering={FadeInDown.delay(150).duration(360)} style={{ position: 'absolute', left: at.x((right ? 187 : 238) - wide / 2) + aside, top: at.y(right ? top + 46 : top + 54) }}>
            <Mole id={mole} width={wide * at.k} caught={right} />
          </Animated.View>
        )}
        {stage && !right && <Stood id={accused} mood="nervous" x={at.x(72)} y={at.y(402)} size={124 * at.k} />}
        {stage && !right && (
          <View style={{ position: 'absolute', left: stacked ? 12 : at.x(14), bottom: at.h - at.y(accused === 'stan' || accused === 'duchess' ? 314 : 286) }}>
            <Bubble name={shoeName(accused)} line={PRACTICE.reveal.told} size={16} tail="down" cap={1.6} />
          </View>
        )}
        {right
          ? crowd.map((id, i) => (i < 2
            ? stage && <Stood key={id} id={id} mood="laughing" flip={i === 1} x={at.x([52, 323][i]!)} y={at.y(388)} size={80 * at.k} />
            : others && <Stood key={id} id={id} mood="laughing" flip={i > 4} x={at.x(48 + (i - 2) * 69.5)} y={at.y(i % 2 ? 472 : 478)} size={70 * at.k} />))
          : others && crowd.map((id, i) => <Stood key={id} id={id} mood="shocked" flip={i > 2} x={at.x(38 + i * 59.8)} y={at.y(476)} size={60 * at.k} />)}
      </>
    );
  };
  return (
    <Stage bg={bg} footBg={INK} dark={!right} foot={<>{!stacked && happenedLink}<Cta label={PRACTICE.reveal.again} look="lilac" onPress={practiceStore.start} /></>}>
      <View style={{ flexGrow: stacked ? 0 : 1, overflow: 'hidden', backgroundColor: bg }}>
        <Rays colour="#FFFFFF" opacity={right ? 0.35 : 0.07} />
        {right && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}><Confetti /></View>}
        <View accessible accessibilityRole="header" accessibilityLabel={spoken} style={{ paddingTop: insets.top + (stacked ? 12 : snug ? 16 : 30), paddingHorizontal: 30 }}>
          <Display size={38 * Math.min(1, k)} line={1.12} colour={right ? INK : WHITE} center>{title.replace(right ? /(?<=caught) / : / (?=got)/, '\n')}</Display>
        </View>
        {/* Large text: the note and What happened come between the mole and the crowd, so that they show whole without scrolling. */}
        {stacked ? (
          <>
            <Art from={140} to={410} style={{ flexGrow: 0, minHeight: 270 * sceneK }}>{(at) => scene(at, true, false)}</Art>
            {noteBand}
            <View style={{ alignItems: 'center', backgroundColor: INK }}>{happenedLink}</View>
            <Art from={404} to={486} style={{ flexGrow: 0, minHeight: 82 * sceneK }}>{(at) => scene(at, false, true)}</Art>
          </>
        ) : (
          <Art from={snug ? 124 : 140} to={486} style={{ minHeight: 250 * Math.min(1, k) }}>{(at) => scene(at, true, true)}</Art>
        )}
      </View>
      {stacked ? <View style={{ flexGrow: 1, backgroundColor: INK }} /> : noteBand}
    </Stage>
  );
}
