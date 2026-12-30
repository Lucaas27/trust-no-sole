import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { role, trip, turn } from '@/samples';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { Button, Pair, Picker, Tap, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Page } from '@/ui/page';
import { Body, Display, Heading3, Small } from '@/ui/text';
import { useHolding } from '@/use-holding';

/** The role, the errand and the same four rows for everybody. */
function RolePanel({ row, onRow }: { row: number; onRow: (i: number) => void }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <>
      <Display size={tokens.size.h2InCover} accessibilityRole="header">{role.title}</Display>
      <Body>{role.goal}</Body>
      <Heading3>Your errand</Heading3>
      <Body>{role.errand}</Body>
      <Heading3>Sabotage</Heading3>
      <Small>What will the mole do? Guess if you like.</Small>
      {role.rows.map(([name, what, left], i) => (
        <Tap key={name} onPress={() => onRow(i)} accessibilityRole="radio" accessibilityState={{ checked: i === row }} style={{ minHeight: 48, borderRadius: 14, backgroundColor: c.bg, paddingVertical: 6, paddingHorizontal: 9, borderWidth: 3, borderColor: i === row ? c.t : 'transparent' }}>
          <View style={{ flexDirection: stacked ? 'column' : 'row', justifyContent: 'space-between', columnGap: 10 }}>
            <Body weight={700} style={{ flexShrink: 1 }}>{name}</Body>
            {left !== '' && <Body weight={700} size={15}>{left}</Body>}
          </View>
          <Body size={15} line={1.25}>{what}</Body>
        </Tap>
      ))}
    </>
  );
}

export function Turn() {
  const c = useColours();
  const night = useNight();
  const { side } = useLayout();
  const cover = useHolding('stay');
  const [row, setRow] = useState(0);
  const [slip, setSlip] = useState(1);
  const [say, setSay] = useState(0);
  const [following, setFollowing] = useState<string[]>(turn.following);
  const [missing, setMissing] = useState(false);
  const change = (then: () => void) => {
    setMissing(false);
    then();
  };
  const save = () => (slip && following.length === 0 ? setMissing(true) : router.back());
  return (
    <Page
      buttons={
        <>
          {missing && <Body accessibilityLiveRegion="assertive" accessibilityRole="alert">Pick one player to follow.</Body>}
          <Button label="Save plan" onPress={save} />
        </>
      }>
      <TopBar title="Your turn" onBack={router.back} />
      <View style={{ paddingHorizontal: side, gap: tokens.space.block }}>
        <View style={{ backgroundColor: night ? c.lilac : c.card, borderRadius: tokens.radius.card, paddingVertical: 12, paddingHorizontal: 16 }}>
          <Body colour={c.ink}>{turn.rule}</Body>
        </View>
        <StayCover label="Your role" holding={cover}><RolePanel row={row} onRow={setRow} /></StayCover>
        {!cover.open && (
          <>
            <Heading3>{"What you'll do"}</Heading3>
            <Pair
              options={['Stay', 'Slip away']}
              chosen={slip}
              // The words go back to the truth, so nobody lies by accident.
              onChoose={(i) => change(() => { setSlip(i); setSay(i); })}
            />
            <Small>{slip ? turn.slip : turn.stay}</Small>
            {slip === 1 && (
              <>
                <Picker players={trip.others} chosen={following} onChoose={(names) => change(() => setFollowing(names))} />
                <Small accessibilityLiveRegion="polite">{turn.second}</Small>
              </>
            )}
            <Heading3>{"What you'll tell everyone"}</Heading3>
            <Pair options={['I stayed', 'I slipped away']} chosen={say} onChoose={(i) => change(() => setSay(i))} />
          </>
        )}
      </View>
    </Page>
  );
}
