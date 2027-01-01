import { travellers, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Seen } from '@/game/flow';
import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Card, LinkRow, Tap, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { startOver } from '@/ui/start-over';
import { Body, Display, Heading3, Small } from '@/ui/text';
import { Tricks } from '@/ui/tricks';
import words from '@/words/how-to-play.json';
import { askFirst, BEFORE_ONE_VOTE, FIRST_ROW } from '@/words/words';

type Block = { p?: string; h?: string; ul?: string[]; ol?: string[]; kv?: string[][]; tricks?: boolean };
const WALKERS: ShoeId[] = ['rufus', 'bramble', 'pip', 'otto', 'juno', 'magda'];

/** Text with its **bold** parts. */
const Rich = ({ children }: { children: string }) => <Body>{children.split('**').map((part, i) => (i % 2 ? <Body key={i} weight={700}>{part}</Body> : part))}</Body>;

function List({ items, numbered }: { items: string[]; numbered: boolean }) {
  const { stacked } = useLayout();
  return (
    <View style={{ gap: 6 }}>
      {items.map((item, i) => (
        <View key={item} accessible accessibilityLabel={`${numbered ? `${i + 1}. ` : ''}${item.replaceAll('*', '')}`} style={{ flexDirection: 'row', gap: 6 }}>
          <Body weight={800} style={{ minWidth: stacked ? undefined : 14 }}>{numbered ? `${i + 1}.` : '•'}</Body>
          <View style={{ flex: 1 }}><Rich>{item}</Rich></View>
        </View>
      ))}
    </View>
  );
}

function Rows({ rows }: { rows: string[][] }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <View style={{ borderTopWidth: 2, borderBottomWidth: 2, borderColor: c.soft }}>
      {rows.map(([name, about, value], i) => (
        <View key={name} accessible style={{ minHeight: 52, flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', justifyContent: 'space-between', columnGap: 14, paddingVertical: 7, borderTopWidth: i ? 2 : 0, borderColor: c.soft }}>
          <View style={{ flexShrink: 1 }}>
            <Body weight={about ? 700 : 500}>{name}</Body>
            {about !== '' && <Small>{about}</Small>}
          </View>
          <Body weight={700}>{value}</Body>
        </View>
      ))}
    </View>
  );
}

const Blocks = ({ blocks }: { blocks: Block[] }) =>
  blocks.map((block, i) => {
    if (block.h) return <Heading3 key={i} style={{ marginTop: 4 }}>{block.h}</Heading3>;
    if (block.tricks) return <Tricks key={i} />;
    if (block.kv) return <Rows key={i} rows={block.kv} />;
    if (block.ul ?? block.ol) return <List key={i} items={(block.ul ?? block.ol)!} numbered={!!block.ol} />;
    return <Rich key={i}>{block.p!}</Rich>;
  });

const before = (text: string) => BEFORE_ONE_VOTE[text] ?? text;
const asBefore = (blocks: Block[]): Block[] => blocks.map((block) => ({ ...block, ...(block.p && { p: before(block.p) }), ...(block.ul && { ul: block.ul.map(before) }) }));

/** The same page for everyone: nothing on it depends on your role or your choices. `mostVotes`: it was opened from a game saved when everyone's vote counted. `game`: the one that's on, which the first game would end. `named`: you have a name and shoe, so there's someone to play it. */
export function HowTo({ topic, playing, mostVotes, game, named }: { topic?: string; playing: boolean; mostVotes: boolean; game: Seen | null; named: boolean }) {
  const c = useColours();
  const { width, side, stacked } = useLayout();
  const [open, setOpen] = useState<string[]>(topic ? [topic] : []);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  // Where the topic it opens at landed, from its place in the card and the card's place on the page. It scrolls there once.
  const place = useRef<{ card?: number; topic?: number; done?: boolean }>({});
  const arrived = (at: { card?: number; topic?: number }) => {
    const now = Object.assign(place.current, at);
    if (now.done || now.card === undefined || now.topic === undefined) return;
    now.done = true;
    requestAnimationFrame(() => scroller.current?.scrollTo({ y: now.card! + now.topic! - 6, animated: false }));
  };
  const show = useShow();
  const first = () => {
    store.startFirst();
    show();
  };
  const cell = (width - 2 * side - 20) / 6;
  const size = cell * 1.18;
  const [title, ...card] = words.card as Block[];
  return (
    <Page scroller={scroller} bar={<TopBar title="How to play" />} buttons={playing ? <Button label="Back to the game" onPress={() => router.back()} /> : undefined}>
      <Content>
        <Card>
          <View style={{ flexDirection: 'row', marginHorizontal: -6, marginBottom: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {WALKERS.map((shoe) => <View key={shoe} style={{ width: cell, height: size, alignItems: 'center' }}><View style={{ width: size }}><Picture drawing={travellers[shoe].stand.neutral} width={size} height={size} /></View></View>)}
          </View>
          <Display accessibilityRole="header">{title!.h}</Display>
          <Blocks blocks={card} />
        </Card>
        {named && <LinkRow {...FIRST_ROW} onPress={() => startOver(game, askFirst, first)} />}
        <View onLayout={(e) => arrived({ card: e.nativeEvent.layout.y })} style={{ backgroundColor: c.card, borderRadius: tokens.radius.card, paddingHorizontal: 16 }}>
          {words.topics.map(({ id, title: name, blocks }, i) => {
            const on = open.includes(id);
            return (
              <View key={id} onLayout={id === topic ? (e) => arrived({ topic: e.nativeEvent.layout.y }) : undefined} style={{ borderTopWidth: i ? 2 : 0, borderColor: c.soft }}>
                <Tap onPress={() => setOpen(on ? open.filter((one) => one !== id) : [...open, id])} accessibilityState={{ expanded: on }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: stacked ? 6 : 12, paddingVertical: 6 }}>
                  <Body weight={700} size={stacked ? 16 : 17} line={1.2} style={{ flex: 1 }}>{name}</Body>
                  <View style={{ width: 22, alignItems: 'center', transform: [{ rotate: on ? '90deg' : '0deg' }] }}><Svg width={11} height={16} viewBox="0 0 15 22"><Path d="M4 3L11 11L4 19" fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
                </Tap>
                {on && <View style={{ gap: 10, paddingTop: 2, paddingBottom: 18 }}><Blocks blocks={mostVotes ? asBefore(blocks) : (blocks as Block[])} /></View>}
              </View>
            );
          })}
        </View>
      </Content>
    </Page>
  );
}
