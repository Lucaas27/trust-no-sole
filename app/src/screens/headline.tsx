import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { View } from 'react-native';

import { headline, trip } from '@/samples';
import { tokens, useColours, useLayout, useNight } from '@/theme';
import { Button, Portrait } from '@/ui/controls';
import { PeekCover } from '@/ui/cover';
import { Page } from '@/ui/page';
import { Body, Display, Heading3 } from '@/ui/text';
import { useHolding } from '@/use-holding';

function Count({ n, what }: { n: number; what: string }) {
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Display size={tokens.size.counts} line={1.05}>{n}</Display>
      <Body weight={700}>{what}</Body>
    </View>
  );
}

export function Headline() {
  const c = useColours();
  const night = useNight();
  const { width, height, small, stacked, side, insets, display } = useLayout();
  const cover = useHolding('peek');
  const tall = stacked ? 270 : Math.round(height * (small ? 0.31 : 0.395));
  const top = insets.top + (small ? 26 : 32);
  const big = Math.min(tokens.size.headlineDistance, (width * 0.135) / display);
  const scene = night ? tokens.colour.sceneNight : tokens.colour.sceneDay;
  return (
    <Page
      scrollButtons={small}
      buttons={
        <>
          <PeekCover label="Only for you" holding={cover}>
            {headline.saw.map((line) => <Display key={line} size={tokens.size.h2InCover} colour={c.ink}>{line}</Display>)}
            <Heading3 colour={c.ink}>{headline.plan[0]}</Heading3>
            <Body colour={c.ink}>{headline.plan[1]}</Body>
          </PeekCover>
          <Button label="Continue" onPress={router.back} />
        </>
      }>
      <View style={{ height: tall, backgroundColor: scene.sky, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top, left: 0 }}>
          <Picture drawing={night ? pictures.bridgeBlownNight : pictures.bridgeBlownDay} width={width} height={tall - top} fit="slice-top" />
        </View>
        <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ paddingTop: insets.top, paddingHorizontal: stacked ? 14 : 0 }}>{`The Headline, day ${headline.day}`}</Display>
      </View>
      <View style={{ paddingHorizontal: side, paddingTop: 10, gap: 9 }}>
        <Display size={big} line={1.05} spacing={-0.03}>
          {`${headline.covered} km `}
          <Display size={big * 0.42} spacing={0}>today</Display>
        </Display>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 2 }}>
          <Count n={headline.slippedAway} what="slipped away" />
          <Count n={headline.lied} what="lied" />
        </View>
        <View style={{ backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingVertical: 9, paddingHorizontal: 15, transform: [{ rotate: '-1.5deg' }] }}>
          <Body weight={800} size={18} line={1.2} colour={c.ink}>The mole blew up the bridge</Body>
          <View style={{ marginVertical: 2 }}><Display size={27} line={1.05} colour={c.ink}>{`${headline.lost} km lost`}</Display></View>
          <Body weight={600} colour={c.ink}>{`${headline.left} km to Rome`}</Body>
        </View>
        {/* An open cover hides what everyone said, so the two are never read together. */}
        <View style={{ gap: 12, opacity: cover.open && !stacked ? 0 : 1 }}>
          <Heading3>All six say they stayed</Heading3>
          <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', columnGap: small ? 3 : 7, rowGap: 14 }}>
            {trip.everyone.map((p) => (
              <View key={p.name} accessible accessibilityLabel={`${p.name}${p.bot ? ', bot' : ''}`} style={stacked ? { flexDirection: 'row', alignItems: 'center', gap: 12 } : { width: small ? 45 : 47, alignItems: 'center', gap: 2 }}>
                <Portrait player={p} />
                <Body weight={600} size={tokens.size.headlineName} numberOfLines={1} style={stacked ? undefined : { width: 60, textAlign: 'center' }}>{p.name}</Body>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Page>
  );
}
