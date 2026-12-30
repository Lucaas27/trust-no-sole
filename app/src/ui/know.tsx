import type { View as Seen } from '@trust-no-sole/engine';
import { View } from 'react-native';

import { useColours } from '@/theme';
import { clues, SPY_ONE_DAY } from '@/words/words';

import { Portrait } from './players';
import { Body, Heading3 } from './text';

/** Everyone you spied on and what it means, for the inside of a green cover. */
export function Know({ view }: { view: Seen }) {
  const c = useColours();
  const { players, you, days, phase } = view;
  const list = clues(you.days, days, players, you.mole);
  return (
    <>
      <Heading3 colour={c.ink}>What you know</Heading3>
      {!list.length && <Body colour={c.ink}>{phase === 'vote' ? 'You stayed' : SPY_ONE_DAY}</Body>}
      {list.map(({ day, who, title, text }, i) => (
        <View key={`${day} ${who}`} accessible accessibilityLabel={`${title}. ${text}`.trim()} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: i ? 11 : 4, borderTopWidth: i ? 2 : 0, borderColor: c.soft }}>
          <Portrait player={players[who]!} size={40} />
          <View style={{ flex: 1 }}>
            <Body weight={800} colour={c.ink}>{title}</Body>
            {text !== '' && <Body size={15} line={1.27} colour={c.ink}>{text}</Body>}
          </View>
        </View>
      ))}
    </>
  );
}
