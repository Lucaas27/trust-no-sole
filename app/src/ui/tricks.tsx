import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useColours, useLayout, useNight } from '@/theme';
import { TRICKS, trickSpoken } from '@/words/tricks';

import { QUESTION_MARK } from './controls';
import { Body } from './text';

const [TICK, ARROW] = ['M4 10.5l4 4 8-9', 'M4 2l6 5-6 5'];
/** Between the two pictures. */
const BETWEEN = 18;
/** The pictures stay side by side, so their words can only grow this much. */
const GROWS_TO = 1.7;

function Icon({ path, box, size, stroke }: { path: string; box: number; size: number; stroke: number }) {
  const c = useColours();
  return <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}><Path d={path} fill="none" stroke={c.t} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

/** `sees` is what a spy is shown, with its green edge. */
function Tile({ picture, text, width, sees }: { picture: keyof typeof pictures; text: string; width: number; sees?: boolean }) {
  const c = useColours();
  const night = useNight();
  const { body } = useLayout();
  const drawing = pictures[picture];
  const inside = width - 14;
  const edge = sees ? 3 : 2;
  return (
    <View style={[{ borderRadius: 16 }, sees && night && { padding: 2, margin: -2, backgroundColor: c.white }]}>
      <View style={{ width, borderRadius: 14, borderWidth: edge, borderColor: sees ? GREEN : LILAC, backgroundColor: night ? c.white : PALE, alignItems: 'center', paddingTop: 7 - edge, paddingBottom: 9 - edge }}>
        <Picture drawing={drawing} width={inside} height={(inside * drawing.box[3]) / drawing.box[2]} />
        <Body weight={800} size={(16 * Math.min(body, GROWS_TO)) / body} line={1.15} colour={c.ink} center>{text}</Body>
      </View>
    </View>
  );
}
const [GREEN, LILAC, PALE] = ['#0F6B4F', '#B99CEC', '#F6F1FF'];

/** `inside` is for the green panel, where there's less room. `uses` is for How to play. */
export function Tricks({ inside, uses }: { inside?: boolean; uses?: boolean }) {
  const c = useColours();
  const { stacked, tight } = useLayout();
  const [room, setRoom] = useState(0);
  const size = inside || tight ? (stacked ? 16 : 15) : 16;
  const most = stacked ? Infinity : tight ? (inside ? 104 : 120) : inside ? 128 : Infinity;
  const column = Math.max(0, (room - BETWEEN - 6) / 2);
  const width = Math.min(column, most + 14);
  const gap = tight ? 11 : inside ? 12 : 18;
  const side = { flex: 1, alignItems: 'center' } as const;
  return (
    <View onLayout={(e) => setRoom(Math.floor(e.nativeEvent.layout.width))} style={{ gap }}>
      <Body size={size}>{TRICKS.intro}</Body>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', gap: 3 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={side}><Body size={14} weight={600} line={1.2} colour={c.mut} center>{TRICKS.heads[0]}</Body></View>
          <View style={{ width: BETWEEN }} />
          <View style={side}><Body size={14} weight={600} line={1.2} colour={c.mut} center>{TRICKS.heads[1]}</Body></View>
        </View>
        <View style={{ gap }}>
          {TRICKS.list.map((trick) => (
            <View key={trick.name} accessible accessibilityLabel={trickSpoken(trick, uses)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <View style={side}>{room > 0 && <Tile {...trick.happened} width={width} />}</View>
                <View style={{ width: BETWEEN, alignItems: 'center' }}><Icon path={ARROW} box={14} size={14} stroke={2.6} /></View>
                <View style={side}>{room > 0 && <Tile {...trick.seen} width={width} sees />}</View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 10, marginTop: tight ? 4 : 6 }}>
                <Body size={size === 15 ? 17 : 18} weight={800} line={1.25}>{trick.name}</Body>
                {uses && <Body size={15} weight={600} colour={c.mut}>{TRICKS.use}</Body>}
              </View>
              <Body size={size}>{trick.text}</Body>
            </View>
          ))}
        </View>
      </View>
      <View style={{ borderTopWidth: 2, borderColor: c.soft, paddingTop: tight || inside ? 8 : 11 }}>
        <Body size={size === 15 ? 17 : 18} weight={800} line={1.25} accessibilityRole="header">{TRICKS.trust}</Body>
        {TRICKS.answers.map(({ sure, when, then }) => (
          <View key={when} accessible accessibilityLabel={`${when} ${then}`} style={{ flexDirection: 'row', gap: 8, paddingTop: tight || inside ? 3 : 6 }}>
            <View style={{ width: 22, height: size * 1.32, justifyContent: 'center' }}>{sure ? <Icon path={TICK} box={20} size={20} stroke={3} /> : <Icon path={QUESTION_MARK} box={24} size={20} stroke={3.5} />}</View>
            <Body size={size} style={{ flex: 1 }}><Body size={size} weight={800}>{when}</Body>{` ${then}`}</Body>
          </View>
        ))}
      </View>
    </View>
  );
}
