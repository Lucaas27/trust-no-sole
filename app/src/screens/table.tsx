// The morning's round table: everyone's pick turns over, one at a time, and then the table settles.
import { type Mood } from '@trust-no-sole/art';
import { revealOrder, type Named, type Player, type Seat } from '@trust-no-sole/engine';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { hasReader, isCalm } from '@/clips/calm';
import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Portrait } from '@/ui/players';
import { Body, Display } from '@/ui/text';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { cardSpot, leaders, pickLine, places, spot, TABLE, tableHeadline, tableSizes, tableSub, tally } from '@/words/round-table';

/** How long the table lies face down, each pick is read, and the last one is held. */
const FACE_DOWN = 1000;
const EACH = 1500;
const LAST = 2500;

/** How many picks are showing, until the end. `rest` is the settled table. Still pictures start there, and so does a page you come back to. */
function useReveal(picks: number, play: boolean) {
  const [shown, setShown] = useState(() => (!play || isCalm() || !picks ? picks + 1 : 0));
  const rest = shown > picks;
  const skip = useCallback(() => setShown(picks + 1), [picks]);
  useEffect(() => {
    if (rest) return;
    const turn = setTimeout(() => setShown((n) => n + 1), shown === 0 ? FACE_DOWN : shown === picks ? LAST : EACH);
    return () => clearTimeout(turn);
  }, [shown, picks, rest]);
  useEffect(() => {
    if (rest) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      skip();
      return true;
    });
    return () => back.remove();
  }, [rest, skip]);
  return { n: Math.min(shown, picks), rest, skip };
}

export function RoundTable({ game, clip }: { game: Seen; clip: boolean }) {
  const { view } = game;
  const { players, seat: you, nights, balance } = view;
  const c = useColours();
  const notes = useNotes();
  const next = useNext('morning');
  const { tight, stacked, side, insets } = useLayout();

  // A night nobody's picks were counted has an empty table.
  const night = (view.days.at(-1)!.suspected && nights.at(-1)) || players.map(() => null);
  const order = revealOrder(night);
  const { n, rest, skip } = useReveal(order.length, clip);
  const shown = order.slice(0, n);
  const now = rest ? null : (shown.at(-1) ?? null);
  const names = players.map(({ name }) => name);
  const counts = tally(shown.map((seat) => night[seat]!), players.length);
  const last = view.days.filter(({ suspected }) => suspected).length === balance.days - 1;
  const list = stacked || hasReader();

  const pick = now === null ? null : night[now]!;
  const headline = rest ? tableHeadline(names, you, leaders(counts)) : pick ? pickLine(names, you, now!, pick) : night[you] ? TABLE.picked : '';
  const sub = rest ? tableSub(counts[you]!, night[you] !== null, last) : [...(pick && !pick.tonight ? [TABLE.still] : []), ...(last && n === order.length ? [TABLE.vote] : [])];
  // The words can run to more lines on these nights. A short screen keeps room for them from the start, so the table doesn't move.
  const height = !tight ? 98 : last || night[you] === null ? 120 : 80;
  const words = (
    <View accessible accessibilityLiveRegion="polite" style={{ minHeight: list ? undefined : height, justifyContent: 'center', gap: tight ? 2 : 6, paddingHorizontal: side, alignItems: list ? 'flex-start' : 'center' }}>
      <Display size={tight ? 24 : 28} line={1.15} center={!list}>{headline}</Display>
      {sub.map((line) => <Body key={line} line={1.3} center={!list}>{line}</Body>)}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ gestureEnabled: rest }} />
      <Page
        bar={<TopBar title={TABLE.title} home={rest} bare={!rest} />}
        buttons={
          // The buttons hold their place all along, so that the table doesn't jump when they come.
          <View style={{ gap: tokens.space.list, opacity: rest ? 1 : 0 }} accessibilityElementsHidden={!rest} importantForAccessibility={rest ? 'auto' : 'no-hide-descendants'}>
            <YourNotes game={game} holding={notes} />
            <Button label="Continue" onPress={() => next()} />
          </View>
        }>
        {list ? (
          <Content gap={9}>
            {rest && <View style={{ marginHorizontal: -side }}>{words}</View>}
            <List players={players} you={you} night={night} order={order} n={n} now={now} />
          </Content>
        ) : (
          <Content middle gap={tight ? 4 : 10} style={{ paddingHorizontal: 0 }}>
            {words}
            <Table players={players} you={you} night={night} order={order} n={n} rest={rest} small={tight} />
          </Content>
        )}
      </Page>
      {!rest && (
        <>
          {/* Under a list the hint takes room of its own, so that it never lies over a name. The drawn table leaves a place for it. */}
          <View pointerEvents="none" style={list ? { paddingHorizontal: side, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12), backgroundColor: c.bg } : { position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) + (tight ? 10 : 18) }}>
            <Body weight={600} size={15} colour={c.mut} center>{TABLE.skip}</Body>
          </View>
          <Pressable onPress={skip} accessibilityRole="button" accessibilityLabel="Skip" style={StyleSheet.absoluteFill} />
        </>
      )}
    </View>
  );
}

type Shown = { players: readonly Player[]; you: Seat; night: readonly (Named | null)[]; order: readonly Seat[]; n: number };

const NAME = 116;

function Table({ players, you, night, order, n, rest, small }: Shown & { rest: boolean; small: boolean }) {
  const c = useColours();
  const { width: screen } = useLayout();
  const [room, setRoom] = useState<number>();
  const seats = players.length;
  const { width, height, u, t, edge } = tableSizes(seats, small);
  const at = places(seats, you, small);
  const shown = order.slice(0, n);
  const now = rest ? null : (shown.at(-1) ?? null);
  const counts = tally(shown.map((seat) => night[seat]!), seats);
  const top = rest ? leaders(counts) : [];
  const whom = now === null ? null : night[now]!.whom;
  const head = u / 2 + 12, foot = height - u / 2 - 22;
  // A narrow or short screen gets the same table, a little smaller.
  const fit = Math.min(1, (screen - 8) / width, (room ?? height) / height);
  return (
    // The outer view takes what room there is, up to the table's own height. The table lies over it, so it can't push.
    <View style={{ flexGrow: 1, maxHeight: height }}>
      <View onLayout={(e) => setRoom(e.nativeEvent.layout.height)} style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width, height, alignSelf: 'center', transform: fit < 1 ? [{ scale: fit }] : undefined }}>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Rect x={edge + 2} y={head + 4} width={width - 2 * edge - 4} height={foot - head - 8} rx={width / 2 - edge - 2} fill="#48225A" stroke="#5A3170" strokeWidth={7} />
          </Svg>
          {order.slice(n).map((seat) => {
            const { x, y } = cardSpot(at[seat]!, counts[seat]!, seats, small);
            return (
              <View key={seat} style={{ position: 'absolute', left: x - 12, top: y - 16, width: 24, height: 32, borderRadius: 6, borderWidth: 3, borderColor: '#2A1238', backgroundColor: c.on, alignItems: 'center', justifyContent: 'center' }}>
                <Body weight={800} size={15} line={1.1} colour={c.ont}>?</Body>
              </View>
            );
          })}
          {shown.map((seat, i) => {
            const to = night[seat]!.whom;
            const k = shown.slice(0, i).filter((before) => night[before]!.whom === to).length;
            const { x, y } = spot(at[to]!, k, counts[to]!, seats, small);
            return (
              <View key={seat} style={{ position: 'absolute', left: x - t / 2, top: y - t / 2 }}>
                <Portrait player={{ shoe: players[seat]!.shoe }} size={t} />
                {seat === now && <Ring size={t} by={2.5} colour={c.on} />}
              </View>
            );
          })}
          {players.map((one, seat) => {
            const picking = seat === now, picked = seat === whom;
            const dim = now !== null && !picking && !picked;
            const lead = top.includes(seat);
            const on = picking || picked || lead;
            const mood: Mood = picking ? 'suspicious' : picked ? 'nervous' : lead ? 'shocked' : 'neutral';
            const { x, y, side } = at[seat]!;
            const tip = side === 'left' || side === 'right';
            return (
              <View key={seat} style={{ position: 'absolute', left: x - u / 2, top: y - u / 2, width: u, alignItems: 'center', gap: 4 }}>
                <View style={{ width: u, height: u }}>
                  {/* Faded, not a brightness filter: on an iPhone that shades the empty corners into a square. */}
                  <View style={dim && { opacity: 0.5 }}>
                    <Portrait player={one} size={u} mood={mood} short />
                  </View>
                  {on && <Ring size={u} by={3} gap={3} colour={c.on} />}
                  {rest && counts[seat]! > 0 && (
                    <View style={{ position: 'absolute', minWidth: 29, height: 29, borderRadius: 14.5, borderWidth: 2, borderColor: c.bg, backgroundColor: c.on, alignItems: 'center', justifyContent: 'center', ...(tip ? { left: -7, top: -17 } : { right: -34, top: u / 2 - 14 }) }}>
                      <Body weight={800} size={15} line={1.15} colour={c.ont}>{counts[seat]}</Body>
                    </View>
                  )}
                </View>
                <View style={{ width: NAME, alignItems: 'center' }}>
                  <Body weight={on ? 800 : 600} size={15} line={1.15} colour={dim ? c.mut : c.t} center>{seat === you ? 'You' : one.name}</Body>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** A frame around a face, `gap` away from it. */
function Ring({ size, by, gap = 0, colour }: { size: number; by: number; gap?: number; colour: string }) {
  const out = by + gap;
  return <View style={{ position: 'absolute', top: -out, left: -out, right: -out, bottom: -out, borderWidth: by, borderColor: colour, borderRadius: size * tokens.radius.portraitShare + out }} />;
}

/** The table in words, for large text and screen readers. A face down card is an outlined row. */
function List({ players, you, night, order, n, now }: Shown & { now: Seat | null }) {
  const c = useColours();
  const { stacked } = useLayout();
  const names = players.map(({ name }) => name);
  return (
    <>
      {order.map((seat, i) => {
        const open = i < n;
        const name = seat === you ? 'You' : players[seat]!.name;
        const text = open ? pickLine(names, you, seat, night[seat]!) : name;
        return (
          <View
            key={seat}
            accessible={open}
            accessibilityLabel={open ? text : undefined}
            accessibilityElementsHidden={!open}
            importantForAccessibility={open ? 'yes' : 'no-hide-descendants'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: tokens.radius.box, paddingVertical: 8, paddingHorizontal: stacked ? 10 : 12, borderWidth: seat === now ? 3 : 2, borderColor: seat === now ? c.on : open ? 'transparent' : c.soft, backgroundColor: open ? c.card : 'transparent' }}>
            <Portrait player={players[seat]!} size={44} mood={open ? 'suspicious' : 'neutral'} />
            <Body weight={600} line={1.3} colour={open ? c.t : c.mut} style={{ flex: 1 }}>{text}</Body>
            {open && !stacked && <Portrait player={players[night[seat]!.whom]!} size={44} mood="nervous" />}
          </View>
        );
      })}
    </>
  );
}
