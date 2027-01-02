import type { Line, Seat } from '@trust-no-sole/engine';
import { useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Group, useAsking } from '@/ui/asking';
import { Button, Tap, TextButton, Tick, TopBar } from '@/ui/controls';
import { Part } from '@/ui/guide-part';
import { Content, Page } from '@/ui/page';
import { others, Picker, Portrait, spoken } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { Body, Display } from '@/ui/text';
import { Tricks } from '@/ui/tricks';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { roadNow } from '@/words/road';
import { aboutName, answerWords, dayChoice, left, moodOf, ownWords, spokenLine, statements, TALK } from '@/words/talk';
import { TRICKS } from '@/words/tricks';

/** What's open over the talk. `to` and `day` are set when you're saying who you spied on. */
type Saying = { who: Seat | null; to: number | null; day: number; chosen: Line | null };

const FACE = 40;
const GAP = 10;

export function Talk({ game }: { game: Seen }) {
  const { view } = game;
  const next = useNext('talk');
  const notes = useNotes();
  const [saying, setSaying] = useState<Saying | null>(null);
  const [tricks, setTricks] = useState(false);
  const { stacked } = useLayout();
  const { page, ask, answered, group } = useAsking();
  const said = view.said;
  const tonight = said.flatMap((one, i) => (one.night === view.day ? [i] : []));
  const { answer, sayLeft } = view.you;
  const lastDay = view.day === view.balance.days;

  const inside = saying !== null || tricks;
  const many = tonight.length;
  const toWhom = saying?.who;
  // A page inside the talk opens at its top. In the talk, a new line comes into sight by itself.
  useEffect(() => {
    if (inside) page.current?.scrollTo({ y: 0, animated: false });
    else if (many) page.current?.scrollToEnd({ animated: false });
  }, [inside, toWhom, many, page]);

  const back = () => {
    answered();
    if (tricks) return setTricks(false);
    // From the sentences to the faces, then to the talk.
    setSaying((one) => (one && one.who !== null ? { ...one, who: null, chosen: null } : null));
  };
  // Android's own back, and an iPhone's swipe, mustn't leave the talk from a page inside it.
  const navigation = useNavigation();
  useLayoutEffect(() => {
    if (!inside) return;
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: undefined });
  }, [inside, navigation]);
  useEffect(() => {
    if (!inside) return;
    const heard = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => heard.remove();
  });

  const start = (to: number | null = null, day = view.day) => {
    notes.close();
    setSaying({ who: null, to, day, chosen: null });
  };
  const sayIt = () => {
    if (!saying?.chosen) {
      notes.close();
      return ask('talk');
    }
    store.say(saying.chosen, saying.to);
    setSaying(null);
  };
  const yourNotes = <YourNotes game={game} holding={notes} />;

  if (tricks) {
    return (
      <Page scroller={page} buttons={yourNotes}>
        <TopBar title={TRICKS.title} onBack={back} />
        <Content><Tricks /></Content>
      </Page>
    );
  }

  if (saying && saying.who === null) {
    return (
      <Page scroller={page} buttons={yourNotes}>
        <TopBar title={TALK.say} onBack={back} />
        <Content middle>
          <Display size={tokens.size.h1}>{TALK.who}</Display>
          <Body>{TALK.about}</Body>
          <View style={{ paddingTop: 10 }}>
            <Picker choices={others(view.players, view.seat)} chosen={[]} columns={3} onChoose={([who]) => setSaying({ ...saying, who: who ?? null })} />
          </View>
        </Content>
      </Page>
    );
  }

  if (saying && saying.who !== null) {
    const { who, to, day, chosen } = saying;
    const player = view.players[who]!;
    // Asked who you spied on: only what you saw, on that day.
    const all = statements(who, day).filter((line) => to === null || line.type === 'claim');
    const row = (line: Line) => {
      const on = JSON.stringify(line) === JSON.stringify(chosen);
      return (
        <Choice key={JSON.stringify(line)} label={ownWords(line, view)} on={on} framed={group('talk').message !== null} onPress={() => {
          answered();
          setSaying({ ...saying, chosen: line });
        }} />
      );
    };
    const ofNoDay = (line: Line) => line.type === 'accuse' || line.type === 'trust';
    const about = all.filter((line): boolean => ofNoDay(line));
    const ofDay = all.filter((line): boolean => !ofNoDay(line));
    return (
      <Page scroller={page} buttons={<>{yourNotes}<Button label={TALK.sayIt} onPress={sayIt} /></>}>
        <TopBar title={TALK.say} onBack={back} />
        <Content gap={GAP}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 6 }}>
            <Portrait player={player} size={64} />
            <Display size={tokens.size.h2} accessibilityRole="header" style={{ flexShrink: 1 }}>{aboutName(player.name)}</Display>
          </View>
          <Group {...group('talk')} gap={GAP}>
            {about.map(row)}
            {to === null && view.days.length > 1 && <Days days={view.days.length} day={day} onChoose={(one) => setSaying({ ...saying, day: one, chosen: null })} />}
            {ofDay.map(row)}
          </Group>
        </Content>
      </Page>
    );
  }

  const more = sayLeft > 0 && <Button second label={TALK.say} under={lastDay ? left(sayLeft) : undefined} onPress={() => start()} />;
  const on = <Button label={lastDay ? 'Vote now' : 'Continue'} onPress={() => {
    notes.close();
    next();
  }} />;
  return (
    <Page
      scroller={page}
      buttons={
        <>
          {yourNotes}
          {!more ? on : stacked ? <>{more}{on}</> : (
            <View style={{ flexDirection: 'row', gap: 9 }}>
              <View style={{ flex: 1, justifyContent: 'center' }}>{more}</View>
              <View style={{ flex: 1, justifyContent: 'center' }}>{on}</View>
            </View>
          )}
        </>
      }>
      <TopBar title={TALK.title} help="vote" />
      <Content><Part><RoadBar road={roadNow(view)} rome={view.balance.rome} /></Part></Content>
      <Content style={{ paddingTop: 16 }}>
        <Part spot="talk" style={{ gap: 14 }}>
          {many === 0 && <Body>{TALK.empty}</Body>}
          {tonight.map((i) => {
            const one = said[i]!;
            const toYou = answer?.to === i;
            return (
              <View key={i} style={{ gap: 8 }}>
                <Bubble player={view.players[one.seat]!} line={one.line} text={spokenLine(said, i, view)} yours={one.seat === view.seat} asking={toYou} />
                {toYou && (
                  <View style={{ gap: 7, marginLeft: FACE + GAP }}>
                    {answer.spied !== null && <Choice label={TALK.spied} opens onPress={() => start(i, answer.spied!)} />}
                    {answer.lines.map((line) => <Choice key={JSON.stringify(line)} label={answerWords(line, view)} onPress={() => store.say(line, i)} />)}
                    {answer.lines.some((line) => line.type === 'trick') && <TextButton label={TALK.trick} onPress={() => {
                      notes.close();
                      setTricks(true);
                    }} />}
                  </View>
                )}
              </View>
            );
          })}
        </Part>
      </Content>
    </Page>
  );
}

/** One line of the talk. Yours sit on the right. An outline means it's to you. */
function Bubble({ player, line, text, yours, asking }: { player: Seen['view']['players'][number]; line: Line; text: string; yours: boolean; asking: boolean }) {
  const c = useColours();
  const colour = yours ? c.maint : c.t;
  return (
    <View accessible accessibilityLabel={`${yours ? TALK.you : spoken(player)}: ${text}`} style={{ flexDirection: yours ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: GAP }}>
      <Portrait player={player} size={FACE} mood={moodOf(line)} />
      <View style={{ flexShrink: 1, borderRadius: 18, borderWidth: 3, borderColor: asking ? c.t : 'transparent', backgroundColor: yours ? c.main : c.soft, paddingHorizontal: 12, paddingVertical: 6 }}>
        <Body size={16} line={1.25} weight={800} colour={colour}>{yours ? TALK.you : player.name}</Body>
        <Body size={16} line={1.3} colour={colour}>{text}</Body>
      </View>
    </View>
  );
}

/** A whole sentence you can tap. With `on` it's one of a set, and with `opens` it leads on. */
function Choice({ label, on, opens, framed, onPress }: { label: string; on?: boolean; opens?: boolean; framed?: boolean; onPress: () => void }) {
  const c = useColours();
  const ring = on !== undefined;
  return (
    <Tap
      onPress={onPress}
      accessibilityRole={ring ? 'radio' : 'button'}
      accessibilityState={ring ? { checked: on } : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderRadius: 18, borderWidth: 3, borderColor: on ? c.t : 'transparent', backgroundColor: framed ? c.bg : c.soft, paddingHorizontal: 13, paddingVertical: 8 }}>
      <Body size={16} line={1.3} weight={ring ? 500 : 700} style={{ flex: 1 }}>{label}</Body>
      {ring && (
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.t, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.main : 'transparent' }}>
          {on && <Tick size={1} />}
        </View>
      )}
      {opens && <Svg width={10} height={16} viewBox="0 0 10 16"><Path d="M2 2l6 6-6 6" fill="none" stroke={c.t} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></Svg>}
    </Tap>
  );
}

/** Which day a sentence is about. */
function Days({ days, day, onChoose }: { days: number; day: number; onChoose: (day: number) => void }) {
  const c = useColours();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {Array.from({ length: days }, (_, i) => i + 1).map((one) => (
        <Tap key={one} onPress={() => onChoose(one)} accessibilityState={{ selected: one === day }} style={{ flexGrow: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: one === day ? c.main : c.soft }}>
          <Body size={16} weight={700} colour={one === day ? c.maint : c.t}>{dayChoice(one, days)}</Body>
        </Tap>
      ))}
    </View>
  );
}
