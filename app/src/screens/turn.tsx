import { kmAdded } from '@trust-no-sole/engine';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, Platform, View, type ScrollView } from 'react-native';

import { hasReader, isCalm } from '@/clips/calm';
import { Lacing } from '@/clips/lacing';
import { missing, mostFollows, type Seen } from '@/game/flow';
import { useShow } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Button, Missing, OPEN_EDGE, openLook, Pair, Tap, Tick, TopBar } from '@/ui/controls';
import { StayCover } from '@/ui/cover';
import { scrollFor } from '@/ui/into-view';
import { Content, FOOT_FADE, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { RolePanel } from '@/ui/role-panel';
import { Body, Heading3, Km, Small } from '@/ui/text';
import { useNotes, YourNotes } from '@/ui/your-notes';
import { useHolding, useOneOpen } from '@/use-holding';
import { roadNow } from '@/words/road';
import { ASKS, MOLE_MUST, moveSpoken, SPY_FINDS, spying } from '@/words/words';

const MOVES = ['stay', 'slip'] as const;

/** Stay or slip away, each with its distance: the same numbers as on the pace you chose. With neither chosen yet, both are white with an edge. */
function Moves({ chosen, pace, view: { balance, players }, onChoose }: { chosen: (typeof MOVES)[number] | null; pace: number; view: Seen['view']; onChoose: (move: (typeof MOVES)[number]) => void }) {
  const c = useColours();
  const { stacked, body } = useLayout();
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
            accessibilityLabel={moveSpoken(move, pace, balance, players.length)}
            style={[{ flex: stacked ? undefined : 1, minHeight: 84, borderRadius: 22, backgroundColor: on ? c.on : c.soft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 - edge, paddingVertical: (stacked ? 10 : 4) - edge }, edge > 0 && openLook(c)]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 * body }}>
              {on && <Tick size={body} />}
              <Body weight={800} line={1.2} colour={colour}>{move === 'stay' ? 'Stay' : 'Slip away'}</Body>
            </View>
            <Body weight={600} size={14} line={1.2} colour={colour} center>{move === 'stay' ? 'With the group' : spying(pace)}</Body>
            <Km km={kmAdded(balance, players.length, pace, move)} line={1.2} colour={colour} />
          </Tap>
        );
      })}
    </View>
  );
}

/** How far the frame reaches out over the page's side margins, and how thick its line is. */
const [OUT, LINE] = [10, 3.5];
/** The faces' antennas stick out above them, so the frame keeps this much more room. */
const ANTENNA = 8;

/** One question with its answers. The one Done is waiting for gets a frame, and in large text its message too: above Done it would be out of sight. */
function Group({ title, message, gap, children, ref }: { title?: string; message: string | null; gap: number; children: ReactNode; ref: Ref<ComponentRef<typeof View>> }) {
  const c = useColours();
  const { stacked } = useLayout();
  const inside = message !== null && { paddingTop: 2, paddingHorizontal: OUT };
  return (
    <View ref={ref} style={[{ gap }, message !== null && { marginHorizontal: -OUT, padding: OUT - LINE, borderWidth: LINE, borderColor: c.t, borderRadius: 32, backgroundColor: c.soft }, message !== null && title === undefined && { paddingTop: OUT - LINE + ANTENNA }]}>
      {title !== undefined && <Heading3 style={inside}>{title}</Heading3>}
      {stacked && message !== null && <View style={inside}><Missing>{message}</Missing></View>}
      {children}
    </View>
  );
}

type Asked = NonNullable<ReturnType<typeof missing>>;

/** Done was pressed too early: a screen reader hears what's missing, and the page scrolls there. A second press does it again. */
function useAsking() {
  const { insets, stacked } = useLayout();
  const [asked, setAsked] = useState<{ what: Asked } | null>(null);
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const groups = { do: useRef<ComponentRef<typeof View>>(null), who: useRef<ComponentRef<typeof View>>(null), say: useRef<ComponentRef<typeof View>>(null) };
  const group = asked && groups[asked.what];
  useEffect(() => {
    if (!asked || !group?.current) return;
    const one = group.current;
    const [mine, all, room] = [one, page.current?.getInnerViewRef(), page.current?.getNativeScrollRef()].map((each) => each?.getBoundingClientRect?.());
    if (mine && all && room) {
      const y = scrollFor({ top: mine.top - all.top, bottom: mine.bottom - all.top }, { from: insets.top, to: room.height - (stacked ? insets.bottom : FOOT_FADE) }, room.top - all.top);
      if (y !== null) page.current?.scrollTo({ y, animated: !isCalm() });
    }
    // Android reads the message by itself. An iPhone has to be told. Then both go on to the group.
    const goThere = () => {
      if (hasReader()) AccessibilityInfo.sendAccessibilityEvent(one, 'focus');
    };
    if (Platform.OS !== 'ios') {
      const timer = setTimeout(goThere, READ_MS);
      return () => clearTimeout(timer);
    }
    const heard = AccessibilityInfo.addEventListener('announcementFinished', goThere);
    AccessibilityInfo.announceForAccessibilityWithOptions(ASKS[asked.what], { queue: true });
    return () => heard.remove();
    // Only when Done is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);
  return { asked: asked?.what ?? null, setAsked, page, groups };
}
/** About as long as the longest message takes to read. */
const READ_MS = 2000;

export function Turn({ game }: { game: Seen }) {
  const { stacked, tight } = useLayout();
  const role = useHolding('stay');
  const notes = useNotes();
  useOneOpen(role, notes);
  const show = useShow();
  // The day is over and saved. The laces hide the way to the Headline.
  const [tying, setTying] = useState(false);
  const { asked, setAsked, page, groups } = useAsking();
  const { view, turn, pace } = game;
  const slip = turn.move === 'slip';
  const change = (to: Parameters<typeof store.turn>[0]) => {
    setAsked(null);
    store.turn(to);
  };
  const done = () => {
    // Your role lies where the choices are, so it goes first.
    role.close();
    notes.close();
    const what = missing(turn);
    if (what) return setAsked({ what });
    store.next('turn');
    setTying(true);
  };
  const gap = tight ? tokens.space.list : tokens.space.block;
  const group = (what: Asked) => ({ ref: groups[what], message: asked === what ? ASKS[what] : null, gap });
  return (
    <>
      <Page
        scroller={page}
        buttons={
          <>
            <YourNotes game={game} holding={notes} short={tight} />
            {asked && !stacked && <Missing>{ASKS[asked]}</Missing>}
            <Button label="Done" short={tight} onPress={done} />
          </>
        }>
        <TopBar title="Your turn" help="energy" />
        <Content gap={gap}>
          <RoadBar road={roadNow(view)} rome={view.balance.rome} />
          <StayCover label="Your role" holding={role} short={tight}><RolePanel /></StayCover>
          {/* The choices go before anything moves, so nobody can read them during the clip. */}
          {!role.open && !tying && (
            <>
              {/* A tap on what's already on changes nothing. */}
              <Group title="What you'll do" {...group('do')}>
                <Moves chosen={turn.move} pace={pace} view={view} onChoose={(move) => move !== turn.move && change({ move })} />
              </Group>
              {slip && <Small style={{ marginBottom: 4 }}>{`${SPY_FINDS} ${MOLE_MUST}`}</Small>}
              {slip && (
                <Group {...group('who')}>
                  <Picker choices={others(view.players, view.seat)} chosen={turn.follow} max={mostFollows(pace)} onChoose={(follow) => change({ follow })} />
                </Group>
              )}
              <Group title="What you'll tell everyone" {...group('say')}>
                <Pair options={['I stayed', 'I slipped away']} chosen={turn.alibi && MOVES.indexOf(turn.alibi)} onChoose={(i) => MOVES[i] !== turn.alibi && change({ alibi: MOVES[i] })} />
              </Group>
            </>
          )}
        </Content>
      </Page>
      {tying && <Lacing shoe={view.players[view.seat]!.shoe} then={show} />}
    </>
  );
}
