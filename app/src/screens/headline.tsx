import { bridgeAt, bridgeLayers, headlineFrame, headlineLayers, kmCounted, NIGHT_AT, pictures } from '@trust-no-sole/art';
import { Picture, SvgScene } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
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
import { Button, Question } from '@/ui/controls';
import { PeekCover } from '@/ui/cover';
import { ErrandBox, trackerLine } from '@/ui/errand';
import { Page } from '@/ui/page';
import { Portrait, spoken } from '@/ui/players';
import { StatusBar } from '@/ui/status-bar';
import { Body, Display, Heading3 } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { alibiGroups, movedLines, onlyForYou, thousands, toRome, TRAVELLED, whoDid } from '@/words/words';

import { pictureHeight } from './headline-height';

function Count({ n, what }: { n: number; what: string }) {
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Display size={tokens.size.counts} line={1.05}>{n}</Display>
      <Body weight={700}>{what}</Body>
    </View>
  );
}

/** The day's distance. It counts up in the clip, so the words always go under it: beside it, they'd jump down as it grows. */
function Covered({ km, clip, size }: { km: number; clip: Playing; size: number }) {
  const { t, on } = clip;
  const [counted, setCounted] = useState(on ? 0 : km);
  useAnimatedReaction(() => kmCounted(t.get(), km), (now, before) => {
    if (now !== before) scheduleOnRN(setCounted, now);
  });
  return (
    <View accessible accessibilityLabel={`${thousands(km)} km ${TRAVELLED}`}>
      <Display size={size} line={1.05} spacing={-0.03}>{`${thousands(on ? counted : km)} km`}</Display>
      <Display size={size * 0.42} spacing={0}>{TRAVELLED}</Display>
    </View>
  );
}

/** Each night's Headline, and the last one, which keeps every distance hidden until the vote. */
export function Headline({ game, clip: plays, last = false }: { game: Seen; clip: boolean; last?: boolean }) {
  const { view } = game;
  const c = useColours();
  const night = useNight();
  const { width, height, small, stacked, side, insets, display, body } = useLayout();
  const cover = useHolding('peek');
  const next = useNext(last ? 'last' : 'headline');
  const { players } = view;
  const today = view.days.at(-1)!;
  const mine = view.you.days.at(-1)!;
  const struck = today.sabotage !== 'none';
  // A sabotage has the most to say, so its lines stand closer together. The picture is already as small as it may be.
  const snug = struck && !stacked;
  const moved = struck && !last ? movedLines(today.covered!, today.lost!, today.left!) : [];
  const share = last ? (small ? 0.27 : 0.31) : small ? 0.31 : 0.395;
  const top = insets.top + (small ? 26 : 32);
  // Measured before the page is first drawn, so the picture never jumps. A shut cover is the same height whatever it holds, and an open one lies over the page.
  const words = useRef<ComponentRef<typeof View>>(null);
  const foot = useRef<ComponentRef<typeof View>>(null);
  const [{ below, buttons }, setRoom] = useState({ below: 0, buttons: 0 });
  useLayoutEffect(() => {
    const now = { below: words.current?.offsetHeight ?? 0, buttons: foot.current?.offsetHeight ?? 0 };
    setRoom((before) => (before.below === now.below && before.buttons === now.buttons ? before : now));
  }, [width, height, body, insets.bottom, today]);
  const tall = stacked ? 270 : pictureHeight({ approved: Math.round(height * share), height, width, top, below, buttons });
  const big = Math.min(tokens.size.headlineDistance, (width * 0.135) / display);
  const scene = night ? tokens.colour.sceneNight : tokens.colour.sceneDay;
  const bridge = struck ? (night ? pictures.bridgeBlownNight : pictures.bridgeBlownDay) : night ? pictures.bridgeNight : pictures.bridgeDay;

  // The clip knows only what everybody is told: whether the mole struck, and the town they slept in the night before.
  const clip = useClip(headlineClip(today), plays);
  const { t } = clip;
  const [withClip] = useState(plays);
  const unit = bridgeAt(width, tall - top).scale;
  const frame = useDerivedValue(() => headlineFrame(t.get(), { w: width, h: height, struck, bridge: unit }));
  const before = view.days.at(-2)?.left ?? view.balance.rome;
  const road = useMemo(() => headlineLayers(width, height, players.map(({ shoe }) => shoe), before, last), [width, height, players, before, last]);
  const parts = useMemo(() => bridgeLayers(width, tall - top, struck), [width, tall, top, struck]);
  const dark = useReached(clip, NIGHT_AT);
  // Faces come in one after another, over both groups.
  const groups = alibiGroups(today.alibis);
  const order = groups.flatMap(({ seats }) => seats);
  return (
    <Stage clip={clip} frame={withClip ? frame : null} colour={c.bg} cover={<SvgScene layers={road} frame={frame} width={width} height={height} />}>
      <StatusBar night={dark} />
      <Timed id="page" style={StyleSheet.absoluteFill}>
        <Page
          scrollButtons={small}
          foot={foot}
          buttons={
            <Timed id="foot" style={{ gap: small ? 7 : tokens.space.list }}>
              <PeekCover label="Only for you" holding={cover} errand={trackerLine(game)}>
                {onlyForYou(mine, today, players, { last, mole: view.you.mole }).map(({ big: heading, text }, i) => (heading ? <Display key={i} size={tokens.size.h2InCover} colour={c.ink}>{text}</Display> : <Body key={i} colour={c.ink}>{text}</Body>))}
                <ErrandBox game={game} divided />
              </PeekCover>
              <Button label={last ? 'Vote now' : 'Continue'} onPress={() => next()} />
              {last && <Button second label="Notes" onPress={() => router.push('/notes')} />}
            </Timed>
          }>
          <View style={{ height: tall, backgroundColor: scene.sky, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', top, left: 0 }}>{withClip ? <SvgScene layers={parts} frame={frame} width={width} height={tall - top} spills /> : <Picture drawing={bridge} width={width} height={tall - top} fit="slice-top" />}</View>
            <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ paddingTop: insets.top, paddingHorizontal: stacked ? 14 : 0 }}>{last ? 'The Last Headline' : `The Headline, day ${today.day}`}</Display>
            {!clip.on && <View style={{ position: 'absolute', right: 12, bottom: 12 }}><Question topic="headline" round /></View>}
          </View>
          <View ref={words} style={{ paddingHorizontal: side, paddingTop: 10, gap: snug ? 7 : 9 }}>
            {last ? (
              <Timed id="question"><Display size={31} line={1.05} spacing={-0.03}>{view.left ? 'Did you make it?' : toRome(0)}</Display></Timed>
            ) : (
              <Covered km={today.covered!} clip={clip} size={big} />
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 2 }}>
              <Timed id="slipped"><Count n={today.slippedAway} what="slipped away" /></Timed>
              <Timed id="lied"><Count n={today.lied} what="lied" /></Timed>
            </View>
            <Timed id="box">
              {struck ? (
                <View style={{ backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingVertical: snug ? 7 : 9, paddingHorizontal: 15, transform: [{ rotate: '-1.5deg' }] }}>
                  <Body weight={800} size={18} line={1.2} colour={c.ink}>The mole blew up the bridge</Body>
                  <Body weight={600} line={1.2} colour={c.ink}>{whoDid(today.slippedAway)}</Body>
                  {last ? (
                    <Body weight={600} colour={c.ink}>How much was lost stays hidden for now</Body>
                  ) : (
                    <>
                      <View style={{ marginVertical: snug ? 0 : 2 }}><Display size={27} line={1.05} colour={c.ink}>{`${thousands(today.lost!)} km lost`}</Display></View>
                      {/* When both don't fit on one line, the second goes under the first whole. */}
                      <View accessible accessibilityLabel={moved.join(' ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 4 }}>
                        {moved.map((line) => <Body key={line} weight={600} line={snug ? 1.2 : undefined} colour={c.ink}>{line}</Body>)}
                      </View>
                    </>
                  )}
                </View>
              ) : (
                <View style={{ backgroundColor: c.card, borderRadius: tokens.radius.box, paddingVertical: 9, paddingHorizontal: 15 }}>
                  <Body weight={700}>No sabotage today</Body>
                  {!last && <Body>{toRome(today.left!)}</Body>}
                </View>
              )}
            </Timed>
            {/* An open cover hides what everyone said, so the two are never read together. */}
            <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', columnGap: 16, rowGap: snug ? 10 : 16, opacity: cover.open && !stacked ? 0 : 1 }}>
              {groups.map(({ title, seats }) => (
                <View key={title} style={{ gap: 12 }}>
                  <Timed id="said"><Heading3>{title}</Heading3></Timed>
                  <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', columnGap: small ? 3 : 7, rowGap: 14 }}>
                    {seats.map((seat) => {
                      const one = players[seat]!;
                      return (
                        <Timed key={seat} id={`face${order.indexOf(seat)}`}>
                          <View accessible accessibilityLabel={spoken(one)} style={stacked ? { flexDirection: 'row', alignItems: 'center', gap: 12 } : { width: small ? 45 : 47, alignItems: 'center', gap: 2 }}>
                            <Portrait player={one} />
                            <Body weight={600} size={tokens.size.headlineName} numberOfLines={stacked ? undefined : 1} style={stacked ? { flexShrink: 1 } : { width: 60, textAlign: 'center' }}>{one.name}</Body>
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
