import { travellers, type Mood } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import type { Player, Seat, ShoeId } from '@trust-no-sole/engine';
import { useState } from 'react';
import { View } from 'react-native';

import { Timed } from '@/clips/stage';
import { pickNext } from '@/pick';
import { tokens, useColours, useLayout } from '@/theme';
import { ranked } from '@/words/words';

import { Tap, Tick } from './controls';
import { Body, Display } from './text';

export type Face = { shoe: ShoeId; bot?: boolean };
/** How a screen reader says a name. */
export const spoken = ({ name, bot }: { name: string; bot?: boolean }) => `${name}${bot ? ', bot' : ''}`;

/** A traveller's face in its frame. Bots have an antenna. */
export function Portrait({ player, size = tokens.portrait[1], mood = 'neutral', tile, short }: { player: Face; size?: number; mood?: Mood; tile?: string; short?: boolean }) {
  const c = useColours();
  const moods = travellers[player.shoe].portrait;
  // A bot's antenna. A short one leaves room for a name right above it.
  const [stick, ball, top] = short ? [5, 5, -7] : [7, 7, -11];
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size * tokens.radius.portraitShare, backgroundColor: tile ?? c.tile, overflow: 'hidden' }}>
        <Picture drawing={moods[mood] ?? moods.neutral} width={size} height={size} />
      </View>
      {player.bot && (
        <>
          <View style={{ position: 'absolute', left: size * 0.78 - 1.5, top: 1 - stick, width: 3, height: stick, backgroundColor: c.t }} />
          <View style={{ position: 'absolute', left: size * 0.78 - ball / 2, top, width: ball, height: ball, borderRadius: ball / 2, backgroundColor: c.t }} />
        </>
      )}
    </View>
  );
}

/** Someone you can pick. `id` is their seat, or their place in a list. */
export type Choice = Face & { id: number; name: string };
/** Everyone but you, by seat. */
export const others = (players: readonly Player[], you: Seat): Choice[] => players.flatMap((one, id) => (id === you ? [] : [{ ...one, id }]));

export function Picker({ choices, chosen, onChoose, max = 1, columns: wide }: { choices: readonly Choice[]; chosen: readonly number[]; onChoose: (ids: number[]) => void; max?: number; columns?: number }) {
  const c = useColours();
  const { stacked, body, width: screen, side } = useLayout();
  const [width, setWidth] = useState(screen - 2 * side);
  const columns = stacked ? 2 : (wide ?? (choices.length > 5 ? 4 : choices.length));
  const cell = (width - 13 * (columns - 1)) / columns;
  const size = Math.min(cell, stacked ? 96 : 76);
  return (
    <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 13, rowGap: 14 }}>
      {choices.map((one) => {
        const at = chosen.indexOf(one.id);
        const on = at >= 0;
        return (
          <Tap
            key={one.id}
            onPress={() => onChoose(pickNext(chosen, one.id, max))}
            accessibilityLabel={`${spoken(one)}${on && max > 1 ? `, pick ${at + 1}` : ''}`}
            accessibilityState={{ selected: on }}
            style={{ width: cell, alignItems: 'center', paddingTop: 4, gap: 5 }}>
            <View>
              <Portrait player={one} size={size} />
              {on && <View style={{ position: 'absolute', top: -6.5, left: -6.5, right: -6.5, bottom: -6.5, borderWidth: 3.5, borderColor: c.on, borderRadius: size * tokens.radius.portraitShare + 6.5 }} />}
              {on && (
                <View style={{ position: 'absolute', right: -9, top: -8, minWidth: 29, height: 29, borderRadius: 14.5, borderWidth: 2, borderColor: c.bg, backgroundColor: c.on, alignItems: 'center', justifyContent: 'center' }}>
                  {max > 1 ? <Body weight={800} size={15 / body} line={1.2} colour={c.ont}>{at + 1}</Body> : <Tick size={0.7} />}
                </View>
              )}
            </View>
            {/* It may use the gap beside it. The longest name in bold is wider than its face on a narrow phone. */}
            <Body weight={on ? 800 : 600} size={tokens.size.pickerName} center style={{ marginHorizontal: -6 }}>{one.name}</Body>
          </Tap>
        );
      })}
    </View>
  );
}

/** Votes or suspicions as bars, always with the number. Leaves out anyone with none. */
export function Votes({ players, counts, tile }: { players: readonly Player[]; counts: readonly number[]; tile?: string }) {
  const c = useColours();
  const { stacked } = useLayout();
  const most = Math.max(...counts);
  return (
    <View style={{ gap: 12, paddingTop: 6 }}>
      {ranked(counts).map((seat, i) => {
        const bar = <View style={{ flex: stacked ? undefined : 1, width: stacked ? '100%' : undefined }}><Timed id={`bar${i}`} style={{ height: 16, borderRadius: 8, minWidth: 10, width: `${(100 * counts[seat]!) / most}%`, backgroundColor: c.on, transformOrigin: 'left' }} /></View>;
        return (
          <Timed key={seat} id={`vote${i}`}>
          <View accessible accessibilityLabel={`${spoken(players[seat]!)}, ${counts[seat]}`} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Portrait player={players[seat]!} tile={tile} />
              <Body weight={700} style={stacked ? { flex: 1 } : { minWidth: 62 }}>{players[seat]!.name}</Body>
              {!stacked && bar}
              <Display size={19} style={{ minWidth: 20 }}>{counts[seat]}</Display>
            </View>
            {stacked && bar}
          </View>
          </Timed>
        );
      })}
    </View>
  );
}

/** Everyone on the trip, three in a row. */
export function People({ players }: { players: readonly Player[] }) {
  const { stacked } = useLayout();
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', rowGap: 14 }}>
      {players.map((one, seat) => (
        <View key={seat} accessible accessibilityLabel={spoken(one)} style={stacked ? { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 11 } : { width: '33.33%', alignItems: 'center', gap: 4, paddingTop: 11 }}>
          <Portrait player={one} size={72} />
          <Body weight={700} size={tokens.size.small} style={stacked ? { flex: 1 } : undefined}>{one.name}</Body>
        </View>
      ))}
    </View>
  );
}
