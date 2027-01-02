// The practice mystery, one page for each step. The step is saved before the page changes.
import { bridgeWhole, pictures, travellers, type Mood, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { buzz } from '@/clips/buzz';
import { other, sawStop, type Practice, type Which } from '@/game/practice';
import { practiceStore } from '@/game/practice-store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Tap, TextButton, Tick, TopBar, openLook, OPEN_EDGE } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Body, Display, Heading3, Small } from '@/ui/text';
import { Walkers } from '@/ui/walkers';
import { CHARACTERS, isMole, notThem, opening, PRACTICE, reasonTitle, recap, saw, suspectButton, watchButton, why, youSaid } from '@/words/practice';

/** A phone with little height, such as an iPhone SE: smaller pictures, so the news and the choice come sooner. */
const SHORT_UNDER = 700;
const nameOf = (shoe: ShoeId) => travellers[shoe].name;
const home = () => router.dismissTo('/');
const skip = () => {
  home();
  practiceStore.leave();
};

type Props = { practice: Practice; you: ShoeId };

export function PracticeScreen({ practice, you }: Props) {
  // A new page starts at its top, with nothing chosen.
  switch (practice.at) {
    case 'night1': return <Night1 practice={practice} you={you} />;
    case 'breakfast': return <Breakfast practice={practice} />;
    case 'night2': return <Night2 practice={practice} />;
    case 'vote': return <Vote practice={practice} />;
    case 'reveal': return <Reveal practice={practice} />;
  }
}

const SkipButton = () => <TextButton label={PRACTICE.skip} onPress={skip} />;

/** A card that comes up into place. With Reduce Motion it's simply there. */
function Rise({ children, after = 0 }: { children: ReactNode; after?: number }) {
  return <Animated.View entering={FadeInDown.delay(after).duration(320)}>{children}</Animated.View>;
}

function Box({ children, colour, label }: { children: ReactNode; colour?: string; label?: string }) {
  const c = useColours();
  const ink = colour === undefined ? c.t : colour === c.mine ? c.white : c.ink;
  return (
    <View accessible style={{ backgroundColor: colour ?? c.card, borderRadius: tokens.radius.box, paddingVertical: 10, paddingHorizontal: 15, gap: 3 }}>
      {label !== undefined && <Body size={14} weight={800} line={1.2} colour={ink}>{label}</Body>}
      {typeof children === 'string' ? <Body weight={700} colour={ink}>{children}</Body> : children}
    </View>
  );
}

const Confirmed = ({ children }: { children: string }) => <Box label={PRACTICE.confirmed}>{children}</Box>;
const OnlyYou = ({ children }: { children: string }) => {
  const c = useColours();
  return <Box label={PRACTICE.onlyYou} colour={c.mine}>{children}</Box>;
};

/** The night's news, over the blown bridge. */
function Bridge({ title, news, back }: { title: string; news: string; back?: boolean }) {
  const c = useColours();
  const { width, height, stacked, insets } = useLayout();
  const tall = stacked || height < SHORT_UNDER ? 120 : 220;
  const bridge = useMemo(() => bridgeWhole(pictures.bridgeBlownNight, width, tall), [width, tall]);
  return (
    <View>
      <View style={{ backgroundColor: tokens.colour.sceneNight.sky }}>
        <TopBar title={title} home={!back} onBack={home} />
        <View style={{ height: tall, overflow: 'hidden' }}><Picture drawing={bridge} width={width} height={tall} fit="slice-top" /></View>
      </View>
      <View style={{ marginTop: -14, marginHorizontal: insets.left + tokens.space.side, backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingVertical: 8, paddingHorizontal: 15, transform: [{ rotate: '-1.5deg' }] }}>
        <Body weight={800} size={18} line={1.2} colour={c.ink} center accessibilityRole="header">{news}</Body>
      </View>
    </View>
  );
}

/** The two suspects side by side. One above the other with large text. */
function Suspects({ pair, label, chosen, onChoose }: { pair: Practice['pair']; label: string; chosen: Which | null; onChoose: (one: Which) => void }) {
  const c = useColours();
  const { height, stacked } = useLayout();
  const size = height < SHORT_UNDER && !stacked ? 68 : 92;
  const edge = chosen === null ? OPEN_EDGE : 0;
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? 'column' : 'row', gap: tokens.space.pair }}>
      {pair.map((shoe, i) => {
        const on = chosen === i;
        return (
          <Tap
            key={shoe}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={nameOf(shoe)}
            onPress={() => onChoose(i as Which)}
            style={[{ flex: stacked ? undefined : 1, borderRadius: tokens.radius.card, alignItems: 'center', gap: 2, paddingVertical: 10 - edge, paddingHorizontal: 8 - edge, backgroundColor: on ? c.on : c.card }, edge > 0 && openLook(c)]}>
            <View style={{ backgroundColor: c.tile, borderRadius: 18, padding: 4 }}><Picture drawing={travellers[shoe].stand[on ? 'nervous' : 'neutral'] ?? travellers[shoe].stand.neutral} width={size} height={size} /></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {on && <Tick size={1} />}
              <Body weight={800} colour={on ? c.ont : c.t}>{nameOf(shoe)}</Body>
            </View>
            <Small colour={on ? c.ont : c.mut}>{label}</Small>
          </Tap>
        );
      })}
    </View>
  );
}

/** A question about the two, and the one button that answers it. Until one is chosen it's pale, says what's missing and goes there. */
function useChoice(button: (name: string) => string, missing: string, pair: Practice['pair'], answer: (one: Which) => void) {
  const [chosen, setChosen] = useState<Which | null>(null);
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const press = () => (chosen === null ? page.current?.scrollToEnd() : answer(chosen));
  return { chosen, setChosen, page, button: <Button label={chosen === null ? missing : button(nameOf(pair[chosen]!))} pale={chosen === null} onPress={press} /> };
}

function Ask({ title, about }: { title: string; about: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Display size={tokens.size.h2} accessibilityRole="header">{title}</Display>
      <Body>{about}</Body>
    </View>
  );
}

function Night1({ practice, you }: Props) {
  const { pair, rest } = practice;
  const { width, height, side, stacked } = useLayout();
  const words = PRACTICE.night1;
  const choice = useChoice(suspectButton, PRACTICE.choose, pair, (one) => {
    practiceStore.next('night1', one);
  });
  return (
    <Page scroller={choice.page} buttons={<>{choice.button}<SkipButton /></>}>
      <Bridge title={words.title} news={PRACTICE.sabotage} back />
      <Content gap={12} style={{ paddingTop: 14 }}>
        {height >= SHORT_UNDER && !stacked && <Walkers shoes={[you, ...pair, ...rest]} walking={false} width={width - 2 * side} />}
        <Body>{PRACTICE.intro}</Body>
        <Rise><Confirmed>{opening(nameOf(pair[0]), nameOf(pair[1]))}</Confirmed></Rise>
        <Body>{PRACTICE.notProof}</Body>
        <Ask title={words.ask} about={words.about} />
        <Suspects pair={pair} label={words.label} chosen={choice.chosen} onChoose={choice.setChosen} />
      </Content>
    </Page>
  );
}

function Reaction({ shoe, mood, children }: { shoe: ShoeId; mood: Mood; children: string }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <View accessible style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: 12, backgroundColor: c.card, borderRadius: tokens.radius.card, padding: 12 }}>
      <View style={{ backgroundColor: c.tile, borderRadius: 18, padding: 4 }}><Picture drawing={travellers[shoe].stand[mood] ?? travellers[shoe].stand.neutral} width={72} height={72} /></View>
      <Body weight={600} line={1.3} style={stacked ? undefined : { flex: 1 }}>{children}</Body>
    </View>
  );
}

function Breakfast({ practice }: { practice: Practice }) {
  const { pair } = practice;
  const suspected = practice.suspect!;
  const words = PRACTICE.breakfast;
  const choice = useChoice(watchButton, PRACTICE.chooseWatch, pair, (one) => {
    practiceStore.next('breakfast', one);
    buzz('heavy');
  });
  return (
    <Page scroller={choice.page} buttons={<>{choice.button}<SkipButton /></>}>
      <TopBar title={words.title} home />
      <Content gap={12}>
        <Body>{youSaid(nameOf(pair[suspected]))}</Body>
        <Rise><Reaction shoe={pair[suspected]} mood="shocked">{CHARACTERS[pair[suspected]].suspected}</Reaction></Rise>
        <Rise after={250}><Reaction shoe={pair[other(suspected)]} mood="innocent">{CHARACTERS[pair[other(suspected)]].spared}</Reaction></Rise>
        <Ask title={words.ask} about={words.about} />
        <Suspects pair={pair} label={words.label} chosen={choice.chosen} onChoose={choice.setChosen} />
      </Content>
    </Page>
  );
}

function Night2({ practice }: { practice: Practice }) {
  const { pair } = practice;
  const words = PRACTICE.night2;
  return (
    <Page buttons={<><Button label={words.next} onPress={() => practiceStore.next('night2')} /><SkipButton /></>}>
      <Bridge title={words.title} news={PRACTICE.again} />
      <Content gap={12} style={{ paddingTop: 16 }}>
        <View style={{ gap: 6 }}>
          <Heading3>{words.claims}</Heading3>
          {pair.map((shoe) => <Box key={shoe}>{`${nameOf(shoe)}: "${words.claim}"`}</Box>)}
        </View>
        <Rise after={300}><OnlyYou>{saw(nameOf(pair[practice.watch!]), sawStop(practice))}</OnlyYou></Rise>
        <Rise after={600}><Confirmed>{words.stopped}</Confirmed></Rise>
      </Content>
    </Page>
  );
}

function Vote({ practice }: { practice: Practice }) {
  const { pair } = practice;
  const words = PRACTICE.vote;
  const choice = useChoice(() => words.button, PRACTICE.chooseAccused, pair, (one) => {
    practiceStore.next('vote', one);
    buzz('rigid');
  });
  return (
    <Page scroller={choice.page} buttons={<>{choice.button}<SkipButton /></>}>
      <TopBar title={words.title} home />
      <Content gap={12}>
        <Confirmed>{recap(nameOf(pair[0]), nameOf(pair[1]))}</Confirmed>
        <OnlyYou>{saw(nameOf(pair[practice.watch!]), sawStop(practice))}</OnlyYou>
        <Ask title={words.ask} about={words.about} />
        <Suspects pair={pair} label={words.label} chosen={choice.chosen} onChoose={choice.setChosen} />
      </Content>
    </Page>
  );
}

function Reveal({ practice }: { practice: Practice }) {
  const c = useColours();
  const { height, stacked } = useLayout();
  const { pair, mole } = practice;
  const words = PRACTICE.reveal;
  const right = practice.vote === mole;
  const [moleName, innocent] = [nameOf(pair[mole]), pair[other(mole)]];
  const size = stacked || height < SHORT_UNDER ? 100 : 150;
  return (
    <Page buttons={<><Button label={words.again} onPress={practiceStore.start} /><TextButton label={words.home} onPress={skip} /></>}>
      <TopBar title={words.title} home />
      <Content gap={12}>
        <Rise>
          <View accessible style={{ backgroundColor: c.orange, borderRadius: tokens.radius.card, padding: 14, alignItems: 'center', gap: 4 }}>
            <Display size={tokens.size.h2} colour={c.ink} center accessibilityRole="header">{right ? words.right : words.wrong}</Display>
            <Picture drawing={travellers[pair[mole]].stand.laughing ?? travellers[pair[mole]].stand.neutral} width={size} height={size} />
            <Body weight={800} size={18} colour={c.ink} center>{right ? isMole(moleName) : `${notThem(nameOf(innocent))} ${isMole(moleName)}`}</Body>
          </View>
        </Rise>
        <Box>{why(nameOf(pair[practice.watch!]), moleName, sawStop(practice))}</Box>
        <Box label={reasonTitle(nameOf(innocent))}>{CHARACTERS[innocent].reason}</Box>
        <Box label={words.full}>{words.promise}</Box>
      </Content>
    </Page>
  );
}
