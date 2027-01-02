// The practice mystery, one page for each step. The step is saved before the page changes.
// Four kinds of knowledge look different everywhere: confirmed (a solid card), your own sightings (green),
// what the others say (speech) and opinions (a dashed edge).
import { bridgeWhole, lightOrder, moleLayers, moleScale, pictures, travellers, unmaskFrame, unmasking, type Mood, type ShoeId } from '@trust-no-sole/art';
import { Picture, SvgScene } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { buzz } from '@/clips/buzz';
import { isCalm } from '@/clips/calm';
import { answer, candidates, counts, fibberOf, moleOf, opening, picks, SEATS, sightings, spiedOn, stopped, verdict, type Night, type Practice, type Seat, type Who } from '@/game/practice';
import { practiceStore } from '@/game/practice-store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Tap, TextButton, Tick, TopBar, openLook, OPEN_EDGE } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Points, RomeRoad, TurnSign, type DayLook } from '@/ui/practice-art';
import { Body, Display, Lie, Small } from '@/ui/text';
import {
  accuseButton, alwaysWent, caughtStopping, counted, FACE, fibbed, fibberCleared, isMole, keptGoing, leftOver, leftTwo, pointed, PRACTICE, relieved, saw, shareLine, spyButton, suspects, thinkLine, trustLine,
} from '@/words/practice';

/** A phone with little height, such as an iPhone SE: smaller pictures, so the news and the choice come sooner. */
const SHORT_UNDER = 700;
const home = () => router.dismissTo('/');
const skip = () => {
  home();
  practiceStore.leave();
};

type Props = { practice: Practice };

export function PracticeScreen({ practice }: Props) {
  // A new page starts at its top, with nothing chosen.
  switch (practice.at) {
    case 'intro': return <Intro practice={practice} />;
    case 'night1': return <Night1 practice={practice} />;
    case 'news1': return <News practice={practice} night={1} />;
    case 'talk':
    case 'said': return <Talk practice={practice} />;
    case 'morning': return <Morning practice={practice} />;
    case 'news2': return <News practice={practice} night={2} />;
    case 'vote': return <Vote practice={practice} />;
    case 'reveal': return <Reveal practice={practice} />;
  }
}

const shoeOf = (p: Practice, seat: Seat): ShoeId => p.four[seat];
const nameOf = (p: Practice, seat: Seat) => travellers[shoeOf(p, seat)].name;
const whoName = (p: Practice, who: Who) => (who === 'you' ? PRACTICE.you : nameOf(p, who));

const SkipButton = () => <TextButton label={PRACTICE.skip} onPress={skip} />;
const Next = ({ practice, label = PRACTICE.next }: Props & { label?: string }) => (
  <>
    <Button label={label} onPress={() => practiceStore.next(practice.at)} />
    <SkipButton />
  </>
);

/** A card that comes up into place. With Reduce Motion it's simply there. */
function Rise({ children, after = 0 }: { children: ReactNode; after?: number }) {
  return <Animated.View entering={FadeInDown.delay(after).duration(320)}>{children}</Animated.View>;
}

function Face({ shoe, mood = 'neutral', size = 48 }: { shoe: ShoeId; mood?: Mood; size?: number }) {
  const c = useColours();
  return (
    <View style={{ backgroundColor: c.tile, borderRadius: size / 3, padding: 4 }}>
      <Picture drawing={travellers[shoe].stand[mood] ?? travellers[shoe].stand.neutral} width={size} height={size} />
    </View>
  );
}

/** What is confirmed, or yours alone when `mine`. */
function Box({ label, mine, children, spoken }: { label: string; mine?: boolean; children: ReactNode; spoken?: string }) {
  const c = useColours();
  const ink = mine ? c.white : c.t;
  return (
    <View accessible accessibilityLabel={spoken && `${label}. ${spoken}`} style={{ backgroundColor: mine ? c.mine : c.card, borderRadius: tokens.radius.box, paddingVertical: 9, paddingHorizontal: 14, gap: 4 }}>
      <Body size={13} weight={800} line={1.2} colour={ink}>{label}</Body>
      {typeof children === 'string' ? <Body weight={700} line={1.3} colour={ink}>{children}</Body> : children}
    </View>
  );
}

/** Something a traveller says. It may be false. */
function Says({ shoe, name, mood, line }: { shoe?: ShoeId; name: string; mood?: Mood; line: string }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <View accessible accessibilityLabel={`${name}: "${line}"`} style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: 8 }}>
      {shoe && <Face shoe={shoe} mood={mood} size={40} />}
      <View style={{ flexShrink: 1, backgroundColor: c.card, borderRadius: 18, borderBottomLeftRadius: 4, paddingVertical: 8, paddingHorizontal: 14 }}>
        <Body size={13} weight={800} line={1.2} colour={c.mut}>{name}</Body>
        <Body weight={700} line={1.3}>{line}</Body>
      </View>
    </View>
  );
}

/** A face pulled at the table: an opinion, never evidence. */
function Pulls({ practice, seat, mood, line }: { practice: Practice; seat: Seat; mood: Mood; line: string }) {
  const c = useColours();
  return (
    <View accessible accessibilityLabel={`${nameOf(practice, seat)}: ${line}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: c.line, borderRadius: 18, padding: 6 }}>
      <Face shoe={shoeOf(practice, seat)} mood={mood} size={40} />
      <Body weight={700} line={1.3} style={{ flexShrink: 1 }}>{line}</Body>
    </View>
  );
}

const Heading = ({ children }: { children: string }) => {
  const { height } = useLayout();
  return <Display size={height < SHORT_UNDER ? 20 : tokens.size.h2} accessibilityRole="header">{children}</Display>;
};

/** One or two of the four, as cards: two by two, or one under the other with large text. */
function Pick({ practice, chosen, many, onChoose, under }: { practice: Practice; chosen: readonly Seat[]; many?: boolean; onChoose: (seat: Seat) => void; under?: (seat: Seat) => { shown: ReactNode; spoken: string } }) {
  const c = useColours();
  const { stacked, height } = useLayout();
  const edge = chosen.length === 0 ? OPEN_EDGE : 0;
  const short = height < SHORT_UNDER;
  return (
    <View accessibilityRole={many ? undefined : 'radiogroup'} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: tokens.space.pair }}>
      {SEATS.map((seat) => {
        const on = chosen.includes(seat);
        const extra = under?.(seat);
        return (
          <Tap
            key={seat}
            accessibilityRole={many ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            accessibilityLabel={extra ? `${nameOf(practice, seat)}. ${extra.spoken}` : nameOf(practice, seat)}
            onPress={() => onChoose(seat)}
            style={[{ width: stacked ? '100%' : '48.5%', borderRadius: tokens.radius.card, paddingVertical: 6 - edge, paddingHorizontal: 6 - edge, gap: 4, backgroundColor: on ? c.on : c.card }, edge > 0 && openLook(c)]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Face shoe={shoeOf(practice, seat)} mood={on ? 'nervous' : 'neutral'} size={short ? 36 : 48} />
              <Body weight={800} colour={on ? c.ont : c.t} style={{ flexShrink: 1 }}>{nameOf(practice, seat)}</Body>
              {on && <Tick size={1} />}
            </View>
            {extra?.shown}
          </Tap>
        );
      })}
    </View>
  );
}

function Intro({ practice }: Props) {
  const words = PRACTICE.intro;
  const { height } = useLayout();
  const size = height < SHORT_UNDER ? 54 : 66;
  return (
    <Page buttons={<Next practice={practice} label={words.next} />}>
      <TopBar title={words.title} home />
      <Content gap={18} middle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {SEATS.map((seat) => (
            <Rise key={seat} after={seat * 120}>
              <View accessible accessibilityLabel={nameOf(practice, seat)} style={{ alignItems: 'center', gap: 2 }}>
                <Face shoe={shoeOf(practice, seat)} size={size} />
                <Body size={14} weight={800}>{nameOf(practice, seat)}</Body>
              </View>
            </Rise>
          ))}
        </View>
        <View style={{ gap: 4 }}>
          <Display size={tokens.size.h2} center accessibilityRole="header">{words.mole}</Display>
          <Body weight={700} center>{words.you}</Body>
        </View>
        <RomeRoad days={['lit', 'lit', 'ahead', 'ahead', 'ahead']} />
      </Content>
    </Page>
  );
}

function Night1({ practice }: Props) {
  const words = PRACTICE.night1;
  const [chosen, setChosen] = useState<Seat | null>(null);
  const press = () => {
    if (chosen === null) return;
    practiceStore.next('night1', chosen);
    buzz('heavy');
  };
  return (
    <Page buttons={<><Button label={chosen === null ? words.choose : spyButton([nameOf(practice, chosen)])} pale={chosen === null} onPress={press} /><SkipButton /></>}>
      <TopBar title={words.title} home />
      <Content gap={14}>
        <Heading>{words.ask}</Heading>
        <Pick practice={practice} chosen={chosen === null ? [] : [chosen]} onChoose={setChosen} />
        <Body weight={700} center>{words.note}</Body>
      </Content>
    </Page>
  );
}

/** The night's news, over the blown bridge. */
function Bridge({ title, news }: { title: string; news: string }) {
  const c = useColours();
  const { width, height, stacked, insets } = useLayout();
  const tall = stacked || height < SHORT_UNDER ? 72 : 140;
  const bridge = useMemo(() => bridgeWhole(pictures.bridgeBlownNight, width, tall), [width, tall]);
  return (
    <View>
      <View style={{ backgroundColor: tokens.colour.sceneNight.sky }}>
        <TopBar title={title} home />
        <View style={{ height: tall, overflow: 'hidden' }}><Picture drawing={bridge} width={width} height={tall} fit="slice-top" /></View>
      </View>
      <View style={{ marginTop: -14, marginHorizontal: insets.left + tokens.space.side, backgroundColor: c.orange, borderRadius: tokens.radius.box, paddingVertical: 8, paddingHorizontal: 15, transform: [{ rotate: '-1.5deg' }] }}>
        <Body weight={800} size={18} line={1.2} colour={c.ink} center accessibilityRole="header">{news}</Body>
      </View>
    </View>
  );
}

/** The Headline's two numbers, as signs: never who. */
function Counts({ practice, night }: Props & { night: Night }) {
  const c = useColours();
  const n = counts(practice, night);
  return (
    <Box label={PRACTICE.confirmed} spoken={`${counted(n.stopped, n.lied)} ${PRACTICE.news.you}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 18, rowGap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {Array.from({ length: n.stopped }, (_, i) => <TurnSign key={i} stopped colour={c.t} size={20} />)}
          <Body weight={800}>{`${n.stopped} stopped`}</Body>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {Array.from({ length: n.lied }, (_, i) => <Lie key={i} />)}
          <Body weight={800}>{`${n.lied} lied`}</Body>
        </View>
      </View>
      <Body size={14} weight={700}>{PRACTICE.news.you}</Body>
    </Box>
  );
}

/** What your own spying showed that night. */
function Sighted({ practice, night }: Props & { night: Night }) {
  const c = useColours();
  const seen = sightings(practice).filter((one) => one.night === night);
  const words = seen.map((one) => saw(nameOf(practice, one.seat), one.stopped));
  const spoken = [...words, night === 2 ? PRACTICE.news.spied : PRACTICE.news.trick].join(' ');
  return (
    <Box label={PRACTICE.onlyYou} mine spoken={spoken}>
      {seen.map((one, i) => (
        <View key={one.seat} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Face shoe={shoeOf(practice, one.seat)} size={34} />
          <TurnSign stopped={one.stopped} colour={c.white} />
          <Body weight={800} colour={c.white} style={{ flexShrink: 1 }}>{words[i]!}</Body>
        </View>
      ))}
      {night === 2 && <Body weight={800} colour={c.white}>{PRACTICE.news.spied}</Body>}
      {night === 1 && <Body size={13} line={1.25} colour={c.white}>{PRACTICE.news.trick}</Body>}
    </Box>
  );
}

function News({ practice, night }: Props & { night: Night }) {
  const words = PRACTICE.news;
  const days: DayLook[] = ['lost', night === 1 ? 'ahead' : 'lost', 'ahead', 'ahead', 'ahead'];
  const all = SEATS.map((seat) => nameOf(practice, seat)).join(', ');
  return (
    <Page buttons={<Next practice={practice} />}>
      <Bridge title={words.title} news={night === 1 ? words.sabotage : words.again} />
      <Content gap={10} style={{ paddingTop: 14 }}>
        <Rise><Counts practice={practice} night={night} /></Rise>
        <Rise after={200}><Sighted practice={practice} night={night} /></Rise>
        <View accessible accessibilityLabel={`${PRACTICE.claims}. ${all}: "${keptGoing}"`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {SEATS.map((seat) => <Face key={seat} shoe={shoeOf(practice, seat)} size={30} />)}
          <Says name={PRACTICE.claims} line={`"${keptGoing}"`} />
        </View>
        <RomeRoad days={days} caption={night === 1 ? PRACTICE.road.today : PRACTICE.road.lost} />
      </Content>
    </Page>
  );
}

function Talk({ practice }: Props) {
  const words = PRACTICE.talk;
  const { trust, think } = opening(practice);
  const done = practice.at === 'said';
  const clue = sightings(practice)[0]!;
  const mine = shareLine(nameOf(practice, clue.seat), clue.stopped);
  const say = (share: boolean) => {
    practiceStore.next('talk', share);
    buzz('medium');
  };
  const says = (seat: Seat, line: string, mood?: Mood) => <Says shoe={shoeOf(practice, seat)} name={nameOf(practice, seat)} line={line} mood={mood} />;
  const said = done ? answer(practice) : null;
  return (
    <Page
      buttons={done ? <Next practice={practice} /> : (
        <>
          <Button label={`Say: "${mine}"`} onPress={() => say(true)} />
          <Button label={words.keep} second onPress={() => say(false)} />
          <SkipButton />
        </>
      )}>
      <TopBar title={words.title} home />
      <Content gap={10}>
        <Small>{PRACTICE.claims}</Small>
        {says(trust.by, trustLine(nameOf(practice, trust.about)))}
        <Rise after={250}>{says(think.by, thinkLine(nameOf(practice, think.about)))}</Rise>
        {!done && <Display size={20} center>{words.lie}</Display>}
        {said && said.kind !== 'kept' && (
          <Rise>
            <View accessible accessibilityLabel={`${PRACTICE.you}: "${mine}"`} style={{ alignSelf: 'flex-end', maxWidth: '90%' }}>
              <Box label={PRACTICE.you}>{mine}</Box>
            </View>
          </Rise>
        )}
        {said?.kind === 'stop' && (
          <>
            <Rise after={250}>{says(said.about, words.denied, 'shocked')}</Rise>
            <Rise after={500}>{says(said.accuses.by, thinkLine(nameOf(practice, said.accuses.about)))}</Rise>
          </>
        )}
        {said?.kind === 'went' && (
          <>
            <Rise after={250}><Pulls practice={practice} seat={said.about} mood="laughing" line={relieved(nameOf(practice, said.about))} /></Rise>
            <Rise after={500}>{says(said.accuses.by, thinkLine(nameOf(practice, said.accuses.about)))}</Rise>
          </>
        )}
        {said && said.kind !== 'went' && (said.kind === 'kept' ? [said.face] : said.faces).map((one, i) => <Rise key={one.by} after={700 + 150 * i}><Pulls practice={practice} seat={one.by} mood={one.face} line={`"${FACE[one.face]}"`} /></Rise>)}
        {said?.kind === 'kept' && <Body weight={700} center>{words.kept}</Body>}
      </Content>
    </Page>
  );
}

function Morning({ practice }: Props) {
  const c = useColours();
  const words = PRACTICE.morning;
  const { stacked } = useLayout();
  const [chosen, setChosen] = useState<readonly Seat[]>([]);
  // A third choice takes the place of the first.
  const choose = (seat: Seat) => setChosen((now) => (now.includes(seat) ? now.filter((one) => one !== seat) : [...now, seat].slice(-2)));
  const press = () => {
    if (chosen.length < 2) return;
    practiceStore.next('morning', [chosen[0]!, chosen[1]!]);
    buzz('heavy');
  };
  return (
    <Page buttons={<><Button label={chosen.length < 2 ? words.choose : spyButton(chosen.map((seat) => nameOf(practice, seat)))} pale={chosen.length < 2} onPress={press} /><SkipButton /></>}>
      <TopBar title={words.title} home />
      <Content gap={10}>
        <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: c.line, borderRadius: tokens.radius.card, padding: 8, gap: 6 }}>
          <Body size={13} weight={800} line={1.2}>{`${words.picks}: ${PRACTICE.opinions}`}</Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6 }}>
            {picks(practice).map(({ by, about }) => (
              <View key={by} accessible accessibilityLabel={suspects(nameOf(practice, by), whoName(practice, about))} style={{ width: stacked ? '100%' : '48%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Face shoe={shoeOf(practice, by)} size={30} />
                <Points colour={c.mut} size={16} />
                {about === 'you' ? <View style={{ backgroundColor: c.on, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 }}><Body size={14} weight={800} colour={c.ont}>{PRACTICE.you}</Body></View> : <Face shoe={shoeOf(practice, about)} size={30} />}
              </View>
            ))}
          </View>
        </View>
        <Heading>{words.ask}</Heading>
        <Pick practice={practice} many chosen={chosen} onChoose={choose} />
        <Small center>{words.note}</Small>
      </Content>
    </Page>
  );
}

function Vote({ practice }: Props) {
  const c = useColours();
  const words = PRACTICE.vote;
  const [chosen, setChosen] = useState<Seat | null>(null);
  const press = () => {
    if (chosen === null) return;
    practiceStore.next('vote', chosen);
    buzz('rigid');
  };
  // Your own sightings, pinned on each.
  const pinned = (seat: Seat) => {
    const seen = sightings(practice).filter((one) => one.seat === seat);
    const said = seen.map((one) => `${PRACTICE.night(one.night)}: ${one.stopped ? PRACTICE.stopped : PRACTICE.went}`);
    return {
      spoken: seen.length ? `${PRACTICE.onlyYou}. ${said.join('. ')}` : words.none,
      shown: seen.length === 0 ? <Small colour={chosen === seat ? c.ont : c.mut}>{words.none}</Small> : (
        <View style={{ gap: 3 }}>
          {seen.map((one, i) => (
            <View key={one.night} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.mine, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 }}>
              <TurnSign stopped={one.stopped} colour={c.white} size={13} />
              <Body size={13} weight={800} colour={c.white} style={{ flexShrink: 1 }}>{said[i]!}</Body>
            </View>
          ))}
        </View>
      ),
    };
  };
  const [first, second] = [counts(practice, 1), counts(practice, 2)];
  return (
    <Page buttons={<><Button label={chosen === null ? words.choose : accuseButton(nameOf(practice, chosen))} pale={chosen === null} onPress={press} /><SkipButton /></>}>
      <TopBar title={words.title} home />
      <Content gap={10}>
        <Box label={PRACTICE.confirmed}>{`${PRACTICE.night(1)}: ${counted(first.stopped, first.lied)}\n${PRACTICE.night(2)}: ${counted(second.stopped, second.lied)}`}</Box>
        <Heading>{words.ask}</Heading>
        <Small>{words.sightings}</Small>
        <Pick practice={practice} chosen={chosen === null ? [] : [chosen]} onChoose={setChosen} under={pinned} />
      </Content>
    </Page>
  );
}

/** The part of the unmasking clip where the mole climbs out, in its seconds. */
const OUT = { from: 10, to: 10.65 };
const ANY_ORDER = lightOrder(0, 0, 6);

/** The unmasking's mole, out of its shoe. With reduced motion it is already out. */
function ClimbingOut({ shoe, tall }: { shoe: ShoeId; tall: number }) {
  const [, , w, h] = unmasking.who[shoe].shoe.box;
  const wide = (tall * w) / h;
  const art = moleScale(shoe, wide, tall);
  const [calm] = useState(isCalm);
  const t = useSharedValue(calm ? OUT.to : OUT.from);
  // The card comes in first.
  useEffect(() => t.set(withDelay(320, withTiming(OUT.to, { duration: (OUT.to - OUT.from) * 1000, easing: Easing.linear }))), [t]);
  const frame = useDerivedValue(() => unmaskFrame(t.get(), { w: wide, h: tall, short: false, order: ANY_ORDER, art }));
  const layers = useMemo(() => moleLayers(shoe, wide, tall), [shoe, wide, tall]);
  return <SvgScene layers={layers} frame={frame} width={wide} height={tall} spills />;
}

/** One traveller on one night, as a picture and two words. */
function Fact({ practice, seat, night, tag }: Props & { seat: Seat; night: Night; tag?: string }) {
  const c = useColours();
  const went = !stopped(practice, seat, night);
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: c.card, borderRadius: 14, padding: 6, gap: 2 }}>
      <Body size={13} weight={800} line={1.2} colour={c.mut}>{PRACTICE.night(night)}</Body>
      <TurnSign stopped={!went} colour={c.t} />
      <Body size={14} weight={800} line={1.2} center>{went ? PRACTICE.went : PRACTICE.stopped}</Body>
      {tag !== undefined && <Body size={12} weight={800} line={1.2} center colour={tag === PRACTICE.reveal.youSaw ? c.mine : c.mut}>{tag}</Body>}
    </View>
  );
}

/** The result's most useful evidence: what you saw that settled it, or the two it left. */
function evidence(p: Practice) {
  const left = candidates(p);
  const mole = moleOf(p);
  const seen = sightings(p);
  const name = (seat: Seat) => nameOf(p, seat);
  if (left.length > 1) return { line: leftTwo(left.map(name)), shown: [] };
  const caught = seen.find((one) => one.night === 2 && one.stopped);
  if (caught) return { line: caughtStopping(name(mole)), shown: [caught] };
  const cleared = seen.filter((one) => !one.stopped);
  return { line: leftOver([...new Set(cleared.map((one) => name(one.seat)))], name(mole)), shown: cleared };
}

function Reveal({ practice }: Props) {
  const c = useColours();
  const { height, stacked } = useLayout();
  const [all, setAll] = useState(false);
  const words = PRACTICE.reveal;
  const [mole, fibber, vote] = [moleOf(practice), fibberOf(practice), practice.vote!];
  const name = (seat: Seat) => nameOf(practice, seat);
  const { right, certain } = verdict(practice);
  const { line, shown } = evidence(practice);
  const tall = stacked || height < SHORT_UNDER ? 130 : 200;
  const title = !right ? words.wrong : certain ? words.right : words.good;
  const seen = (night: Night) => (sightings(practice).some((one) => one.seat === vote && one.night === night) ? words.youSaw : words.notSeen);
  const fibberTarget = name(spiedOn(practice, fibber, 1) as Seat);
  const happened = vote === fibber ? fibberCleared(name(vote), fibberTarget) : alwaysWent(name(vote));
  return (
    <Page buttons={<><Button label={words.again} onPress={practiceStore.start} /><TextButton label={words.home} onPress={skip} /></>}>
      <TopBar title={words.title} home />
      <Content gap={10}>
        <Rise>
          <View accessible accessibilityLabel={`${title}. ${isMole(name(mole))}`} style={{ backgroundColor: c.orange, borderRadius: tokens.radius.card, padding: 12, alignItems: 'center', gap: 2 }}>
            <Display size={tokens.size.h2} colour={c.ink} center accessibilityRole="header">{title}</Display>
            <ClimbingOut shoe={shoeOf(practice, mole)} tall={tall} />
            <Body weight={800} size={18} colour={c.ink} center>{isMole(name(mole))}</Body>
          </View>
        </Rise>
        <Box label={shown.length ? PRACTICE.onlyYou : PRACTICE.confirmed} mine={shown.length > 0} spoken={!right && certain ? `${pointed(name(mole))} ${line}` : line}>
          {shown.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {shown.map((one) => (
                <View key={`${one.seat}-${one.night}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 8 }}>
                  <Face shoe={shoeOf(practice, one.seat)} size={36} />
                  <TurnSign stopped={one.stopped} colour={c.white} />
                  <Body size={12} weight={800} line={1.2} colour={c.white}>{PRACTICE.night(one.night)}</Body>
                </View>
              ))}
            </View>
          )}
          {!right && certain && <Body weight={800} line={1.3} colour={shown.length ? c.white : c.t}>{pointed(name(mole))}</Body>}
          <Body weight={700} line={1.3} colour={shown.length ? c.white : c.t}>{line}</Body>
        </Box>
        {!right && (
          <View accessible accessibilityLabel={`${name(vote)}. ${PRACTICE.night(1)}: ${stopped(practice, vote, 1) ? PRACTICE.stopped : PRACTICE.went}, ${seen(1)}. ${PRACTICE.night(2)}: ${PRACTICE.went}, ${seen(2)}. ${happened}`} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Face shoe={shoeOf(practice, vote)} mood="innocent" size={40} />
              <Fact practice={practice} seat={vote} night={1} tag={seen(1)} />
              <Fact practice={practice} seat={vote} night={2} tag={seen(2)} />
            </View>
            <Body weight={700} line={1.3} center>{happened}</Body>
          </View>
        )}
        {(right || vote !== fibber) && <Body center line={1.3}>{fibbed(name(fibber), fibberTarget)}</Body>}
        <Button label={all ? words.hide : words.both} second onPress={() => setAll(!all)} />
        {all && <BothNights practice={practice} />}
        <Small center>{words.full}</Small>
      </Content>
    </Page>
  );
}

/** The whole mystery as a grid: who stopped, who spied on whom, and who lied. */
function BothNights({ practice }: Props) {
  const c = useColours();
  const rows: Who[] = ['you', ...SEATS];
  const cell = (who: Who, night: Night) => {
    const halted = who === 'you' || stopped(practice, who, night);
    const on: Who[] = who === 'you' ? (night === 1 ? [practice.one!] : [...practice.two!]) : [spiedOn(practice, who, night)].filter((one) => one !== null);
    const notes = on.length ? `Spied on ${on.map((one) => (one === 'you' ? 'you' : nameOf(practice, one))).join(' and ')}` : '';
    const struck = who === moleOf(practice);
    const lied = who !== 'you' && halted;
    const words = [halted ? PRACTICE.stopped : PRACTICE.went, notes, struck ? PRACTICE.sabotaged : '', lied ? PRACTICE.lie : ''].filter(Boolean);
    return { halted, notes, struck, lied, spoken: `${PRACTICE.night(night)}: ${words.join(', ')}` };
  };
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={{ gap: 6 }}>
      {rows.map((who) => {
        const nights = [cell(who, 1), cell(who, 2)];
        return (
          <View key={String(who)} accessible accessibilityLabel={`${whoName(practice, who)}. ${nights.map((one) => one.spoken).join('. ')}.`} style={{ backgroundColor: c.card, borderRadius: 16, padding: 8, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {who !== 'you' && <Face shoe={shoeOf(practice, who)} size={26} />}
              <Body weight={800}>{whoName(practice, who)}</Body>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {nights.map((one, i) => (
                <View key={i} style={{ flex: 1, gap: 2 }}>
                  <Body size={12} weight={800} line={1.2} colour={c.mut}>{PRACTICE.night((i + 1) as Night)}</Body>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                    <TurnSign stopped={one.halted} colour={c.t} size={14} />
                    <Body size={13} weight={800} line={1.2}>{one.halted ? PRACTICE.stopped : PRACTICE.went}</Body>
                    {one.lied && <Lie />}
                  </View>
                  {one.notes !== '' && <Body size={13} line={1.25}>{one.notes}</Body>}
                  {one.struck && <View style={{ alignSelf: 'flex-start', backgroundColor: c.orange, borderRadius: 8, paddingHorizontal: 6 }}><Body size={12} line={1.3} weight={800} colour={c.ink}>{PRACTICE.sabotaged}</Body></View>}
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </Animated.View>
  );
}
