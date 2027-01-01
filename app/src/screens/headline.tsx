import { bridgeLayers, bridgeMove, bridgeWhole, headlineFrame, headlineLayers, kmCounted, NIGHT_AT, pictures } from '@trust-no-sole/art';
import { Picture, SvgScene } from '@trust-no-sole/art/svg';
import { useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnimatedReaction, useDerivedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { headlineClip } from '@/clips/book';
import { Stage, Timed } from '@/clips/stage';
import { useClip, useReached, type Playing } from '@/clips/use-clip';
import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { Button, HomeButton, Question } from '@/ui/controls';
import { Page } from '@/ui/page';
import { Portrait, spoken } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display, Heading3 } from '@/ui/text';
import { Tip } from '@/ui/tip';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { TALK } from '@/words/talk';
import { lessons, shows } from '@/words/first-game';
import { closerSpoken, roadToday } from '@/words/road';
import { alibiGroups, CLOSER, inRome, thousands, whoDid } from '@/words/words';

import { approvedHeight, facePlace, pictureHeight, wordsRise } from './headline-height';

function Count({ n, what }: { n: number; what: string }) {
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Display size={tokens.size.counts} line={1.05}>{n}</Display>
      <Body weight={700}>{what}</Body>
    </View>
  );
}

/** What the day came to. It counts up in the clip, so the words beside it have a fixed place: they'd jump as it grows. */
function Closer({ covered, lost, clip, size }: { covered: number; lost: number; clip: Playing; size: number }) {
  const { t, on } = clip;
  const { display } = useLayout();
  const [counted, setCounted] = useState(0);
  useAnimatedReaction(() => kmCounted(t.get(), covered, lost), (now, before) => {
    if (on && now !== before) scheduleOnRN(setCounted, now);
  }, [on, covered, lost]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Display size={size} line={1.05} spacing={-0.03} style={{ minWidth: (NUMBER_WIDE / tokens.size.headlineDistance) * size * display }}>{`${thousands(on ? counted : covered - lost)} km`}</Display>
      <Display size={size * 0.42} line={1.08} spacing={0}>{CLOSER.replace(' ', '\n')}</Display>
    </View>
  );
}
/** Room for three digits at the approved size. */
const NUMBER_WIDE = 226;
const bottom = (one: ComponentRef<typeof View> | null) => (one?.offsetTop ?? 0) + (one?.offsetHeight ?? 0);

/** Each night's Headline, and the last one, which keeps every distance hidden until the vote. */
export function Headline({ game, clip: plays, last = false }: { game: Seen; clip: boolean; last?: boolean }) {
  const { view } = game;
  const c = useColours();
  const night = useNight();
  const { width, height, small, stacked, side, insets, display, body } = useLayout();
  const notes = useNotes();
  const next = useNext(last ? 'last' : 'headline');
  const { players } = view;
  const today = view.days.at(-1)!;
  const struck = today.sabotage !== 'none';
  const shown = shows(view);
  const { news: lesson } = lessons(view);
  // A sabotage has the most to say, so its lines stand closer together.
  const snug = struck && !stacked;
  const road = useMemo(() => roadToday(view), [view]);
  const top = insets.top + (small ? 26 : 32);
  // On a very narrow phone the centred title would touch the house.
  const narrow = width < tokens.smallPhone.widthUnder;
  // Measured before the page is first drawn, so the picture never jumps. A shut cover is the same height whatever it holds, and an open one lies over the page.
  const words = useRef<ComponentRef<typeof View>>(null);
  const foot = useRef<ComponentRef<typeof View>>(null);
  const facts = [useRef<ComponentRef<typeof View>>(null), useRef<ComponentRef<typeof View>>(null), useRef<ComponentRef<typeof View>>(null)] as const;
  const [distance, counts, box] = facts;
  const [{ below, buttons, ends }, setRoom] = useState<{ below: number; buttons: number; ends: readonly [number, number, number] }>({ below: 0, buttons: 0, ends: [0, 0, 0] });
  useLayoutEffect(() => {
    const first = bottom(distance.current);
    // A first game leaves some of these out. Then the words stay where the one before put them.
    const second = Math.max(first, bottom(counts.current));
    const now = { below: words.current?.offsetHeight ?? 0, buttons: foot.current?.offsetHeight ?? 0, ends: [first, second, Math.max(second, bottom(box.current))] as const };
    setRoom((before) => (before.below === now.below && before.buttons === now.buttons && before.ends.every((one, i) => one === now.ends[i]) ? before : now));
  }, [width, height, body, insets.bottom, today, distance, counts, box]);
  const tall = stacked ? 290 : small ? approvedHeight(width, top, small) : pictureHeight({ approved: approvedHeight(width, top, small), height, width, top, below, buttons });
  const big = Math.min(tokens.size.headlineDistance, (width * 0.135) / display);
  const scene = night ? tokens.colour.sceneNight : tokens.colour.sceneDay;
  const bridge = struck ? (night ? pictures.bridgeBlownNight : pictures.bridgeBlownDay) : night ? pictures.bridgeNight : pictures.bridgeDay;

  // The clip knows only what everybody is told: whether the mole struck, and the town they slept in the night before.
  const script = useMemo(() => headlineClip(today, shows(view)), [today, view]);
  const clip = useClip(script, plays);
  const { t } = clip;
  const [withClip] = useState(plays);
  const move = useMemo(() => bridgeMove(width, tall - top, small), [width, tall, top, small]);
  const rise = useMemo(() => wordsRise({ height, tall, ends, small, inset: insets.bottom }), [height, tall, ends, small, insets.bottom]);
  // In the clip the bridge fills the screen down to the words. The page that stays has only its own part of it.
  const large = tall + rise[0] + 20;
  const still = useMemo(() => bridgeWhole(bridge, width, tall - top), [bridge, width, tall, top]);
  const frame = useDerivedValue(() => headlineFrame(t.get(), { w: width, h: height, struck, bridge: move, rise }));
  const before = view.days.at(-2)?.left ?? view.balance.rome;
  const cover = useMemo(() => headlineLayers(width, height, players.map(({ shoe }) => shoe), before, view.balance.rome, last), [width, height, players, before, view.balance.rome, last]);
  const parts = useMemo(() => bridgeLayers(width, tall - top, large - top, small, struck), [width, tall, top, large, small, struck]);
  const day = useMemo(() => ({ from: before, covered: today.covered, lost: today.lost ?? 0 }), [before, today]);
  const news = useMemo(() => ({ clip, day }), [clip, day]);
  const dark = useReached(clip, NIGHT_AT);
  // Faces come in one after another, over both groups.
  const lastTitle = view.left ? 'Did you make it?' : inRome;
  const groups = alibiGroups(today.alibis);
  const order = groups.flatMap(({ seats }) => seats);
  return (
    <Stage clip={clip} frame={withClip ? frame : null} colour={c.bg} cover={<SvgScene layers={cover} frame={frame} width={width} height={height} />}>
      <StatusBar night={dark} />
      <Timed id="page" style={StyleSheet.absoluteFill}>
        <Page
          scrollButtons={small}
          foot={foot}
          spills={clip.on}
          buttons={
            <Timed id="foot" style={{ gap: small ? 7 : tokens.space.list }}>
              {shown.notes && <YourNotes game={game} holding={notes} />}
              <Button label={!last ? 'Continue' : view.phase === 'talk' ? TALK.beforeVote : 'Vote now'} onPress={() => next()} />
            </Timed>
          }>
          <View style={{ height: tall }}>
            <View style={{ position: 'absolute', top: 0, left: 0, width, height: clip.on ? large : tall, backgroundColor: scene.sky, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', top, left: 0 }}>{withClip ? <SvgScene layers={parts} frame={frame} width={width} height={large - top} spills /> : <Picture drawing={still} width={width} height={tall - top} fit="slice-top" />}</View>
            </View>
            <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ paddingTop: insets.top, paddingHorizontal: stacked ? 14 : 0, paddingLeft: narrow ? 58 : undefined }}>{last ? 'The Last Headline' : `The Headline, day ${today.day}`}</Display>
            {!clip.on && <View style={{ position: 'absolute', left: 10, top: insets.top + 2 }}><HomeButton round /></View>}
            {!clip.on && <View style={{ position: 'absolute', right: 12, bottom: 12 }}><Question topic="headline" round /></View>}
          </View>
          <View ref={words} style={{ paddingHorizontal: side, paddingTop: 10, gap: snug ? 7 : 9 }}>
            {clip.on && <Timed id="panel" style={{ position: 'absolute', top: 0, left: 0, right: 0, height, backgroundColor: c.bg }} />}
            {/* Two items for a screen reader: what the day came to, then the bar's button, with how far is left and what was lost. */}
            <View ref={distance} style={{ gap: 10 }}>
              <Timed id="distance">
                <View accessible accessibilityLabel={last ? lastTitle : closerSpoken(today.covered! - today.lost!)}>
                {last ? <Timed id="question"><Display size={31} line={1.05} spacing={-0.03}>{lastTitle}</Display></Timed> : <Closer covered={today.covered!} lost={today.lost!} clip={clip} size={big} />}
                </View>
              </Timed>
              <Timed id="bar"><RoadBar road={road} rome={view.balance.rome} news={news} bare={last && !road.left} /></Timed>
            </View>
            {shown.spying && (
              <View ref={counts} style={{ marginTop: -3 }}>
                <Timed id="counts" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 2 }}>
                  <Timed id="slipped"><Count n={today.slippedAway} what="slipped away" /></Timed>
                  {shown.saying && <Timed id="lied"><Count n={today.lied} what="lied" /></Timed>}
                </Timed>
              </View>
            )}
            {shown.sabotage && <View ref={box}>
              <Timed id="boxPlace">
                <Timed id="box">
                  {struck ? (
                    <View style={{ backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingVertical: 7, paddingHorizontal: 15, transform: [{ rotate: '-1.5deg' }] }}>
                      <Body weight={800} size={18} line={1.2} colour={c.ink}>The mole blew up the bridge</Body>
                      {/* A first game's new line under it says this, and what it means. */}
                      {!lesson && <Body weight={600} line={1.2} colour={c.ink}>{whoDid(today.slippedAway)}</Body>}
                    </View>
                  ) : (
                    <View style={{ backgroundColor: c.card, borderRadius: tokens.radius.box, paddingVertical: 7, paddingHorizontal: 15 }}><Body weight={700}>No sabotage today</Body></View>
                  )}
                </Timed>
              </Timed>
            </View>}
            {lesson && <Timed id="said"><Tip lesson={lesson} snug={snug} /></Timed>}
            {/* An open cover hides what everyone said, so the two are never read together. */}
            <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', columnGap: 16, rowGap: snug ? 10 : 16, paddingTop: 5, opacity: notes.open && !stacked ? 0 : 1 }}>
              {shown.saying && groups.map(({ title, seats }) => (
                <View key={title} style={{ gap: 12 }}>
                  <Timed id="said"><Heading3>{title}</Heading3></Timed>
                  <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', columnGap: small ? 3 : 7, rowGap: 14 }}>
                    {seats.map((seat) => {
                      const one = players[seat]!;
                      const [place, room] = facePlace(seats.map((each) => players[each]!.name), small);
                      return (
                        <Timed key={seat} id={`face${order.indexOf(seat)}`}>
                          <View accessible accessibilityLabel={spoken(one)} style={stacked ? { flexDirection: 'row', alignItems: 'center', gap: 12 } : { width: place, alignItems: 'center', gap: 2 }}>
                            <Portrait player={one} />
                            <Body weight={600} size={tokens.size.headlineName} numberOfLines={stacked ? undefined : 1} style={stacked ? { flexShrink: 1 } : { width: room, textAlign: 'center' }}>{one.name}</Body>
                          </View>
                        </Timed>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Page>
      </Timed>
    </Stage>
  );
}
