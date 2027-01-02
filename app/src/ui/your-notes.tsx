import type { Move, View as Seen } from '@trust-no-sole/engine';
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Seen as Game } from '@/game/flow';
import { NOTES_CLOSE_AFTER_MS } from '@/holding';
import { tokens, useColours, useLayout } from '@/theme';
import { useHolding } from '@/use-holding';
import { daysOf, hintFor, NOTES_ADD } from '@/words/hint';
import { NO_SPY } from '@/words/mole';
import { TRICKS } from '@/words/tricks';
import { OTHERS_MAY_NOT, whatYouKnow, type Box } from '@/words/what-you-know';
import { A_TRICK, DID, EVERYONE, NO_DAYS, NO_NIGHTS, nightHead, NOBODY_PICKED, placeBoxes, SABOTAGE, SUSPECTS_TITLE, suspectsSoFar, TABS, TOP_SUSPECT, WHAT_THEY_SAID, whatEveryoneSaid, YOU_SAW, yourDays, type Line, type Mark, type Row, type Square } from '@/words/your-notes';

import { Tap } from './controls';
import { Panel, PeekCover } from './cover';
import { ErrandLines, trackerLine } from './errand';
import { Part, useGuide } from './guide-part';
import { Portrait, spoken } from './players';
import { Body, Lie } from './text';
import { Tricks } from './tricks';

/** For the page that has the button. It stays open longer than the other covers. */
export function useNotes() {
  // While a guide points at the tabs, they don't shut by themselves.
  return useHolding('peek', { closeAfterMs: NOTES_CLOSE_AFTER_MS, stays: useGuide()?.showing === 'tabs' });
}

/** The green button on nearly every page: what everyone said, your own days, who the group suspects, and your errand. */
export function YourNotes({ game, holding, short, spot }: { game: Game; holding: ReturnType<typeof useNotes>; short?: boolean; spot?: boolean }) {
  const guide = useGuide();
  // Opening it the way its guide asks is what finishes that guide.
  useEffect(() => {
    if (holding.kept && guide?.showing === 'notes') guide.finish('notes');
    // Only as it is left open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holding.kept]);
  return (
    <PeekCover label="Your notes" holding={holding} errand={trackerLine(game)} short={short} spot={spot && whatYouKnow(game.view).saw.length > 0}>
      <Notes game={game} kept={holding.kept} touched={holding.touched} />
    </PeekCover>
  );
}

/** Who can't be the mole, and why, on a page where you pick someone. Everybody was told all it goes by. */
export function HintBox({ view }: { view: Seen }) {
  const c = useColours();
  const { kind, bold, text } = hintFor(view);
  return (
    <View accessible style={{ backgroundColor: c.soft, borderRadius: tokens.radius.box, paddingVertical: 10, paddingHorizontal: 15 }}>
      <Body weight={600} line={1.3}><Body weight={800} line={1.3}>{bold}</Body>{` ${text}${kind === 'none' ? '' : ` ${NOTES_ADD}`}`}</Body>
    </View>
  );
}

/* ---------- the inside, which only exists while it's open ---------- */

/** How much a table's words may shrink before the same facts are written out instead. */
const SHRINKS_TO = 0.85;
/** The width a day needs at the size it's drawn. */
const DAY = 54;

/** How wide the panel is inside. */
function useRoom() {
  const { width, side, tight } = useLayout();
  return width - 2 * side - 6 - (tight ? 14 : 20);
}

/** How the days fit across this phone. */
function useTable(days: number) {
  const { stacked, body } = useLayout();
  const room = useRoom();
  const each = (names: number) => (room - names) / days;
  // The name goes beside the face while there's room for it.
  const beside = each(108) >= 60;
  const fit = Math.min(1, each(50) / (DAY * body));
  return { beside, fit: beside ? 1 : fit, words: stacked || (!beside && fit < SHRINKS_TO) };
}

function Notes({ game, kept, touched }: { game: Game; kept: boolean; touched: () => void }) {
  const { view, tracker } = game;
  const { tight, stacked } = useLayout();
  const [tab, setTab] = useState(0);
  const [tricks, setTricks] = useState(false);
  // The other tabs are at least as tall, so the tabs stay under your finger.
  const height = useRef(0);
  const [atLeast, setAtLeast] = useState(0);
  const { words } = useTable(view.days.length);
  const foot = tracker && <ErrandLines view={view} />;
  // A screen reader's taps don't count as touches, so these say it themselves.
  const and = (then: () => void) => () => {
    touched();
    then();
  };
  if (!view.days.length) return <Panel key="none" foot={foot} look={{ paddingTop: 14, paddingBottom: 14, paddingHorizontal: 16 }}><Body>{NO_DAYS}</Body></Panel>;
  if (tricks) return <Panel key="tricks" look={{ paddingHorizontal: stacked ? 14 : 15, paddingTop: stacked ? 8 : 4, paddingBottom: tight && !stacked ? 8 : 12, gap: stacked ? 4 : tight ? 0 : 6 }}><Back onPress={and(() => setTricks(false))} /><Tricks inside /></Panel>;
  const why = and(() => setTricks(true));
  // A small phone just fits the last day.
  const gap = (tab === 2 ? stacked : words) ? 14 : tab === 1 || !tight ? 9 : tab ? 5 : 2;
  const edge = tight && !words && !tab ? { paddingTop: 6, paddingBottom: 1 } : null;
  return (
    <Panel key={tab} foot={foot} look={{ gap, ...edge }} atLeast={atLeast} onHeight={(now) => void (height.current = now)}>
      <Part spot="tabs" when={kept}>
        <Tabs chosen={tab} onChoose={(to) => and(() => {
          setAtLeast(height.current);
          setTab(to);
        })()} />
      </Part>
      <Part>{tab === 0 ? <Everyone view={view} why={why} touched={touched} /> : tab === 1 ? <Days view={view} why={why} /> : <Suspects view={view} />}</Part>
    </Panel>
  );
}

function Tabs({ chosen, onChoose }: { chosen: number; onChoose: (tab: number) => void }) {
  const c = useColours();
  const { stacked, width } = useLayout();
  const narrow = !stacked && width <= 390;
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: stacked ? 'column' : 'row', gap: 4, backgroundColor: c.bg, borderRadius: 22, padding: 2 }}>
      {TABS.map((name, i) => {
        const on = i === chosen;
        return (
          <Tap key={name} onPress={() => onChoose(i)} hitSlop={{ top: 2, bottom: 2 }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flexGrow: 1, flexShrink: stacked ? 0 : 1, minHeight: 40, borderRadius: 19, alignItems: 'center', justifyContent: 'center', paddingHorizontal: narrow ? 3 : 8, paddingVertical: stacked ? 8 : 0, borderWidth: 2, borderColor: on ? c.t : c.bg, backgroundColor: on ? c.white : c.bg }}>
            <Body size={stacked ? 16 : narrow ? 14 : 15} line={1.15} weight={on ? 800 : 600} colour={on ? c.t : c.mut} center>{name}</Body>
          </Tap>
        );
      })}
    </View>
  );
}

const Arrow = ({ turn }: { turn: number }) => {
  const c = useColours();
  return <View style={{ transform: [{ rotate: `${turn}deg` }] }}><Svg width={9} height={13} viewBox="0 0 15 22"><Path d="M4 3L11 11L4 19" fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>;
};

function Back({ onPress }: { onPress: () => void }) {
  const { stacked } = useLayout();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 }}>
      <Tap onPress={onPress} accessibilityLabel="Back to your notes" style={{ minHeight: 44, minWidth: 64, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        <Arrow turn={180} />
        <Body weight={700}>Back</Body>
      </Tap>
      <Body weight={800} center={!stacked} accessibilityRole="header" style={{ flexGrow: 1 }}>{TRICKS.title}</Body>
      {!stacked && <View style={{ width: 64 }} />}
    </View>
  );
}

/** A day struck by the mole. Its line is orange, and it's always written too. */
function Sabotage({ size }: { size: number }) {
  const c = useColours();
  const { tight } = useLayout();
  return <View style={{ borderBottomWidth: 4, borderColor: c.orange, paddingTop: 1, paddingBottom: 2 }}><Body size={size} line={tight ? 1.05 : 1.15} weight={800} numberOfLines={1}>{SABOTAGE}</Body></View>;
}

function Heads({ days, names, fit, size }: { days: readonly { day: number; sabotage: boolean }[]; names: number; fit: number; size: 'wide' | 'snug' }) {
  const { tight } = useLayout();
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: names }} />
      {days.map(({ day, sabotage }) => (
        <View key={day} accessible accessibilityLabel={`Day ${day}${sabotage ? `, ${SABOTAGE.toLowerCase()}` : ''}`} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Body size={(size === 'wide' ? 15 : 14) * fit} line={1.15} weight={600}>{`Day ${day}`}</Body>
          {sabotage && <Sabotage size={(size === 'wide' ? 14 : tight ? 11.5 : 12) * fit} />}
        </View>
      ))}
    </View>
  );
}

/** What you saw beside what they said: a tick for the same, or "not equal". They differ in shape, and neither says that someone lied. */
function SawMark({ mark, size }: { mark: Mark; size: number }) {
  const c = useColours();
  const same = mark === 'same';
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Circle cx={8} cy={8} r={same ? 8 : 7.15} fill={same ? c.mine : c.white} stroke={same ? 'none' : c.mine} strokeWidth={1.7} />
      <Path d={same ? 'M4 8.4L7 11.3L12 5.2' : 'M4.2 6.2H11.8M4.2 9.8H11.8M10 3.6L6 12.4'} fill="none" stroke={same ? c.white : c.mine} strokeWidth={same ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
/** Beside a word, or under it. */
const MARK = 1.08;

/** A line of what you saw. The whole line opens what "a trick" means. */
function SawLine({ line: { text, trick, end, mark }, why, size, weight, colour }: { line: Line; why: () => void; size: number; weight?: 500 | 600 | 700; colour?: string }) {
  const { body, tight } = useLayout();
  const look = { size, line: tight ? 1.2 : 1.3, weight, colour };
  const marked = (words: React.ReactElement) => {
    if (!mark) return words;
    const wide = (tight ? 0.86 : MARK) * size * body;
    return <View style={{ flexDirection: 'row', gap: tight ? 3 : 5 }}><View style={{ paddingTop: (size * body * look.line - wide) / 2 }}><SawMark mark={mark} size={wide} /></View><View style={{ flex: 1 }}>{words}</View></View>;
  };
  if (!trick) return marked(<Body {...look}>{text}{end}</Body>);
  // At least 44 high for a finger, without moving the lines apart.
  const slop = Math.max(0, (44 - size * body * 1.3) / 2);
  return <Tap onPress={why} hitSlop={{ top: slop, bottom: slop }} accessibilityRole="link" accessibilityHint={TRICKS.title}>{marked(<Body {...look}>{text}<Body {...look} style={{ textDecorationLine: 'underline' }}>{A_TRICK}</Body>{end}</Body>)}</Tap>;
}

const QUIET = '#6F5E84';
/** Staying is the usual thing, so it's quiet. */
const What = ({ move, size, dim, mark, under }: { move: Move; size: number; dim?: boolean; mark?: Mark | null; /** The mark goes under the words, where days are too narrow for it beside. */ under?: boolean }) => {
  const c = useColours();
  const { body, tight } = useLayout();
  const look = { size, line: 1.15, weight: move === 'slip' && !dim ? 700 : 500, colour: move === 'stay' ? QUIET : dim ? c.mut : c.t, center: true } as const;
  if (!mark) return <Body {...look}>{DID[move]}</Body>;
  const wide = MARK * size * body;
  const sign = <SawMark mark={mark} size={wide} />;
  if (under) return <><Body {...look}>{DID[move]}</Body><View style={{ marginTop: tight ? 0 : 1 }}>{sign}</View></>;
  // It hangs off the last word, so the words stay where they'd be without it.
  const words = DID[move].split(' ');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: size * body * 0.25 }}>
      {words.map((word, i) => <View key={word}><Body {...look}>{word}</Body>{i === words.length - 1 && <View style={{ position: 'absolute', left: '100%', marginLeft: 3, top: size * body * 0.04 }}>{sign}</View>}</View>)}
    </View>
  );
};

/* ---------- what everyone said ---------- */

const useText = () => {
  const { stacked, tight } = useLayout();
  return stacked ? { size: 16, line: 1.3 } : tight ? { size: 14, line: 1.2 } : { size: 15, line: 1.3 };
};

function Title({ children, header }: { children: string; header?: boolean }) {
  const { tight } = useLayout();
  return <Body size={tight ? 16 : 17} line={1.2} weight={800} accessibilityRole={header ? 'header' : undefined}>{children}</Body>;
}

/** What's certain, first of all. A screen reader hears it in one go, and all of it opens what "a trick" means. */
function Top({ box: { bold, text, yours }, why }: { box: Box; why: () => void }) {
  const c = useColours();
  const { stacked } = useLayout();
  const look = useText();
  const style = { paddingHorizontal: stacked ? 0 : 5 };
  const words = (
    <>
      <Title>{bold}</Title>
      <Body {...look}>{text.map((part, i) => <Fragment key={i}>{i > 0 && <Body {...look} style={{ textDecorationLine: 'underline' }}>{A_TRICK}</Body>}{part}</Fragment>)}{yours && <Body {...look} weight={700} colour={c.mine}>{` ${OTHERS_MAY_NOT}`}</Body>}</Body>
    </>
  );
  const spokenAs = `${bold} ${text.join(A_TRICK)}${yours ? ` ${OTHERS_MAY_NOT}` : ''}`;
  if (text.length < 2) return <View accessible accessibilityLabel={spokenAs} style={style}>{words}</View>;
  return <Tap onPress={why} accessibilityRole="link" accessibilityLabel={spokenAs} accessibilityHint={TRICKS.title} style={style}>{words}</Tap>;
}

function CantBe({ title, text }: { title: string; text: string }) {
  const { stacked } = useLayout();
  const look = useText();
  return <View style={{ paddingHorizontal: stacked ? 0 : 5 }}><Title header>{title}</Title>{text !== '' && <Body {...look}>{text}</Body>}</View>;
}

function Everyone({ view, why, touched }: { view: Seen; why: () => void; touched: () => void }) {
  const c = useColours();
  const { tight, stacked } = useLayout();
  const [open, setOpen] = useState(false);
  const { box, struck, days, rows, saw, ruledOut } = whatEveryoneSaid(view);
  const { beside, fit, words } = useTable(days.length);
  const names = beside ? 108 : 50;
  const players = (all: Row[]) => all.map((row) => <InWords key={row.seat} row={row} view={view} why={why} />);
  if (words)
    return (
      <>
        <Top box={box} why={why} />
        {struck.length > 0 && <View accessible style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, paddingHorizontal: stacked ? 0 : 5 }}><Sabotage size={14} /><Body line={1.3}>{`on ${daysOf(struck)}`}</Body></View>}
        {players(rows)}
        {ruledOut && <CantBe title={ruledOut.title} text={ruledOut.text} />}
        {ruledOut && players(ruledOut.rows)}
      </>
    );
  const table = (all: Row[], dim?: boolean) => all.map((row) => <TableRow key={row.seat} row={row} view={view} names={names} beside={beside} fit={fit} dim={dim} />);
  /** The last day's mark hangs beside its word until day 4, and needs this on a small phone. */
  const room = { paddingRight: tight && days.length < 4 ? 8 : 0 };
  /** On a small phone, or with a long name, the name goes beside its face. */
  const low = tight || ruledOut?.rows.some(({ name }) => name.length > 8);
  return (
    <>
      <Top box={box} why={why} />
      <View style={room}>
        <Heads days={days} names={names} fit={fit} size={beside ? 'wide' : 'snug'} />
        <View style={{ gap: tight ? 0 : 9, marginTop: tight ? 0 : 3 }}>{table(rows)}</View>
      </View>
      {saw.length > 0 && <View style={{ paddingHorizontal: 5 }}>{saw.map((line) => <SawLine key={line.text} line={line} why={why} size={14} weight={600} colour={c.mine} />)}</View>}
      {ruledOut && (
        <>
          <View style={{ borderTopWidth: 2, borderColor: c.soft, paddingTop: tight ? 3 : 6 }}><CantBe title={ruledOut.title} text={ruledOut.text} /></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: tight ? 6 : 14, rowGap: tight ? 2 : 6, paddingHorizontal: 5, paddingTop: tight ? 1 : 9 }}>
            {!open && ruledOut.rows.map(({ seat, name }) => (
              <View key={seat} accessible accessibilityLabel={spoken(view.players[seat]!)} style={{ flexDirection: low ? 'row' : 'column', alignItems: 'center', gap: low ? 5 : 3, paddingTop: low ? 6 : 0 }}>
                <View style={{ opacity: 0.6 }}><Portrait player={view.players[seat]!} size={low ? 26 : 36} short={low} /></View>
                <Body size={13} line={1.15} weight={600} colour={c.mut}>{name}</Body>
              </View>
            ))}
            <Tap
              onPress={() => {
                touched();
                setOpen(!open);
              }}
              hitSlop={tight ? { top: 3, bottom: 3 } : undefined}
              accessibilityState={{ expanded: open }}
              style={{ marginLeft: 'auto', minHeight: tight ? 38 : 44, borderRadius: 22, backgroundColor: c.bg, flexDirection: 'row', alignItems: 'center', gap: tight ? 5 : 7, paddingHorizontal: tight ? 8 : 13 }}>
              <Body size={tight ? 13 : 14} line={1.2} weight={700}>{WHAT_THEY_SAID}</Body>
              <Arrow turn={open ? -90 : 90} />
            </Tap>
          </View>
          {open && <View style={[{ gap: tight ? 0 : 4 }, room]}>{table(ruledOut.rows, true)}</View>}
        </>
      )}
    </>
  );
}

/** One player: what they said each day, and under it what you saw when that was something else. */
function TableRow({ row: { seat, name, squares }, view, names, beside, fit, dim }: { row: Row; view: Seen; names: number; beside: boolean; fit: number; dim?: boolean }) {
  const { tight } = useLayout();
  const c = useColours();
  const player = view.players[seat]!;
  const face = tight ? 30 : dim ? 32 : beside ? 40 : 38;
  const long = !beside && name.length > 8;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <View accessible accessibilityLabel={spoken(player)} style={{ width: names, zIndex: 1, flexDirection: beside ? 'row' : 'column', alignItems: beside ? 'center' : 'flex-start', gap: beside ? (dim ? 11 : 7) : tight ? 1 : 2, paddingTop: tight ? 7 : 8, paddingLeft: beside && dim ? 9 : 5 }}>
        <View style={{ opacity: dim ? 0.5 : 1 }}><Portrait player={player} size={face} short={tight} /></View>
        {/* A long name under its face runs on under the first days. */}
        <Body size={13} line={1.15} weight={600} colour={dim ? c.mut : c.t} numberOfLines={1} style={beside ? { flexShrink: 1 } : { width: 110 }}>{name}</Body>
      </View>
      <View style={{ flex: 1, paddingTop: tight ? 5 : dim ? 7 : 11 }}>
        <View style={{ flexDirection: 'row' }}>
          {squares.map(({ day, said, mark, spoken: aloud }) => (
            <View key={day} accessible accessibilityLabel={aloud} style={{ flex: 1, minHeight: tight ? 29 : 35, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1 }}><What move={said} size={(beside ? 14 : 13) * fit} dim={dim} mark={mark} under={squares.length > 3} /></View>
          ))}
        </View>
        <Clashes squares={squares} lower={long} />
        {squares.some(({ claims }) => claims.length) && (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'flex-start', paddingTop: long && !squares.some(({ clash }) => clash) ? 16 : 3 }}>
            {squares.map(({ day, claims }) => (
              <View key={day} style={{ flex: 1, paddingHorizontal: 2, gap: 3 }}>
                {claims.map((one) => <Body key={one} size={12} line={1.15} weight={600} colour={dim ? c.mut : c.t} center>{one}</Body>)}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const LINE = 28;
/** "You saw: stopped", each under its own day with a small arrow. The square's own words already say it to a screen reader. */
function Clashes({ squares, lower }: { squares: readonly Square[]; lower: boolean }) {
  const c = useColours();
  const { width: screen, body } = useLayout();
  const clashes = squares.flatMap(({ clash }, column) => (clash ? [{ clash, column }] : []));
  const row = useRef<ComponentRef<typeof View>>(null);
  const boxes = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const [measured, setMeasured] = useState<{ room: number; widths: number[] }>();
  // Measured before it's first drawn, so nothing jumps.
  useLayoutEffect(() => {
    if (row.current) setMeasured({ room: row.current.offsetWidth ?? 0, widths: boxes.current.map((box) => box?.offsetWidth ?? 0) });
  }, [screen, body, clashes.length]);
  if (!clashes.length) return null;
  const places = placeBoxes(clashes.map(({ column }, i) => ({ column, width: measured?.widths[i] ?? 0 })), squares.length, measured?.room ?? 0);
  const top = 5 + (lower ? 13 : 0);
  const line = Math.max(LINE, 17 * body + 11);
  return (
    <View ref={row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: top + line * (Math.max(...places.map((one) => one.line)) + 1) - 2, opacity: measured ? 1 : 0 }}>
      {clashes.map(({ clash, column }, i) => {
        const { x, at, line: down } = places[i]!;
        return (
          <View key={column} style={{ position: 'absolute', left: 0, right: 0, top: top + down * line }}>
            <View style={{ position: 'absolute', left: at - 6, top: -5, borderLeftWidth: 6, borderRightWidth: 6, borderBottomWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: c.mine }} />
            <View ref={(box) => void (boxes.current[i] = box)} style={{ position: 'absolute', left: x, borderWidth: 2, borderColor: c.mine, borderRadius: 9, backgroundColor: c.white, paddingTop: 2, paddingBottom: 3, paddingHorizontal: 8 }}>
              <Body size={13} line={17 / 13} weight={700} colour={c.mine} numberOfLines={1}>{`You saw: ${DID[clash].toLowerCase()}`}</Body>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** One player when the table doesn't fit: the same facts as lines. */
function InWords({ row: { seat, name, said, saw }, view, why }: { row: Row; view: Seen; why: () => void }) {
  const c = useColours();
  const player = view.players[seat]!;
  return (
    <View style={{ gap: 4, borderTopWidth: 2, borderColor: c.soft, paddingTop: 14 }}>
      <View accessible accessibilityLabel={spoken(player)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Portrait player={player} size={52} />
        <Body weight={800} style={{ flexShrink: 1 }}>{name}</Body>
      </View>
      {said.map((line) => <Body key={line} line={1.3}>{line}</Body>)}
      {saw.map((line) => <SawLine key={line.text} line={line} why={why} size={16} weight={700} colour={c.mine} />)}
    </View>
  );
}

/* ---------- your days ---------- */

function Days({ view, why }: { view: Seen; why: () => void }) {
  const { days, saw, waits, tip } = yourDays(view);
  const { words } = useTable(days.length);
  return (
    <>
      {words ? <DaysInWords days={days} waits={waits} /> : <DaysTable days={days} waits={waits} />}
      {view.you.mole ? <MoleDays days={days} saw={saw} why={why} /> : saw.length > 0 && <WhatYouSaw saw={saw} why={why} words={words} />}
      {tip && <Tip>{tip}</Tip>}
    </>
  );
}
type Day = ReturnType<typeof yourDays>['days'][number];

function Tip({ children }: { children: string }) {
  const c = useColours();
  const { stacked } = useLayout();
  return <Body size={15} line={1.3} colour={c.mut} style={{ paddingHorizontal: stacked ? 0 : 5 }}>{children}</Body>;
}

function DaysTable({ days, waits }: { days: readonly Day[]; waits: string | null }) {
  const c = useColours();
  const { beside, fit } = useTable(days.length);
  // No wider than its labels need, or two "Sabotage" headings touch.
  const names = beside ? 96 : 62;
  const size = (beside ? 14 : 13) * fit;
  /** A screen reader hears a whole day at its first square, so the next two rows stay silent. */
  const row = (label: string, square: (day: Day) => React.ReactNode, { height = 40, aloud }: { height?: number; aloud?: (day: Day) => string } = {}) => (
    <View style={{ flexDirection: 'row', minHeight: height }} accessibilityElementsHidden={!aloud} importantForAccessibility={aloud ? 'auto' : 'no-hide-descendants'}>
      <View style={{ width: names, justifyContent: 'center', paddingLeft: 5 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Body size={size} line={1.15} colour={c.mut}>{label}</Body></View>
      {days.map((day) => <View key={day.day} accessible={!!aloud} accessibilityLabel={aloud?.(day)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 1 }}>{square(day)}</View>)}
    </View>
  );
  const number = (n: number) => <Body size={17} line={1.2} weight={600}>{n}</Body>;
  return (
    <View>
      <View style={{ paddingBottom: 8 }}><Heads days={days} names={names} fit={fit} size={beside ? 'wide' : 'snug'} /></View>
      {row('You did', ({ did }) => <What move={did} size={size} />, { aloud: ({ spoken: all }) => all })}
      {row('You said', ({ said, lie }) => <><What move={said} size={size} />{lie && <Lie plain />}</>)}
      {row('Spied on you', ({ spied }) => <Body size={size} line={1.15} weight={spied ? 700 : 500} colour={spied ? c.t : QUIET}>{spied ? 'Yes' : 'No'}</Body>)}
      {row('You added', ({ km, of }) => <><Body size={size} line={1.15} weight={700}>{`${km} km`}</Body><Body size={size} line={1.15} colour={c.mut}>{`of ${of ?? '?'}`}</Body></>, { height: 34, aloud: ({ added }) => added })}
      <Body size={16} line={1.3} weight={800} accessibilityRole="header" style={{ paddingTop: 8, paddingHorizontal: 5, paddingBottom: 1 }}>{EVERYONE}</Body>
      {row('Stopped', ({ slippedAway }) => number(slippedAway), { height: beside ? 24 : 40, aloud: ({ counted }) => counted.slippedAway })}
      {row('Lied', ({ lied }) => number(lied), { height: 24, aloud: ({ counted }) => counted.lied })}
      {/* A screen reader has just heard it, with what you added. */}
      {waits && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ paddingTop: 5, paddingHorizontal: 5 }}><Body size={14} line={1.3} colour={c.mut}>{waits}</Body></View>}
    </View>
  );
}

function DaysInWords({ days, waits }: { days: readonly Day[]; waits: string | null }) {
  const c = useColours();
  const fact = (what: string, answer: string | number, aloud?: string) => (
    <View key={what} accessible accessibilityLabel={aloud} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
      <Body line={1.3} colour={c.mut} style={{ flexShrink: 1 }}>{what}</Body>
      <Body line={1.3} weight={800} style={{ flexShrink: 1, textAlign: 'right' }}>{answer}</Body>
    </View>
  );
  return days.map(({ day, sabotage, did, said, lie, spied, km, of, added, slippedAway, lied }) => (
    <View key={day} style={{ gap: 4, borderTopWidth: 2, borderColor: c.soft, paddingTop: 9 }}>
      <View accessible accessibilityRole="header" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 }}><Body line={1.3} weight={800}>{`Day ${day}`}</Body>{sabotage && <Sabotage size={14} />}</View>
      {fact('You did', DID[did])}
      {fact('You said', `${DID[said]}${lie ? ', a lie' : ''}`)}
      {fact('Spied on you', spied ? 'Yes' : 'No')}
      {fact('You added', of === null ? `${km} km` : `${km} of ${of} km`, added)}
      {of === null && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Body line={1.3} colour={c.mut}>{waits}</Body></View>}
      {fact('Stopped, counting you', slippedAway)}
      {fact('Lied, counting you', lied)}
    </View>
  ));
}

function WhatYouSaw({ saw, why, words }: { saw: readonly Line[]; why: () => void; words: boolean }) {
  const c = useColours();
  const { stacked } = useLayout();
  const size = stacked ? 16 : 15;
  return (
    <View style={[{ gap: 3, paddingHorizontal: stacked ? 0 : 5 }, words && { borderTopWidth: 2, borderColor: c.soft, paddingTop: 9 }]}>
      <Body size={16} line={1.3} weight={800} colour={c.mine} accessibilityRole="header">{YOU_SAW}</Body>
      {saw.map((line) => (
        <View key={line.day + line.text} style={{ flexDirection: stacked ? 'column' : 'row', columnGap: 4 }}>
          <Body size={size} line={1.3} colour={c.mut} style={{ minWidth: stacked ? undefined : 52 }}>{`Day ${line.day}`}</Body>
          <View style={stacked ? undefined : { flex: 1 }}><SawLine line={line} why={why} size={size} /></View>
        </View>
      ))}
    </View>
  );
}

/** For the mole, day by day: what your sabotage did, then who you saw and whether they're any use to blame. */
function MoleDays({ days, saw, why }: { days: readonly Day[]; saw: readonly Line[]; why: () => void }) {
  const c = useColours();
  const { stacked } = useLayout();
  const size = stacked ? 16 : 15;
  return days.map(({ day, mine }) => {
    const seen = saw.filter((line) => line.day === day);
    return (
      <View key={day} style={{ gap: 3, borderTopWidth: 2, borderColor: c.soft, paddingTop: 9, paddingHorizontal: stacked ? 0 : 5 }}>
        <Body size={16} line={1.3} weight={800} accessibilityRole="header">{`Day ${day}`}</Body>
        {mine && <Body size={size} line={1.3} weight={800}>{mine.title}</Body>}
        {mine?.lines.map((line) => <Body key={line} size={size} line={1.3}>{line}</Body>)}
        {seen.map((line) => <SawLine key={line.text} line={line} why={why} size={size} />)}
        {!seen.length && <Body size={size} line={1.3} colour={c.mut}>{NO_SPY}</Body>}
      </View>
    );
  });
}

/* ---------- who suspects whom ---------- */

type SoFar = ReturnType<typeof suspectsSoFar>;
const HIDDEN = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

/** A small face, without a bot's antenna. */
const Face = ({ view, seat, size, mood }: { view: Seen; seat: number; size: number; mood?: 'shocked' }) => <Portrait player={{ shoe: view.players[seat]!.shoe }} size={size} mood={mood} />;

/** From someone to whom they picked. */
const PickArrow = ({ width, height }: { width: number; height: number }) => <Svg width={width} height={height} viewBox="0 0 8 13"><Path d="M1.5 1.5L6.5 6.5L1.5 11.5" fill="none" stroke={QUIET} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></Svg>;

/** Behind the same pick two nights running: from this night's face to the next one's. */
function Band({ half, height, radius, bottom }: { half: number; height: number; radius: number; bottom: number }) {
  const c = useColours();
  return <View style={{ position: 'absolute', left: '50%', right: '-50%', marginLeft: -half, marginRight: -half, bottom, height, borderRadius: radius, backgroundColor: c.lilac }} />;
}
const joins = (picks: readonly (number | null)[], i: number) => picks[i] !== null && picks[i] === picks[i + 1];

/** The night's top suspect, with how many picked them. */
function TopFace({ view, seat, picks, size, badge, at }: { view: Seen; seat: number; picks: number; size: number; badge: number; at: { right: number; top: number } }) {
  const c = useColours();
  return (
    <View>
      <Face view={view} seat={seat} size={size} mood="shocked" />
      <View style={{ position: 'absolute', ...at, minWidth: badge, height: badge, borderRadius: badge / 2, borderWidth: 2, borderColor: c.card, backgroundColor: c.t, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ fontFamily: 'Figtree-ExtraBold', fontSize: badge * 0.67, color: c.card }}>{picks}</Text>
      </View>
    </View>
  );
}

/** A row for each player, with the face they picked each night, and under them each night's top suspect. */
function SuspectsTable({ view, nights, rows, tops }: SoFar & { view: Seen }) {
  const c = useColours();
  const layout = useLayout();
  const { body } = layout;
  // A short or narrow phone, such as an iPhone SE, needs the closer sizes to fit every player.
  const small = layout.small || layout.tight || layout.width < 375;
  const few = nights.length < 3;
  const named = nights.length === 1;
  const face = small ? 30 : 40;
  const text = small ? 13 : 14;
  // Larger text needs a wider column for the names.
  const names = (few ? 128 : small ? 98 : 122) + (body - 1) * 60;
  const column = named ? { flex: 1 } : few ? { width: 92 } : { flex: 1 };
  const cell = [column, { alignItems: named ? 'flex-start' : 'center', justifyContent: 'center', minHeight: face + 8 }] as const;
  const across = { flexDirection: 'row', alignItems: 'center' } as const;
  const word = (seat: number) => (seat === view.seat ? 'You' : view.players[seat]!.name);
  return (
    <View style={{ gap: small ? 3 : 9, paddingTop: small ? 3 : 5 }}>
      <Body size={small ? 16 : 17} line={1.2} weight={800} accessibilityRole="header" style={{ paddingLeft: 5 }}>{SUSPECTS_TITLE}</Body>
      <View {...HIDDEN} style={across}>
        <View style={{ width: names }} />
        {nights.map((night) => <View key={night} style={[column, { alignItems: named ? 'flex-start' : 'center' }]}><Body size={text} line={1.2} weight={600} numberOfLines={1}>{nightHead(night)}</Body></View>)}
      </View>
      {rows.map(({ seat, name, picks, said }) => (
        <View key={seat} accessible accessibilityLabel={said} style={across}>
          <View style={[across, { width: names, paddingLeft: 5, gap: small ? 4 : 7 }]}>
            <Face view={view} seat={seat} size={face} />
            <Body size={small ? 12.5 : 14} line={1.2} weight={700} numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Body>
            <View style={{ position: 'absolute', right: few ? (small ? 12 : 10) : small ? 0 : 2 }}><PickArrow width={small ? 7 : 8} height={13} /></View>
          </View>
          {picks.map((whom, i) => (
            <View key={nights[i]} style={cell}>
              {joins(picks, i) && <Band half={face / 2 + 4} height={face + 8} radius={14} bottom={0} />}
              <View style={[across, { gap: 7 }]}>
                {whom === null ? <View style={{ width: face - 6, height: face - 6, margin: 3, borderRadius: (face - 6) * 0.24, borderWidth: 2, borderStyle: 'dashed', borderColor: c.plan }} /> : <Face view={view} seat={whom} size={face} />}
                {named && whom !== null && <Body size={text} line={1.2} weight={700}>{word(whom)}</Body>}
              </View>
            </View>
          ))}
        </View>
      ))}
      <View style={{ height: 2, backgroundColor: c.soft }} />
      <View style={[across, { paddingTop: small ? 6 : 7, paddingBottom: small ? 2 : 3 }]}>
        <View {...HIDDEN} style={{ width: names, paddingLeft: 5 }}><Body size={text} line={1.2} weight={800}>{TOP_SUSPECT}</Body></View>
        {tops.map(({ night, seats, picks, said }) => {
          const many = seats.length > 2;
          // With all four nights the columns are narrow: tied faces shrink and close up, so each night's tie stays its own group.
          const crowded = tops.length > 3;
          const [size, badge, at] = many ? (crowded ? [small ? 14 : 16, small ? 14 : 15, { right: -2, top: -11 }] : [18, 15, { right: -3, top: -11 }]) : seats.length > 1 ? (crowded ? [small ? 18 : 21, small ? 14 : 15, { right: small ? -2 : -3, top: -8 }] : [Math.round(face * 0.66), small ? 16 : 17, { right: -6, top: -8 }]) : [face, small ? 18 : 21, { right: -9, top: -7 }];
          return (
            <View key={night} accessible accessibilityLabel={said} style={[column, across, { justifyContent: named ? 'flex-start' : 'center', columnGap: crowded ? (many ? 2 : small ? 4 : 5) : many ? 3 : small ? 9 : 10, minHeight: face }]}>
              {seats.map((seat) => <TopFace key={seat} view={view} seat={seat} picks={picks} size={size} badge={badge} at={at} />)}
              {!seats.length && <Body size={17} line={1.2} weight={800} colour={QUIET}>–</Body>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** At large text, a block for each player. Every night still fits across. */
function SuspectsBlocks({ view, nights, rows, tops }: SoFar & { view: Seen }) {
  const c = useColours();
  const { body } = useLayout();
  const column = useRoom() / 4;
  const face = Math.min(56, column - 10);
  // The night's name is as large as fits above a face.
  const head = (night: number) => <Body size={Math.min(20, column / 4) / body} line={1.3} weight={600} numberOfLines={1}>{nightHead(night)}</Body>;
  const block = { gap: 8, borderTopWidth: 2, borderColor: c.soft, paddingTop: 12 } as const;
  const quarter = { width: '25%', alignItems: 'center' } as const;
  return (
    <>
      <Body size={17} line={1.2} weight={800} accessibilityRole="header">{SUSPECTS_TITLE}</Body>
      {rows.map(({ seat, name, picks, said }) => (
        <View key={seat} accessible accessibilityLabel={said} style={block}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Face view={view} seat={seat} size={52} />
            <Body line={1.2} weight={800} style={{ flexShrink: 1 }}>{name}</Body>
            <PickArrow width={14} height={22} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            {picks.map((whom, i) => (
              <View key={nights[i]} style={quarter}>
                {head(nights[i]!)}
                <View style={{ alignSelf: 'stretch', alignItems: 'center', paddingVertical: 5 }}>
                  {joins(picks, i) && <Band half={face / 2 + 5} height={face + 10} radius={18} bottom={0} />}
                  {whom === null ? <View style={{ width: face - 6, height: face - 6, margin: 3, borderRadius: (face - 6) * 0.24, borderWidth: 2, borderStyle: 'dashed', borderColor: c.plan }} /> : <Face view={view} seat={whom} size={face} />}
                </View>
              </View>
            ))}
          </View>
        </View>
      ))}
      <View style={block}>
        <View {...HIDDEN}><Body line={1.2} weight={800}>{TOP_SUSPECT}</Body></View>
        <View style={{ flexDirection: 'row' }}>
          {tops.map(({ night, seats, picks, said }) => (
            <View key={night} accessible accessibilityLabel={said} style={[quarter, { gap: 12 }]}>
              {head(night)}
              {seats.map((seat) => <TopFace key={seat} view={view} seat={seat} picks={picks} size={face} badge={30} at={{ right: -12, top: -12 }} />)}
              {!seats.length && <Body size={20 / body} line={1.2} weight={800} colour={QUIET}>–</Body>}
            </View>
          ))}
        </View>
      </View>
    </>
  );
}

/** Who picked whom, night by night: the same picks the round table turned over. */
function Suspects({ view }: { view: Seen }) {
  const { stacked } = useLayout();
  const soFar = suspectsSoFar(view);
  const look = useText();
  const side = { paddingHorizontal: stacked ? 0 : 5 };
  const { nights, rows } = soFar;
  if (!nights.length) return <Body {...look} style={{ ...side, paddingTop: 4 }}>{NO_NIGHTS}</Body>;
  // No pick on any night so far leaves nothing to draw.
  if (rows.every(({ picks }) => picks.every((whom) => whom === null))) return <><View style={side}><Title header>{SUSPECTS_TITLE}</Title></View><Body {...look} style={side}>{NOBODY_PICKED}</Body></>;
  return stacked ? <SuspectsBlocks view={view} {...soFar} /> : <SuspectsTable view={view} {...soFar} />;
}
