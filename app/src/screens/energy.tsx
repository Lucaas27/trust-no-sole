import { prints } from '@trust-no-sole/art';
import { costOf } from '@trust-no-sole/engine';
import { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Dock, Tap, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Body } from '@/ui/text';
import { dayTitle, energyLine, energyNote, notEnough, PACES, paceWorth } from '@/words/words';

const { box, plate, inside, treads } = prints.rufus;

/** The sneaker's print. The same one for everybody. */
function Sole({ colour }: { colour: string }) {
  const c = useColours();
  const edge = useId().replace(/\W/g, '');
  return (
    <Svg width={29} height={58} viewBox={box.join(' ')}>
      <Defs><ClipPath id={edge}><Path d={plate} transform={[...inside]} /></ClipPath></Defs>
      <Path d={plate} fill={colour} />
      <G clipPath={`url(#${edge})`}>{treads.map(({ d, on }, i) => <Path key={i} d={d} fill={on ? c.bg : colour} />)}</G>
    </Svg>
  );
}

export function Energy({ game: { view, pace } }: { game: Seen }) {
  const c = useColours();
  const { stacked } = useLayout();
  const next = useNext('energy');
  // The pace that was tapped but costs too much. The chosen one stays.
  const [short, setShort] = useState(false);
  const { balance, day, players } = view;
  const energy = view.you.energy ?? 0;
  const all = balance.energy ?? 0;
  const left = energy - costOf(pace);
  const [bold, rest] = energyNote(energy, day, pace, balance);
  return (
    <Page
      buttons={
        <>
          <Dock />
          <Button label="Continue" onPress={() => next()} />
        </>
      }>
      <TopBar title={dayTitle(day, balance)} help="energy" />
      <Content>
        <View accessible accessibilityRole="image" accessibilityLabel={`${energy} of ${all} energy left. This uses ${costOf(pace)}.`} style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 267 }}>
          {Array.from({ length: all }, (_, i) => <Sole key={i} colour={i < left ? c.t : i < energy ? c.line : c.soft} />)}
        </View>
        <Body weight={800} size={17}>{energyLine(energy, day, balance)}</Body>
        <View accessibilityRole="radiogroup" style={{ gap: tokens.space.list }}>
          {PACES.map((one) => {
            const on = one.pace === pace;
            return (
              <Tap
                key={one.pace}
                onPress={() => {
                  const enough = costOf(one.pace) <= energy;
                  setShort(!enough);
                  if (enough) store.pace(one.pace);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{ minHeight: tokens.height.row, borderRadius: tokens.radius.card, backgroundColor: c.card, borderWidth: 3, borderColor: on ? c.t : c.card, flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', columnGap: 12, paddingVertical: 7, paddingHorizontal: 13 }}>
                <View style={{ flex: stacked ? undefined : 1 }}>
                  <Body weight={700}>{one.name}</Body>
                  <Body size={15}>{paceWorth(one.pace, balance, players.length)}</Body>
                </View>
                <Body weight={800}>{`${costOf(one.pace)} energy`}</Body>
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
