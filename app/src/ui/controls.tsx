import { pictures, travellers, type Mood } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { useState, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Player } from '@/samples';
import { pickNext } from '@/pick';
import { tokens, useColours, useLayout } from '@/theme';

import { Body, Display } from './text';

/** Anything you can tap. It shrinks a little while the finger is down. */
export function Tap({ style, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" {...rest} style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.96 }] }]} />;
}

export function Button({ label, second, onPress }: { label: string; second?: boolean; onPress?: () => void }) {
  const c = useColours();
  const { small } = useLayout();
  return (
    <Tap
      onPress={onPress}
      style={{ minHeight: small ? tokens.height.buttonSmallPhone : tokens.height.button, borderRadius: tokens.radius.button, backgroundColor: second ? c.soft : c.main, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 8 }}>
      <Body weight={700} size={tokens.size.button} line={tokens.lineHeight.button} colour={second ? c.t : c.maint} center>{label}</Body>
    </Tap>
  );
}

export function TopBar({ title, onBack }: { title: string; onBack: () => void }) {
  const c = useColours();
  const { insets } = useLayout();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + 2, paddingHorizontal: 10, paddingBottom: 8 }}>
      <Tap onPress={onBack} accessibilityLabel="Back" style={{ width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M14 4L6 12L14 20" fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Tap>
      <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ flex: 1 }}>{title}</Display>
      <View style={{ width: tokens.height.tap }} />
    </View>
  );
}

export function Dock({ messages, onRole }: { messages: number; onRole: () => void }) {
  const c = useColours();
  const { stacked } = useLayout();
  const items = [['Table Talk', 1.3], ['Notes', 1], ['Your role', 1.15]] as const;
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: tokens.space.pair }}>
      {items.map(([label, share]) => (
        <Tap
          key={label}
          onPress={label === 'Your role' ? onRole : undefined}
          accessibilityLabel={label === 'Table Talk' && messages ? `Table Talk, ${messages} new` : label}
          style={{ flexGrow: stacked ? 0 : share, flexBasis: stacked ? 'auto' : 0, minHeight: tokens.height.dock, borderRadius: tokens.radius.dock, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6, paddingVertical: 4 }}>
          <Body weight={700} size={tokens.size.small} numberOfLines={stacked ? undefined : 1}>{label}</Body>
          {label === 'Table Talk' && messages > 0 && (
            <View style={{ backgroundColor: c.on, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1 }}>
              <Body weight={700} size={13} colour={c.ont}>{messages}</Body>
            </View>
          )}
        </Tap>
      ))}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColours();
  return <View style={[{ backgroundColor: c.card, borderRadius: tokens.radius.card, paddingVertical: 14, paddingHorizontal: 16, gap: 5 }, style]}>{children}</View>;
}

/** Two choices. The chosen one has a tick as well as a colour. */
export function Pair({ options, chosen, onChoose }: { options: readonly [string, string]; chosen: number; onChoose: (i: number) => void }) {
  const c = useColours();
  const { stacked, body } = useLayout();
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: tokens.space.pair }} accessibilityRole="radiogroup">
      {options.map((label, i) => {
        const on = i === chosen;
        return (
          <Tap
            key={label}
            onPress={() => onChoose(i)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={{ flex: stacked ? undefined : 1, minHeight: tokens.height.pair, borderRadius: tokens.radius.pair, backgroundColor: on ? c.on : c.soft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
            {on && <View style={{ width: 8 * body + 3, height: 13.6 * body + 3, borderColor: c.ont, borderRightWidth: 3, borderBottomWidth: 3, transform: [{ rotate: '42deg' }, { translateX: -2 }, { translateY: -1 }] }} />}
            <Body weight={700} colour={on ? c.ont : c.t} style={{ flexShrink: 1 }}>{label}</Body>
          </Tap>
        );
      })}
    </View>
  );
}

/** A traveller's face in its frame. Bots have an antenna. */
export function Portrait({ player, size = tokens.portrait[1], mood = 'neutral' }: { player: Player; size?: number; mood?: Mood }) {
  const c = useColours();
  const moods = travellers[player.shoe].portrait;
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size * tokens.radius.portraitShare, backgroundColor: c.tile, overflow: 'hidden' }}>
        <Picture drawing={moods[mood] ?? moods.neutral} width={size} height={size} />
      </View>
      {player.bot && (
        <>
          <View style={{ position: 'absolute', left: size * 0.78 - 1.5, top: -6, width: 3, height: 7, backgroundColor: c.t }} />
          <View style={{ position: 'absolute', left: size * 0.78 - 3.5, top: -11, width: 7, height: 7, borderRadius: 3.5, backgroundColor: c.t }} />
        </>
      )}
    </View>
  );
}

export function Picker({ players, chosen, onChoose }: { players: readonly Player[]; chosen: readonly string[]; onChoose: (names: string[]) => void }) {
  const c = useColours();
  const { stacked, body } = useLayout();
  const [width, setWidth] = useState(0);
  const columns = stacked ? 2 : players.length > 5 ? 4 : players.length;
  const cell = (width - 13 * (columns - 1)) / columns;
  const size = Math.min(cell, stacked ? 96 : 76);
  return (
    <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 13, rowGap: 14 }}>
      {width > 0 && players.map((p) => {
        const at = chosen.indexOf(p.name);
        const on = at >= 0;
        return (
          <Tap
            key={p.name}
            onPress={() => onChoose(pickNext(chosen, p.name))}
            accessibilityLabel={`${p.name}${p.bot ? ', bot' : ''}${on ? `, pick ${at + 1}` : ''}`}
            accessibilityState={{ selected: on }}
            style={{ width: cell, alignItems: 'center', paddingTop: 4, gap: 5 }}>
            <View>
              <Portrait player={p} size={size} />
              {on && <View style={{ position: 'absolute', top: -6.5, left: -6.5, right: -6.5, bottom: -6.5, borderWidth: 3.5, borderColor: c.on, borderRadius: size * tokens.radius.portraitShare + 6.5 }} />}
              {on && (
                <View style={{ position: 'absolute', right: -9, top: -8, minWidth: 29, height: 29, borderRadius: 14.5, borderWidth: 2, borderColor: c.bg, backgroundColor: c.on, alignItems: 'center', justifyContent: 'center' }}>
                  <Body weight={800} size={15 / body} line={1.2} colour={c.ont}>{at + 1}</Body>
                </View>
              )}
            </View>
            <Body weight={on ? 800 : 600} size={tokens.size.pickerName} center>{p.name}</Body>
          </Tap>
        );
      })}
    </View>
  );
}

export const CoverSole = () => <Picture drawing={pictures.coverSole} width={19} height={38} />;
