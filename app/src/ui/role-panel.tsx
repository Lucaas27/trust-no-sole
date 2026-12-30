import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useColours, useLayout } from '@/theme';
import { ROLE, ROWS } from '@/words/words';

import { ErrandBox } from './errand';
import { Body, Display, Heading3 } from './text';

/** Inside "Your role": the role, the errand and what the mole can do. An innocent only reads the four rows. */
export function RolePanel({ game }: { game: Seen }) {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <>
      <Display size={22} accessibilityRole="header">{ROLE.title}</Display>
      <Body>{ROLE.goal}</Body>
      <ErrandBox game={game} explain />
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
