import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { trip } from '@/samples';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { Button, Dock, Tap } from '@/ui/controls';
import { Goal } from '@/ui/goal';
import { Page } from '@/ui/page';
import { Body, Display } from '@/ui/text';
import { Walkers } from '@/ui/walkers';

function Distance() {
  const night = useNight();
  const c = useColours();
  const { width, small, stacked, insets, display } = useLayout();
  const size = Math.min(small ? tokens.size.distanceSmallPhone : tokens.size.distance, (width * 0.16) / display);
  return (
    <View
      pointerEvents="none"
      style={[
        { paddingTop: insets.top + (stacked ? 8 : 0), paddingHorizontal: stacked ? 14 : small ? 16 : 22 },
        stacked ? { backgroundColor: night ? tokens.colour.sceneNight.sky : c.lilac } : { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3 },
      ]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 10 }}>
        <Body weight={700}>{trip.day}</Body>
        <Body weight={700}>{trip.headlineAt}</Body>
      </View>
      <Display size={size} line={1.05} spacing={-0.03} style={{ marginTop: 5 }}>{`${trip.km} km`}</Display>
      <Body weight={800} size={17} style={{ marginTop: 2 }}>to Rome</Body>
    </View>
  );
}

export function Day() {
  const c = useColours();
  const night = useNight();
  const { width, height, small, stacked, side } = useLayout();
  const tall = stacked ? 300 : Math.round(height * (small ? 0.49 : 0.55));
  const open = (id: 'turn' | 'role') => router.push({ pathname: '/sample/[id]', params: { id, night: night ? '1' : '0' } });
  return (
    <Page
      buttons={
        <>
          <Dock messages={trip.newMessages} onRole={() => open('role')} />
          <Button label="Choose your turn" onPress={() => open('turn')} />
        </>
      }>
      {stacked && <Distance />}
      <View style={{ height: tall, overflow: 'hidden' }}>
        <Picture drawing={night ? pictures.parisNight : pictures.parisDay} width={width} height={tall} fit="slice-bottom" />
        <Walkers players={trip.everyone} walking={!night} />
        {!stacked && <Distance />}
        <Tap style={{ position: 'absolute', left: 12, bottom: small ? 66 : 88, minHeight: tokens.height.tap, borderRadius: 22, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 10, paddingRight: 14 }}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M4 5Q12 2 11 9T18 12T14 21" fill="none" stroke={c.t} strokeWidth={3} strokeLinecap="round" />
            <Circle cx={4} cy={5} r={3.5} fill={c.t} />
            <Circle cx={14} cy={20} r={3.5} fill={c.t} />
          </Svg>
          <Body weight={700} size={15}>Map</Body>
        </Tap>
      </View>
      <View style={{ paddingHorizontal: side, paddingTop: 12, gap: tokens.space.block }}>
        <Body weight={800} size={17}>The group is on the move</Body>
        <Goal />
      </View>
    </Page>
  );
}
