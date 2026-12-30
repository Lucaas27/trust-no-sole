import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { View } from 'react-native';

import { tokens, useLayout } from '@/theme';
import { Button } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Body } from '@/ui/text';
import { Walkers } from '@/ui/walkers';

export function Welcome() {
  const { width, height, stacked } = useLayout();
  const tall = stacked ? 300 : Math.round(height * 0.66);
  const logo = Math.min(290, height * 0.34);
  return (
    <Page buttons={<Button label="Play" onPress={() => router.push('/shoe')} />}>
      <View style={{ height: tall, backgroundColor: tokens.colour.sceneDay.sky, overflow: 'hidden' }}>
        <Picture drawing={pictures.romeDay} width={width} height={tall} fit="slice-bottom" />
        <View accessible accessibilityRole="header" accessibilityLabel="Trust No Sole" style={{ position: 'absolute', top: height * 0.07, left: (width - logo) / 2 }}>
          <Picture drawing={pictures.logoDay} width={logo} height={(logo * 299) / 615} />
        </View>
        <View style={{ position: 'absolute', left: 3, bottom: 9 }}><Walkers shoes={['stan', 'magda', 'bramble', 'juno', 'pip', 'otto']} walking width={width - 6} /></View>
      </View>
      <Content style={{ paddingTop: 16 }}>
        <Body size={18} weight={700} center>{'Six of you are travelling to Rome.\nOne of you is the mole.'}</Body>
      </Content>
    </Page>
  );
}
