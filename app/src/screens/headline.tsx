import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { Button, Question } from '@/ui/controls';
import { PeekCover } from '@/ui/cover';
import { Page } from '@/ui/page';
import { Portrait, spoken } from '@/ui/players';
import { Body, Display, Heading3 } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { alibiGroups, onlyForYou, thousands, toRome } from '@/words/words';

function Count({ n, what }: { n: number; what: string }) {
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Display size={tokens.size.counts} line={1.05}>{n}</Display>
      <Body weight={700}>{what}</Body>
    </View>
  );
}

/** Each night's Headline, and the last one, which keeps every distance hidden until the vote. */
export function Headline({ game: { view }, last = false }: { game: Seen; last?: boolean }) {
  const c = useColours();
  const night = useNight();
  const { width, height, small, stacked, side, insets, display } = useLayout();
  const cover = useHolding('peek');
  const next = useNext(last ? 'last' : 'headline');
  const { players } = view;
  const today = view.days.at(-1)!;
  const mine = view.you.days.at(-1)!;
  const struck = today.sabotage !== 'none';
  const share = last ? (small ? 0.27 : 0.31) : small ? 0.31 : 0.395;
  const tall = stacked ? 270 : Math.round(height * share);
  const top = insets.top + (small ? 26 : 32);
  const big = Math.min(tokens.size.headlineDistance, (width * 0.135) / display);
  const scene = night ? tokens.colour.sceneNight : tokens.colour.sceneDay;
  const bridge = struck ? (night ? pictures.bridgeBlownNight : pictures.bridgeBlownDay) : night ? pictures.bridgeNight : pictures.bridgeDay;
  return (
    <Page
      scrollButtons={small}
      buttons={
        <>
          <PeekCover label="Only for you" holding={cover}>
            {onlyForYou(mine, players, last).map(({ big: heading, text }) => (heading ? <Display key={text} size={tokens.size.h2InCover} colour={c.ink}>{text}</Display> : <Body key={text} colour={c.ink}>{text}</Body>))}
          </PeekCover>
          <Button label={last ? 'Vote now' : 'Continue'} onPress={() => next()} />
          {last && <Button second label="Notes" onPress={() => router.push('/notes')} />}
        </>
      }>
      <View style={{ height: tall, backgroundColor: scene.sky, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top, left: 0 }}><Picture drawing={bridge} width={width} height={tall - top} fit="slice-top" /></View>
        <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ paddingTop: insets.top, paddingHorizontal: stacked ? 14 : 0 }}>{last ? 'The Last Headline' : `The Headline, day ${today.day}`}</Display>
        <View style={{ position: 'absolute', right: 12, bottom: 12 }}><Question topic="headline" round /></View>
      </View>
      <View style={{ paddingHorizontal: side, paddingTop: 10, gap: 9 }}>
        {last ? (
          <Display size={31} line={1.05} spacing={-0.03}>{view.left ? 'Did you make it?' : toRome(0)}</Display>
        ) : (
          <Display size={big} line={1.05} spacing={-0.03}>
            {`${thousands(today.covered!)} km `}
            <Display size={big * 0.42} spacing={0}>today</Display>
          </Display>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 2 }}>
          <Count n={today.slippedAway} what="slipped away" />
          <Count n={today.lied} what="lied" />
        </View>
        {struck ? (
          <View style={{ backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingVertical: 9, paddingHorizontal: 15, transform: [{ rotate: '-1.5deg' }] }}>
            <Body weight={800} size={18} line={1.2} colour={c.ink}>The mole blew up the bridge</Body>
            {last ? (
              <Body weight={600} colour={c.ink}>How much was lost stays hidden for now</Body>
            ) : (
              <>
                <View style={{ marginVertical: 2 }}><Display size={27} line={1.05} colour={c.ink}>{`${thousands(today.lost!)} km lost`}</Display></View>
                <Body weight={600} colour={c.ink}>{toRome(today.left!)}</Body>
              </>
            )}
          </View>
        ) : (
          <View style={{ backgroundColor: c.card, borderRadius: tokens.radius.box, paddingVertical: 9, paddingHorizontal: 15 }}>
            <Body weight={700}>No sabotage today</Body>
            {!last && <Body>{toRome(today.left!)}</Body>}
          </View>
        )}
        {/* An open cover hides what everyone said, so the two are never read together. */}
        <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', gap: 16, opacity: cover.open && !stacked ? 0 : 1 }}>
          {alibiGroups(today.alibis).map(({ title, seats }) => (
            <View key={title} style={{ gap: 12 }}>
              <Heading3>{title}</Heading3>
              <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', columnGap: small ? 3 : 7, rowGap: 14 }}>
                {seats.map((seat) => {
                  const one = players[seat]!;
                  return (
                    <View key={seat} accessible accessibilityLabel={spoken(one)} style={stacked ? { flexDirection: 'row', alignItems: 'center', gap: 12 } : { width: small ? 45 : 47, alignItems: 'center', gap: 2 }}>
                      <Portrait player={one} />
                      <Body weight={600} size={tokens.size.headlineName} numberOfLines={stacked ? undefined : 1} style={stacked ? { flexShrink: 1 } : { width: 60, textAlign: 'center' }}>{one.name}</Body>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      </View>
    </Page>
  );
}
