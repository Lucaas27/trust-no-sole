import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { Seen } from '@/game/flow';
import { useColours, useLayout } from '@/theme';
import { TopBar } from '@/ui/controls';
import { PeekCover } from '@/ui/cover';
import { ErrandBox, trackerLine } from '@/ui/errand';
import { MyDays } from '@/ui/know';
import { Content, Page } from '@/ui/page';
import { others, Portrait, spoken } from '@/ui/players';
import { Body, Heading3, Small } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { dayFacts, saidLine } from '@/words/words';

const FACTS = ['What really happened', 'Facts from the Headline.'] as const;
const CLAIMS = ['What everyone said', 'Anyone could be lying.'] as const;
/** You first. Your row is what you told everyone, as in the Headline. What you really did is never part of it. */
const everyone = ({ players, seat }: Seen['view']) => [{ shoe: players[seat]!.shoe, id: seat, name: 'You', you: true }, ...others(players, seat).map((one) => ({ ...one, you: false }))];

/** Stays put while the days scroll sideways. */
function Stuck({ x, style, children }: { x: SharedValue<number>; style?: ViewStyle; children?: ReactNode }) {
  const c = useColours();
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, x.get()) }] }));
  return <Animated.View style={[{ zIndex: 1, backgroundColor: c.bg }, style, still]}>{children}</Animated.View>;
}

const FLAT_TOP: ViewStyle = { borderTopLeftRadius: 0, borderTopRightRadius: 0 };
const FLAT_FOOT: ViewStyle = { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 };

/** One table, so the days line up. Newest day first. */
function Table({ view }: { view: Seen['view'] }) {
  const c = useColours();
  const { width, side, small } = useLayout();
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => x.set(e.contentOffset.x));
  const days = [...view.days].reverse();
  const facts = days.map(dayFacts);
  const names = small ? 84 : 116;
  const room = width - 2 * side;
  const day = Math.max(days.length > 2 ? 120 : 100, (room - names) / Math.max(1, days.length));
  const wide = names + day * days.length;
  const cell = (i: number): ViewStyle => ({
    width: day,
    paddingHorizontal: 8,
    paddingVertical: 6,
    justifyContent: 'center',
    borderTopLeftRadius: i ? 0 : 13,
    borderBottomLeftRadius: i ? 0 : 13,
    borderTopRightRadius: i === days.length - 1 ? 13 : 0,
    borderBottomRightRadius: i === days.length - 1 ? 13 : 0,
  });
  const part = ([title, about]: readonly [string, string], top: number) => (
    <Stuck x={x} style={{ width: room, paddingTop: top }}>
      <Heading3>{title}</Heading3>
      <Small>{about}</Small>
    </Stuck>
  );
  return (
    <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} scrollEnabled={wide > room} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -side }} contentContainerStyle={{ paddingHorizontal: side }}>
      <View style={{ width: Math.max(room, wide), gap: 6 }}>
        {days.length > 0 && (
          <View style={{ flexDirection: 'row' }}>
            <Stuck x={x} style={{ width: names }} />
            {days.map((one) => <Body key={one.day} weight={800} size={15} style={{ width: day, paddingHorizontal: 8 }}>{`Day ${one.day}`}</Body>)}
          </View>
        )}
        {part(FACTS, 8)}
        {days.length > 0 && (
          // One block, a fact in each row, so a day's three facts are read downwards.
          <View>
            {facts[0]!.map(({ title }, row) => (
              <View key={title} style={{ flexDirection: 'row' }}>
                <Stuck x={x} style={{ width: names, justifyContent: 'center', paddingRight: 8 }}><Body weight={700} size={15} line={1.2}>{title}</Body></Stuck>
                {facts.map((day, i) => {
                  const { text, about, spoken: aloud } = day[row]!;
                  const number = row < 2;
                  return (
                    <View key={days[i]!.day} accessible accessibilityLabel={`Day ${days[i]!.day}: ${aloud}`} style={[cell(i), row > 0 && FLAT_TOP, row < 2 && FLAT_FOOT, { backgroundColor: c.soft, paddingVertical: 7 }]}>
                      <Body size={number ? 18 : 15} line={1.25} weight={text === 'None' ? 500 : 800}>{text}</Body>
                      {about && <Body size={13.5} line={1.2} weight={600}>{about}</Body>}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        )}
        {part(CLAIMS, 12)}
        {everyone(view).map((one) => (
          <View key={one.id} style={{ flexDirection: 'row', minHeight: 56 }}>
            <Stuck x={x} style={{ width: names, flexDirection: small ? 'column' : 'row', alignItems: small ? 'flex-start' : 'center', justifyContent: small ? 'center' : 'flex-start', gap: small ? 2 : 8, paddingVertical: 6 }}>
              <Portrait player={one} />
              <Body weight={700} size={15} numberOfLines={1} accessibilityLabel={spoken(one)} style={{ flexShrink: 1 }}>{one.name}</Body>
            </Stuck>
            {days.map(({ day: n, alibis }, i) => {
              const move = alibis[one.id]!;
              return (
                <View key={n} accessible accessibilityLabel={`Day ${n}: ${saidLine(move, one.you)}`} style={[cell(i), { backgroundColor: c.card }]}>
                  <Body size={15} line={1.25} weight={move === 'slip' ? 800 : 500}>
                    {move === 'slip' && '● '}
                    {saidLine(move, one.you)}
                  </Body>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </Animated.ScrollView>
  );
}

/** At large text sizes, each day goes under its player. */
function List({ view }: { view: Seen['view'] }) {
  const c = useColours();
  const days = [...view.days].reverse();
  return (
    <View style={{ gap: 6 }}>
      <Heading3>{FACTS[0]}</Heading3>
      <Small>{FACTS[1]}</Small>
      {days.map((one) => (
        <View key={one.day} accessible style={{ borderRadius: 13, backgroundColor: c.soft, paddingVertical: 9, paddingHorizontal: 8, gap: 3 }}>
          <Body weight={800} size={15}>{`Day ${one.day}`}</Body>
          {dayFacts(one).map(({ title, spoken: fact }) => <Body key={title} size={15} line={1.25}>{fact}</Body>)}
        </View>
      ))}
      <Heading3 style={{ paddingTop: 12 }}>{CLAIMS[0]}</Heading3>
      <Small>{CLAIMS[1]}</Small>
      {everyone(view).map((one) => (
        <View key={one.id} style={{ gap: 6 }}>
          <View accessible accessibilityLabel={spoken(one)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 14, paddingBottom: 4 }}>
            <Portrait player={one} />
            <Body weight={700} size={15} style={{ flexShrink: 1 }}>{one.name}</Body>
          </View>
          {days.map(({ day, alibis }) => (
            <View key={day} style={{ borderRadius: 13, backgroundColor: c.card, paddingVertical: 6, paddingHorizontal: 8 }}>
              <Body size={15} line={1.25} weight={alibis[one.id] === 'slip' ? 800 : 500}>{`Day ${day}: ${saidLine(alibis[one.id]!, one.you)}`}</Body>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function Notes({ game }: { game: Seen }) {
  const { view, tracker } = game;
  const { stacked } = useLayout();
  const cover = useHolding('peek');
  return (
    <Page
      buttons={
        <PeekCover label="Only for you" holding={cover} errand={trackerLine(game)} foot={tracker && <ErrandBox game={game} />}><MyDays view={view} /></PeekCover>
      }>
      <TopBar title="Notes" help="" />
      <Content>{stacked ? <List view={view} /> : <Table view={view} />}</Content>
    </Page>
  );
}
