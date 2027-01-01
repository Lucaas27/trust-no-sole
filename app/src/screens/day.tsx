import { prints } from '@trust-no-sole/art';
import { costOf, EASY, EXTRA } from '@trust-no-sole/engine';
import { useEffect, useId, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { Lacing } from '@/clips/lacing';
import { missing, mostFollows, UNCHOSEN, type Seen } from '@/game/flow';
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
import { besideSoles, dayTitle, energyBox, energyLine, ERRAND_REWARD, HOW_FAR, kmFor, MOLE_MUST, moveSpoken, notEnough, nowSpying, PACES, paceSpoken, soleSpoken, SPY_ON, spyingShort, STOP_AT_ALL, uses, YOU_ADD, YOU_STAY, youGoSlow } from '@/words/words';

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
  const chosen = pace !== UNCHOSEN;
  // With no soles left there's no pace to speak of.
  const cost = chosen && view.you.energy ? costOf(pace, free) : null;
  // Day 1 of a first game has nothing to warn about, and no spying to name yet.
  const warns = shows(view).spying;
  const warning = !warns ? null : short ? notEnough(now) : chosen ? energyBox(now, day, pace, balance, free) : null;
  // Android reads it out by itself. An iPhone has to be told, after it has read the card you tapped.
  const told = useRef(warning);
  useEffect(() => {
    if (warning === told.current) return;
    told.current = warning;
    if (warning && Platform.OS === 'ios') tell(warning);
  }, [warning]);
  const height = stacked ? 50 : close ? 36 : 40;
  const usual = <Body weight={800} line={1.3}>{energyLine(now, day, balance)}</Body>;
  const warned = (words: string) => <Body weight={600} size={tokens.size.small} line={1.25}>{words}</Body>;
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: stacked ? 8 : 12 }}>
      <View accessible accessibilityRole="image" accessibilityLabel={soleSpoken(now, all, cost)} style={{ flexDirection: 'row', gap: close ? 3 : 5 }}>
        {Array.from({ length: all }, (_, i) => <Sole key={i} height={height} colour={i < now - (cost ?? 0) ? c.t : i < now ? c.line : c.soft} />)}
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

/** How far a pace goes beside the fastest. A screen reader can't hear it, and says the card's km. */
function Distance({ share, wide }: { share: number; wide: boolean }) {
  const c = useColours();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: wide ? '100%' : '80%', height: 12, borderRadius: 6, backgroundColor: c.soft, marginVertical: 5 }}>
      <View testID="distance" style={{ width: `${share}%`, height: 12, borderRadius: 6, backgroundColor: c.plan }} />
      <View style={{ position: 'absolute', left: 0, top: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: c.t }} />
    </View>
  );
}

/** The three paces. They stay the same whatever you choose below them. */
function Paces({ game: { view, pace }, onChoose }: { game: Seen; onChoose: (pace: number) => void }) {
  const c = useColours();
  const { body, close, stacked } = useLayout();
  const { balance, players, you } = view;
  const { spying } = shows(view);
  const furthest = kmFor(balance, players.length, EXTRA, 'stay');
  // With no pace chosen yet, each card has the edge of a group nobody has answered. A thinner edge is made up inside.
  const edge = PACES.some((one) => one.pace === pace) ? 3 : OPEN_EDGE;
  const more = 3 - edge;
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? tokens.space.list : tokens.space.pair }}>
      {PACES.map((one) => {
        const on = one.pace === pace;
        // Your errand's reward makes the next Fast day cheaper. It stays on its card until it's used.
        const reward = you.free && one.pace === EXTRA;
        const distance = <Distance share={Math.round((100 * kmFor(balance, players.length, one.pace, 'stay')) / furthest)} wide={stacked} />;
        const used = uses(costOf(one.pace, you.free));
        const tag = reward && <View style={[{ backgroundColor: c.on, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 1 }, !stacked && { position: 'absolute', top: close ? -13.5 : -12, alignSelf: 'center' }]}><Body weight={700} size={stacked ? 13 : 12 / body} line={1.3} colour={c.ont} numberOfLines={1}>{ERRAND_REWARD}</Body></View>;
        return (
          <Tap
            key={one.pace}
            onPress={() => onChoose(one.pace)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={paceSpoken(one.pace, balance, players.length, { reward: you.free, spies: spying })}
            style={[{ borderRadius: tokens.radius.card, backgroundColor: c.card, borderWidth: edge, borderColor: on || edge === OPEN_EDGE ? c.t : c.card }, stacked ? { paddingTop: 7 + more, paddingBottom: 7 + more, paddingHorizontal: 11 + more } : { flex: 1, alignItems: 'center', paddingHorizontal: more, paddingTop: (close ? 3 : 6) + more, paddingBottom: (close ? 4 : 7) + more }]}>
            {stacked ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 }}>
                  <Body weight={800} size={17} line={1.3} style={{ minWidth: 62 * body }}>{one.name}</Body>
                  {tag}
                </View>
                {distance}
                <Body weight={600} size={15} line={1.3}>{spying ? `${used}. ${spyingShort(one.pace)}` : used}</Body>
              </>
            ) : (
              <>
                {tag}
                <Body weight={800} size={17} line={1.25} center>{one.name}</Body>
                {distance}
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
  const { page, reveal, ask, answered, group: asking } = useAsking();
  const { view, turn, pace } = game;
  const { balance, day, players, seat, you } = view;
  const parts = shows(view);
  const lesson = lessons(view);
  // On a Slow day everyone stays, and on day 1 of a first game.
  const slow = pace === EASY;
  const chosen = pace !== UNCHOSEN;
  // With no soles left there's only Slow, and nothing to choose.
  const out = !you.energy;
  const choosing = parts.spying && chosen && !slow;
  const slip = turn.move === 'slip';
  const bold = you.energy ? YOU_STAY.bold : youGoSlow(kmFor(balance, players.length, EASY, 'stay'));
  const stays = parts.saying || !you.energy ? `${bold} ${YOU_STAY.text}` : bold;
  // Each question comes once the one before it is answered.
  const whom = SPY_ON[pace === EXTRA ? 1 : 0];
  const says = choosing && parts.saying && turn.move !== null && (!slip || turn.follow.length > 0);
  const doView = useRef<ComponentRef<typeof View>>(null);
  const whoView = useRef<ComponentRef<typeof View>>(null);
  const sayView = useRef<ComponentRef<typeof View>>(null);
  const open = [choosing, choosing && slip, says] as const;
  const wasOpen = useRef<readonly boolean[]>(open);
  // A new one is read out, and scrolled to if it's out of sight. The cards above it stay still.
  useEffect(() => {
    const i = open.findIndex((one, at) => one && !wasOpen.current[at]);
    wasOpen.current = open;
    if (i < 0) return;
    tell([STOP_AT_ALL.ask, whom, "What you'll tell everyone"][i]!);
    const view = [doView, whoView, sayView][i]!.current;
    if (view) reveal(view);
    // Only when a question opens or shuts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, open);
  const whole = !out && !chosen ? false : !choosing || missing(turn) === null;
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
    if (!chosen) return ask('far');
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
            <Button label="Done" pale={!whole} short={tight} onPress={done} />
          </>
        }>
        <TopBar title={dayTitle(day, balance)} help="energy" />
        <Content gap={close ? 8.5 : undefined}>
          <RoadBar road={roadNow(view)} rome={balance.rome} plan={shut || !chosen ? 0 : kmFor(balance, players.length, pace, move)} />
          {parts.rest && <StayCover label="Your role" holding={role} short={close}><RolePanel /></StayCover>}
          {!shut && (
            <>
              <Tip lesson={lesson.pace} />
              {out ? (
                <Soles game={game} short={short} />
              ) : (
                <Group title={<Heading3>{HOW_FAR}</Heading3>} {...group('far')}>
                  <Soles game={game} short={short} />
                  <Paces game={game} onChoose={choosePace} />
                  {/* With no choices to show it on, as on Slow or day 1 of a first game. */}
                  {chosen && !choosing && (
                    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 }}>
                      <Body weight={600}>{YOU_ADD}</Body>
                      <Km km={kmFor(balance, players.length, pace, 'stay')} size={20} line={1.25} />
                    </View>
                  )}
                </Group>
              )}
            </>
          )}
          {!shut && choosing && (
            <>
              <View ref={doView} collapsable={false} style={{ gap }}>
                <Tip lesson={lesson.spying} />
                {/* A tap on what's already on changes nothing. */}
                <Group title={<Heading3>{STOP_AT_ALL.ask}</Heading3>} {...group('do')}>
                  <Small>{STOP_AT_ALL.why}</Small>
                  <Moves chosen={turn.move} pace={pace} view={view} spied={turn.follow.map((seat) => players[seat]!.name)} onChoose={(to) => to !== turn.move && change({ move: to })} />
                </Group>
              </View>
              {slip && (
                <View ref={whoView} collapsable={false} style={{ gap }}>
                  {!parts.rest && parts.vote && <Small>{MOLE_MUST}</Small>}
                  <Group title={<Heading3>{whom}</Heading3>} {...group('who')}>
                    {/* Room for the antennas. */}
                    <View style={{ paddingTop: 6 }}>
                      <Picker choices={others(players, seat)} chosen={turn.follow} max={mostFollows(pace)} onChoose={(follow) => change({ follow })} />
                    </View>
                  </Group>
                </View>
              )}
              {says && (
                <View ref={sayView} collapsable={false} style={{ gap }}>
                  <Tip lesson={lesson.saying} />
                  <Group title={<Heading3>{"What you'll tell everyone"}</Heading3>} {...group('say')}>
                    <Pair short={close} options={['I kept going', 'I stopped']} chosen={turn.alibi && MOVES.indexOf(turn.alibi)} onChoose={(i) => MOVES[i] !== turn.alibi && change({ alibi: MOVES[i] })} />
                  </Group>
                </View>
              )}
            </>
          )}
          {!shut && slow && (parts.spying || out) && (
            <>
              {/* A first game's line stays when you go Slow. There's nothing to tap. */}
              <Tip lesson={lesson.saying && { ...lesson.saying, text: lesson.saying.text.replace(" Tap what you'll say.", '') }} />
              <View accessible accessibilityLabel={stays} style={{ backgroundColor: c.soft, borderRadius: tokens.radius.card, paddingVertical: 11, paddingHorizontal: 16 }}>
                <Body weight={600}><Body weight={800}>{bold}</Body>{(parts.saying || out) && ` ${YOU_STAY.text}`}</Body>
              </View>
            </>
          )}
        </Content>
      </Page>
      {tying && <Lacing shoe={players[seat]!.shoe} then={show} />}
    </>
  );
}
