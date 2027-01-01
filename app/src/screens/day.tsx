import { prints } from '@trust-no-sole/art';
import { costOf, EASY, EXTRA } from '@trust-no-sole/engine';
import { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { Lacing } from '@/clips/lacing';
import { missing, mostFollows, type Seen } from '@/game/flow';
import { useNext, useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Group, useAsking, type Asked } from '@/ui/asking';
import { Button, OPEN_EDGE, openLook, Pair, Tap, Tick, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { Content, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { RolePanel } from '@/ui/role-panel';
import { Body, Heading3, Km, Small } from '@/ui/text';
import { Tip } from '@/ui/tip';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { useHolding, useOneOpen } from '@/use-holding';
import { lessons, shows } from '@/words/first-game';
import { roadNow } from '@/words/road';
import { besideSoles, dayTitle, energyBox, energyLine, ERRAND_REWARD, FASTER_USES, kmFor, MOLE_MUST, moveSpoken, notEnough, nowSpying, PACES, paceSpoken, soleSpoken, SPY_FINDS, spyingShort, uses, YOU_ADD, YOU_STAY } from '@/words/words';

const MOVES = ['stay', 'slip'] as const;
type Move = (typeof MOVES)[number];
const { box, plate, inside, treads } = prints.rufus;

/** For a change that isn't where the finger is. It waits until what was tapped has been read. */
const tell = (words: string) => AccessibilityInfo.announceForAccessibilityWithOptions(words, { queue: true });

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

/** Your soles, and what they have to last for. `short`: the pace that was tapped costs too much. */
function Soles({ game: { view, pace }, short }: { game: Seen; short: boolean }) {
  const c = useColours();
  const { close, stacked } = useLayout();
  const { balance, day, you: { energy, free } } = view;
  const now = energy ?? 0;
  const all = balance.energy ?? 0;
  const cost = costOf(pace, free);
  // Day 1 of a first game has nothing to warn about, and no spying to name yet.
  const warns = shows(view).spying;
  const warning = !warns ? null : short ? notEnough(now) : energyBox(now, day, pace, balance, free);
  // Android reads it out by itself. An iPhone has to be told, after it has read the card you tapped.
  const told = useRef(warning);
  useEffect(() => {
    if (warning === told.current) return;
    told.current = warning;
    if (warning && Platform.OS === 'ios') tell(warning);
  }, [warning]);
  const height = stacked ? 50 : close ? 36 : 40;
  const usual = (
    <>
      <Body weight={800} line={1.3}>{energyLine(now, day, balance)}</Body>
      {now > 0 && <Small line={1.3}>{FASTER_USES}</Small>}
    </>
  );
  const warned = (words: string) => <Body weight={600} size={tokens.size.small} line={1.25}>{words}</Body>;
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: stacked ? 8 : 12 }}>
      <View accessible accessibilityRole="image" accessibilityLabel={soleSpoken(now, all, cost)} style={{ flexDirection: 'row', gap: close ? 3 : 5 }}>
        {Array.from({ length: all }, (_, i) => <Sole key={i} height={height} colour={i < now - cost ? c.t : i < now ? c.line : c.soft} />)}
      </View>
      <View style={stacked ? { width: '100%' } : { flex: 1 }}>
        {/* Everything a pace can put here today, side by side and unseen, each as wide as the room. So it's as tall as the tallest, and nothing below ever moves. */}
        <View testID="soles-room" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', overflow: 'hidden', opacity: 0 }}>
          {[usual, ...(warns ? besideSoles(now, day, balance, free) : []).map(warned)].map((words, i) => <View key={i} style={{ width: '100%', flexShrink: 0 }}>{words}</View>)}
        </View>
        <View testID="soles-words" accessible accessibilityLiveRegion="polite" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center' }}>{warning ? warned(warning) : usual}</View>
      </View>
    </View>
  );
}

/** The three paces. Their distances follow what you'll do. */
function Paces({ game: { view, pace }, move, onChoose }: { game: Seen; move: Move; onChoose: (pace: number) => void }) {
  const c = useColours();
  const { body, close, stacked } = useLayout();
  const { balance, players, you } = view;
  const { spying } = shows(view);
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? tokens.space.list : tokens.space.pair }}>
      {PACES.map((one) => {
        const on = one.pace === pace;
        // Your errand's reward makes the next Fast day cheaper. It stays on its card until it's used.
        const reward = you.free && one.pace === EXTRA;
        const km = kmFor(balance, players.length, one.pace, move);
        const used = uses(costOf(one.pace, you.free));
        const tag = reward && <View style={[{ backgroundColor: c.on, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 1 }, !stacked && { position: 'absolute', top: close ? -13.5 : -12, alignSelf: 'center' }]}><Body weight={700} size={stacked ? 13 : 12 / body} line={1.3} colour={c.ont} numberOfLines={1}>{ERRAND_REWARD}</Body></View>;
        return (
          <Tap
            key={one.pace}
            onPress={() => onChoose(one.pace)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={paceSpoken(one.pace, balance, players.length, { move, reward: you.free, spies: spying })}
            style={[{ borderRadius: tokens.radius.card, backgroundColor: c.card, borderWidth: 3, borderColor: on ? c.t : c.card }, stacked ? { paddingVertical: 7, paddingHorizontal: 11 } : { flex: 1, alignItems: 'center', paddingTop: close ? 3 : 6, paddingBottom: close ? 4 : 7 }]}>
            {stacked ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 }}>
                  <Body weight={800} size={17} line={1.3} style={{ minWidth: 62 * body }}>{one.name}</Body>
                  <Body size={15} line={1.3}>{YOU_ADD}</Body>
                  <Km km={km} size={20} line={1.25} />
                  {tag}
                </View>
                <Body weight={600} size={15} line={1.3}>{spying ? `${used}. ${spyingShort(one.pace)}` : used}</Body>
              </>
            ) : (
              <>
                {tag}
                <Body weight={800} size={17} line={1.25} center>{one.name}</Body>
                <Body size={13} line={1.15} center>{YOU_ADD}</Body>
                <Km km={km} size={close ? 18 : 20} line={1.2} />
                <Body weight={700} size={14} line={1.3} center>{used}</Body>
                {spying && <Body size={13} line={1.3} center>{spyingShort(one.pace)}</Body>}
              </>
            )}
          </Tap>
        );
      })}
    </View>
  );
}

/** Keep going or stop, each with its distance: the same numbers as on the pace you chose. With neither chosen yet, both are white with an edge. */
function Moves({ chosen, pace, spied, view: { balance, players }, onChoose }: { chosen: Move | null; pace: number; /** Who is picked, for a screen reader. */ spied: string[]; view: Seen['view']; onChoose: (move: Move) => void }) {
  const c = useColours();
  const { stacked, body, close } = useLayout();
  const edge = chosen === null ? OPEN_EDGE : 0;
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? 'column' : 'row', gap: tokens.space.pair }}>
      {MOVES.map((move) => {
        const on = move === chosen;
        const colour = on ? c.ont : c.t;
        return (
          <Tap
            key={move}
            onPress={() => onChoose(move)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={moveSpoken(move, pace, balance, players.length, spied)}
            style={[{ flex: stacked ? undefined : 1, minHeight: close ? 52 : 58, borderRadius: 22, backgroundColor: on ? c.on : c.soft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 - edge, paddingVertical: (stacked ? 10 : 4) - edge }, edge > 0 && openLook(c)]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 * body }}>
              {on && <Tick size={body} />}
              <Body weight={800} line={1.2} colour={colour}>{move === 'stay' ? 'Keep going' : 'Stop to spy'}</Body>
            </View>
            <Body weight={600} size={15} line={1.25} colour={colour} center>{YOU_ADD} <Body weight={800} size={15} line={1.25} colour={colour}>{`${kmFor(balance, players.length, pace, move)}\u00a0km`}</Body></Body>
          </Tap>
        );
      })}
    </View>
  );
}

/** A whole day on one page: the pace, what you'll do, and what you'll tell everyone. The rules hear about all of it with Done. */
export function Day({ game }: { game: Seen }) {
  const c = useColours();
  const { close, tight } = useLayout();
  const role = useHolding('stay');
  const notes = useNotes();
  useOneOpen(role, notes);
  const next = useNext('energy');
  const show = useShow();
  // The day is over and saved. The laces hide the way to the Headline.
  const [tying, setTying] = useState(false);
  // The pace that was tapped costs too much. The chosen one stays.
  const [short, setShort] = useState(false);
  const { page, ask, answered, group: asking } = useAsking();
  const { view, turn, pace } = game;
  const { balance, day, players, seat, you } = view;
  const parts = shows(view);
  const lesson = lessons(view);
  // On a Slow day everyone stays, and on day 1 of a first game.
  const slow = pace === EASY;
  const choosing = parts.spying && !slow;
  const slip = turn.move === 'slip';
  const stays = parts.saying ? `${YOU_STAY.bold} ${YOU_STAY.text}` : YOU_STAY.bold;
  // A first game's own line has said what spying is for. Only its last day adds the other half.
  const under = parts.rest ? SPY_FINDS : parts.vote ? MOLE_MUST : null;
  const change = (to: Parameters<typeof store.turn>[0]) => {
    answered();
    store.turn(to);
  };
  const choosePace = (to: number) => {
    const enough = costOf(to, you.free) <= (you.energy ?? 0);
    setShort(!enough);
    if (!enough || to === pace) return;
    answered();
    store.pace(to);
    // Both change further down the page than the tap.
    if (to === EASY) {
      if (parts.spying) tell(stays);
    } else if (slip && turn.follow.length > mostFollows(to)) tell(nowSpying(players[turn.follow[0]!]!.name));
  };
  const done = () => {
    // Your role lies where the choices are, so it goes first.
    role.close();
    notes.close();
    if (!choosing) return next();
    const what = missing(turn);
    if (what) return ask(what);
    store.next('energy');
    setTying(true);
  };
  // The choices go before anything moves, so nobody can read them during the clip.
  const shut = role.open || tying;
  const move = slip ? 'slip' : 'stay';
  const gap = close ? 7 : 8;
  const group = (what: Asked) => ({ ...asking(what), gap });
  return (
    <>
      <Page
        scroller={page}
        close={close}
        buttons={
          <>
            {parts.notes && <YourNotes game={game} holding={notes} short={close} />}
            <Button label="Done" short={tight} onPress={done} />
          </>
        }>
        <TopBar title={dayTitle(day, balance)} help="energy" />
        <Content gap={close ? 8.5 : undefined}>
          <RoadBar road={roadNow(view)} rome={balance.rome} plan={shut ? 0 : kmFor(balance, players.length, pace, move)} />
          {parts.rest && <StayCover label="Your role" holding={role} short={close}><RolePanel /></StayCover>}
          {!shut && (
            <>
              <Tip lesson={lesson.pace} />
              <Soles game={game} short={short} />
              <Paces game={game} move={move} onChoose={choosePace} />
              <Tip lesson={lesson.spying} />
            </>
          )}
          {!shut && choosing && (
            <>
              {/* A tap on what's already on changes nothing. */}
              <Group title={<Heading3>{"What you'll do"}</Heading3>} {...group('do')}>
                <Moves chosen={turn.move} pace={pace} view={view} spied={turn.follow.map((seat) => players[seat]!.name)} onChoose={(to) => to !== turn.move && change({ move: to })} />
              </Group>
              {slip && under && <Small>{under}</Small>}
              {slip && (
                <Group {...group('who')}>
                  <Picker choices={others(players, seat)} chosen={turn.follow} max={mostFollows(pace)} onChoose={(follow) => change({ follow })} />
                </Group>
              )}
              <Tip lesson={lesson.saying} />
              {parts.saying && (
                <Group title={<Heading3>{"What you'll tell everyone"}</Heading3>} {...group('say')}>
                  <Pair short={close} options={['I kept going', 'I stopped']} chosen={turn.alibi && MOVES.indexOf(turn.alibi)} onChoose={(i) => MOVES[i] !== turn.alibi && change({ alibi: MOVES[i] })} />
                </Group>
              )}
            </>
          )}
          {!shut && parts.spying && slow && (
            <>
              {/* A first game's line stays when you go Slow. */}
              <Tip lesson={lesson.saying} />
              <View accessible accessibilityLabel={stays} style={{ backgroundColor: c.soft, borderRadius: tokens.radius.card, paddingVertical: 11, paddingHorizontal: 16 }}>
                <Body weight={600}><Body weight={800}>{YOU_STAY.bold}</Body>{parts.saying && ` ${YOU_STAY.text}`}</Body>
              </View>
            </>
          )}
        </Content>
      </Page>
      {tying && <Lacing shoe={players[seat]!.shoe} then={show} />}
    </>
  );
}
