import { prints } from '@trust-no-sole/art';
import { costOf, EXTRA, kmAdded } from '@trust-no-sole/engine';
import { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Tap, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Content, Page } from '@/ui/page';
import { RoadBar } from '@/ui/road';
import { RolePanel } from '@/ui/role-panel';
import { Body, Km, Small } from '@/ui/text';
import { Tip } from '@/ui/tip';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { useHolding, useOneOpen } from '@/use-holding';
import { lessons, shows } from '@/words/first-game';
import { roadNow } from '@/words/road';
import { dayTitle, energyBox, energyLine, ERRAND_REWARD, FASTER_WEARS, LONGEST_BOX, notEnough, PACE_LESS, PACE_LEAD, PACES, paceSpoken, soleSpoken, spying, uses } from '@/words/words';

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

export function Energy({ game }: { game: Seen }) {
  const { view, pace } = game;
  const c = useColours();
  const { body, tight } = useLayout();
  const next = useNext('energy');
  const role = useHolding('stay');
  const notes = useNotes();
  useOneOpen(role, notes);
  // The pace that was tapped but costs too much. The chosen one stays.
  const [short, setShort] = useState(false);
  const { balance, day, players } = view;
  const parts = shows(view);
  const energy = view.you.energy ?? 0;
  const all = balance.energy ?? 0;
  // Your errand's reward makes the next Fast day cheaper. It stays on its card until it's used.
  const reward = view.you.free;
  const cost = (one: number) => costOf(one, reward);
  const left = energy - cost(pace);
  const box = short ? notEnough(energy) : energyBox(energy, day, pace, balance, reward);
  // Android reads the box out by itself. An iPhone has to be told, after it has read the card you tapped.
  const told = useRef(box);
  useEffect(() => {
    if (box === told.current) return;
    told.current = box;
    if (box && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibilityWithOptions(box, { queue: true });
  }, [box]);
  const boxLook = { borderRadius: tokens.radius.card, paddingVertical: 11, paddingHorizontal: 16 };
  return (
    <Page
      buttons={
        <>
          {parts.notes && <YourNotes game={game} holding={notes} short={tight} />}
          <Button label="Continue" onPress={() => next()} />
        </>
      }>
      <TopBar title={dayTitle(day, balance)} help="energy" />
      <Content gap={tight ? 9 : undefined}>
        <RoadBar road={roadNow(view)} rome={balance.rome} />
        {parts.rest && <StayCover label="Your role" holding={role} short={tight}><RolePanel /></StayCover>}
        <Tip lesson={lessons(view).pace} />
        {!role.open && (
          <>
            <View accessible accessibilityRole="image" accessibilityLabel={soleSpoken(energy, all, cost(pace))} style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: tight ? 200 : 267 }}>
              {Array.from({ length: all }, (_, i) => <Sole key={i} height={tight ? 40 : 58} colour={i < left ? c.t : i < energy ? c.line : c.soft} />)}
            </View>
            <Body weight={800} size={17}>{energyLine(energy)}{energy > 0 && <Small>{` ${FASTER_WEARS}`}</Small>}</Body>
            <Small>{PACE_LEAD}{parts.spying && <> <Body size={tokens.size.small} weight={800}>{PACE_LESS}</Body></>}</Small>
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
                    accessibilityLabel={paceSpoken(one.pace, balance, players.length, reward, parts.spying)}
                    style={{ borderRadius: tokens.radius.card, backgroundColor: c.card, borderWidth: 3, borderColor: on ? c.t : c.card, gap: 3, paddingTop: tight ? 4 : 7, paddingBottom: tight ? 5 : 8, paddingHorizontal: tight ? 10 : 11 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 }}>
                      {/* The distances line up under each other. */}
                      <Body weight={800} size={17} style={{ minWidth: 62 * body }}>{one.name}</Body>
                      <View style={{ flexGrow: 1 }}><Km km={kmAdded(balance, players.length, one.pace, 'stay')} line={1.25} /></View>
                      <Body weight={800} style={{ marginLeft: 'auto' }}>{uses(cost(one.pace))}</Body>
                    </View>
                    {parts.spying && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 2 }}>
                        <Body size={15} line={1.3}>{spying(one.pace)}</Body>
                        {reward && one.pace === EXTRA && <View style={{ marginLeft: 'auto', backgroundColor: c.on, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 1 }}><Body weight={700} size={13} line={1.3} colour={c.ont}>{ERRAND_REWARD}</Body></View>}
                      </View>
                    )}
                  </Tap>
                );
              })}
            </View>
            {/* The space stays when the box goes, so the cards and buttons never move. Day 1 of a first game has nothing to warn about, and no spying to name yet. */}
            {parts.spying && (
              <View accessibilityLiveRegion="polite">
                <View testID="energy-room" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[boxLook, { opacity: 0 }]}><Body weight={600}>{LONGEST_BOX}</Body></View>
                {box && <View testID="energy-box" accessible style={{ ...boxLook, position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: c.soft }}><Body weight={600}>{box}</Body></View>}
              </View>
            )}
          </>
        )}
      </Content>
    </Page>
  );
}
