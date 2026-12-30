import { prints } from '@trust-no-sole/art';
import { costOf, EASY, EXTRA, kmAdded } from '@trust-no-sole/engine';
import { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, NotesButton, Tap, TopBar } from '@/ui/controls';
import { PeekCover } from '@/ui/cover';
import { trackerLine } from '@/ui/errand';
import { Content, Page } from '@/ui/page';
import { RolePanel } from '@/ui/role-panel';
import { Body, Km, Small } from '@/ui/text';
import { useHolding } from '@/use-holding';
import { dayTitle, energyLine, energyNote, notEnough, PACE_LEAD, PACES, paceSpoken, spyOn } from '@/words/words';

const { box, plate, inside, treads } = prints.rufus;

/** The sneaker's print. The same one for everybody. */
function Sole({ colour, height }: { colour: string; height: number }) {
  const c = useColours();
  const edge = useId().replace(/\W/g, '');
  return (
    <Svg width={height / 2} height={height} viewBox={box.join(' ')}>
      <Defs><ClipPath id={edge}><Path d={plate} transform={[...inside]} /></ClipPath></Defs>
      <Path d={plate} fill={colour} />
      <G clipPath={`url(#${edge})`}>{treads.map(({ d, on }, i) => <Path key={i} d={d} fill={on ? c.bg : colour} />)}</G>
    </Svg>
  );
}

/** Up to this height, the page needs tighter spacing to show everything without scrolling. It's a 4.7-inch iPhone. */
const TIGHT_UNDER = 700;

/** One of a pace's two distances. */
function Distance({ what, km }: { what: string; km: number }) {
  return (
    <>
      <Body size={15} line={1.2}>{what}</Body>
      <Km km={km} line={1.15} />
    </>
  );
}

export function Energy({ game }: { game: Seen }) {
  const { view, pace } = game;
  const c = useColours();
  const { stacked, height } = useLayout();
  const tight = !stacked && height < TIGHT_UNDER;
  const next = useNext('energy');
  const cover = useHolding('peek');
  // The pace that was tapped but costs too much. The chosen one stays.
  const [short, setShort] = useState(false);
  const { balance, day, players } = view;
  const energy = view.you.energy ?? 0;
  const all = balance.energy ?? 0;
  // Your errand's reward makes the next Fast day cheaper. It stays on its card until it's used.
  const reward = view.you.free;
  const cost = (one: number) => costOf(one, reward);
  const left = energy - cost(pace);
  const [bold, rest] = energyNote(energy, day, pace, balance, reward);
  return (
    <Page
      buttons={
        <>
          <PeekCover label="Your role" holding={cover} errand={trackerLine(game)} beside={<NotesButton short={tight} />} short={tight}><RolePanel game={game} /></PeekCover>
          <Button label="Continue" onPress={() => next()} />
        </>
      }>
      <TopBar title={dayTitle(day, balance)} help="energy" />
      <Content gap={tight ? 9 : undefined}>
        <View accessible accessibilityRole="image" accessibilityLabel={`${energy} of ${all} energy left. This uses ${cost(pace)}.`} style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: tight ? 200 : 267 }}>
          {Array.from({ length: all }, (_, i) => <Sole key={i} height={tight ? 40 : 58} colour={i < left ? c.t : i < energy ? c.line : c.soft} />)}
        </View>
        <Body weight={800} size={17}>{energyLine(energy, day, balance)}</Body>
        <Small>{PACE_LEAD}</Small>
        <View accessibilityRole="radiogroup" style={{ gap: tight ? 6 : tokens.space.list }}>
          {PACES.map((one) => {
            const on = one.pace === pace;
            return (
              <Tap
                key={one.pace}
                onPress={() => {
                  const enough = cost(one.pace) <= energy;
                  setShort(!enough);
                  if (enough) store.pace(one.pace);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={paceSpoken(one.pace, balance, players.length, reward)}
                style={{ borderRadius: tokens.radius.card, backgroundColor: c.card, borderWidth: 3, borderColor: on ? c.t : c.card, gap: tight ? 3 : 7, paddingTop: tight ? 4 : 7, paddingBottom: tight ? 5 : 8, paddingHorizontal: tight ? 10 : 11 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 }}>
                  <Body weight={800} size={17} style={{ flexGrow: 1 }}>{one.name}</Body>
                  {reward && one.pace === EXTRA && <View style={{ backgroundColor: c.on, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 1 }}><Body weight={700} size={13} line={1.3} colour={c.ont}>Errand reward</Body></View>}
                  <Body weight={800}>{`${cost(one.pace)} energy`}</Body>
                </View>
                {/* Side by side, and one above the other at large text sizes. The line is only between two distances. */}
                <View style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? 8 : 0 }}>
                  <View style={{ flex: stacked ? undefined : 2 }}><Distance what="Stay" km={kmAdded(balance, players.length, one.pace, 'stay')} /></View>
                  <View style={[{ flex: stacked ? undefined : 3, justifyContent: 'center', borderColor: one.pace === EASY ? c.card : c.soft }, stacked ? { borderTopWidth: 2, paddingTop: 8 } : { borderLeftWidth: 2, paddingLeft: 12 }]}>
                    {one.pace === EASY ? <Body size={15} line={1.2}>{spyOn(EASY)}</Body> : <Distance what={spyOn(one.pace)} km={kmAdded(balance, players.length, one.pace, 'slip')} />}
                  </View>
                </View>
              </Tap>
            );
          })}
        </View>
        <View accessible accessibilityLiveRegion="polite" style={{ borderRadius: tokens.radius.card, backgroundColor: c.soft, paddingVertical: 11, paddingHorizontal: 16 }}>
          {short ? <Body weight={600}>{notEnough(energy)}</Body> : <Body weight={600}><Body weight={700}>{bold}</Body>{rest && ` ${rest}`}</Body>}
        </View>
      </Content>
    </Page>
  );
}
