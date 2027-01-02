import { EASY, EXTRA, type Row, type Turn } from '@trust-no-sole/engine';
import { useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useColours, useLayout } from '@/theme';
import { leftOf, leftWords, MOLE_ROLE, moleRow, rowSpoken } from '@/words/mole';
import { ROLE, ROWS } from '@/words/words';

import { Tap } from './controls';
import { others, Picker } from './players';
import { Body, Display, Heading3, Small } from './text';

/** In the order of `ROWS`. */
const KINDS: readonly Row[] = ['nothing', 'sabotage', 'falseTrail', 'coverStory'];

type Props = {
  game: Seen;
  /** Only the mole ever chooses. */
  onChoose: (turn: Partial<Turn>) => void;
  /** Every tap in here keeps the panel open, also a screen reader's. */
  touched: () => void;
  /** An opened row may be out of sight. */
  reveal: (view: ComponentRef<typeof View>) => void;
};

/**
 * Behind the green "Your role" button. Everyone's rows open with a tap, one at a time, so a tap gives nobody away.
 * An innocent only reads them. The mole's also say what is left, and the open one is the chosen one.
 */
export function RolePanel({ game: { view, turn, pace }, onChoose, touched, reveal }: Props) {
  const c = useColours();
  const { stacked } = useLayout();
  const { bag, mole } = view.you;
  const slow = pace === EASY;
  // The mole finds their choice open. "No sabotage" is there before anything is chosen, so it starts shut, as everyone's does.
  const [open, setOpen] = useState<Row | null>(mole && turn.row !== 'nothing' ? turn.row : null);
  const views = useRef<Partial<Record<Row, ComponentRef<typeof View>>>>({});
  const press = (row: Row) => {
    touched();
    if (row === open && (!mole || row === turn.row)) return;
    setOpen(row);
    if (mole && !slow) onChoose({ row, trail: row === 'falseTrail' ? turn.trail : null });
  };
  return (
    <>
      <Display size={22} accessibilityRole="header">{mole ? MOLE_ROLE.title : ROLE.title}</Display>
      <Body>{!mole ? ROLE.goal : view.left ? MOLE_ROLE.goal : MOLE_ROLE.reachedRome}</Body>
      <Heading3>{mole ? MOLE_ROLE.can : ROLE.moleCan}</Heading3>
      {mole && slow && <Body>{MOLE_ROLE.slow}</Body>}
      {ROWS.map(({ name, what, left }, i) => {
        const row = KINDS[i]!;
        const count = bag && leftOf(bag, row);
        const empty = count === 0;
        const end = !bag ? left : count === null ? '' : leftWords(count);
        const shown = open === row && !empty;
        const chosen = mole && !slow && !empty && turn.row === row;
        return (
          <View
            key={row}
            ref={(one) => void (views.current[row] = one ?? undefined)}
            collapsable={false}
            onLayout={() => shown && views.current[row] && reveal(views.current[row])}
            // The edge is always there, so an opened row moves nothing sideways.
            style={{ borderRadius: 14, borderWidth: 3, borderColor: shown ? c.on : c.bg, backgroundColor: c.bg }}>
            <Tap
              onPress={() => press(row)}
              disabled={empty}
              accessibilityLabel={rowSpoken(name, end, chosen)}
              accessibilityState={{ expanded: shown, selected: chosen, disabled: empty }}
              style={{ minHeight: 42, justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 9 }}>
              <View style={{ flexDirection: stacked ? 'column' : 'row', justifyContent: 'space-between', columnGap: 10 }}>
                <Body weight={700} style={{ flexShrink: 1 }}>{name}</Body>
                {end !== '' && <Body weight={700} size={15}>{end}</Body>}
              </View>
            </Tap>
            {shown && (
              <View style={{ paddingHorizontal: 9, paddingBottom: 6, gap: 8 }}>
                <Body size={15} line={1.25}>{mole ? moleRow(row, pace === EXTRA) : what}</Body>
                {chosen && row === 'falseTrail' && (
                  <>
                    <Picker
                      choices={others(view.players, view.seat)}
                      chosen={turn.trail === null ? [] : [turn.trail]}
                      onChoose={([trail]) => (touched(), onChoose({ trail: trail ?? null }))}
                    />
                    {turn.trail === null && <Small>{MOLE_ROLE.noTrail}</Small>}
                  </>
                )}
                {chosen && row !== 'nothing' && turn.move === 'stay' && <Small>{MOLE_ROLE.needsStop}</Small>}
              </View>
            )}
          </View>
        );
      })}
    </>
  );
}
