import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { NightContext, tokens, useColours, useLayout } from '@/theme';
import { Button, Pair } from '@/ui/controls';
import { StatusBar } from '@/ui/status-bar';
import { Heading3, Small } from '@/ui/text';

const SAMPLES = [['day', 'The day'], ['turn', 'Your turn'], ['headline', 'The Headline'], ['role', 'Your role']] as const;

function Menu({ night, onNight }: { night: boolean; onNight: (night: boolean) => void }) {
  const c = useColours();
  const { insets, side } = useLayout();
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: side, gap: tokens.space.block }}>
      <View style={{ alignItems: 'center', paddingBottom: 12 }} accessible accessibilityRole="header" accessibilityLabel="Trust No Sole">
        <Picture drawing={night ? pictures.logoNight : pictures.logoDay} width={260} height={150} />
      </View>
      <Heading3>Sample screens</Heading3>
      <Pair options={['Day', 'Night']} chosen={night ? 1 : 0} onChoose={(i) => onNight(i === 1)} />
      {SAMPLES.map(([id, name]) => <Button key={id} second label={name} onPress={() => router.push({ pathname: '/sample/[id]', params: { id, night: night ? '1' : '0' } })} />)}
      <Heading3 style={{ paddingTop: 12 }}>Before building more</Heading3>
      <Button label="Drawing test" onPress={() => router.push('/drawing-test')} />
      <Small>Draws the same clips two ways and measures how smoothly each one runs on this phone.</Small>
    </ScrollView>
  );
}

export default function Index() {
  const [night, setNight] = useState(false);
  return (
    <NightContext value={night}>
      <StatusBar night={night} />
      <Menu night={night} onNight={setNight} />
    </NightContext>
  );
}
