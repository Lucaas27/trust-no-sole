import { GOAL } from '@trust-no-sole/engine';
import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { game as store } from '@/game/store';
import { useColours, useLayout } from '@/theme';
import { errandLine, ROLE, ROWS } from '@/words/words';

import { Switch } from './controls';
import { Body, Display, Heading3 } from './text';

/** Inside "Your role": the role, the errand and what the mole can do. An innocent only reads the four rows. */
export function RolePanel({ game: { view, pace, turn } }: { game: Seen }) {
  const c = useColours();
  const { stacked } = useLayout();
  const { errand, free } = view.you;
  return (
    <>
      <Display size={22} accessibilityRole="header">{ROLE.title}</Display>
      <Body>{ROLE.goal}</Body>
      {errand && (
        <>
          <Heading3>Your errand</Heading3>
          <Body>{errandLine(errand)}</Body>
        </>
      )}
      {free && pace === GOAL && view.phase === 'day' && <Switch label="Use my free extra mile" about={view.day === view.balance.days ? 'Today is the last chance.' : undefined} on={turn.free} onChange={(on) => store.turn({ free: on })} />}
      <Heading3>{ROLE.moleCan}</Heading3>
      {ROWS.map(({ name, what, left }) => (
        <View key={name} accessible accessibilityLabel={`${name}${left && `, ${left}`}. ${what}`} style={{ minHeight: 48, borderRadius: 14, backgroundColor: c.bg, paddingVertical: 9, paddingHorizontal: 12 }}>
          <View style={{ flexDirection: stacked ? 'column' : 'row', justifyContent: 'space-between', columnGap: 10 }}>
            <Body weight={700} style={{ flexShrink: 1 }}>{name}</Body>
            {left !== '' && <Body weight={700} size={15}>{left}</Body>}
          </View>
          <Body size={15} line={1.25}>{what}</Body>
        </View>
      ))}
    </>
  );
}
