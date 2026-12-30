import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { tokens, useColours, useLayout } from '@/theme';

import { Body, Display, Small } from './text';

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

export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={{ minHeight: tokens.height.textButton, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 8 }}>
      <Body weight={700} size={tokens.size.button} line={tokens.lineHeight.button} center style={{ textDecorationLine: 'underline' }}>{label}</Body>
    </Tap>
  );
}

/** What's missing, just above the button. Nothing is ever greyed out, because that could give a secret away. */
export const Missing = ({ children }: { children: string }) => <Body accessibilityLiveRegion="assertive" accessibilityRole="alert">{children}</Body>;

/** Opens How to play at a topic, or at the top. */
export function Question({ topic = '', round }: { topic?: string; round?: boolean }) {
  const c = useColours();
  return (
    <Tap
      onPress={() => router.push({ pathname: '/howto', params: { topic, from: 'game' } })}
      accessibilityLabel="How to play"
      style={[{ width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }, round && { borderRadius: 22, backgroundColor: c.card }]}>
      <Svg width={26} height={26} viewBox="0 0 24 24"><Path d="M7.5 8.2a4.5 4.5 0 1 1 6.7 3.9Q12 13.3 12 15.2M12 20v.01" fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Tap>
  );
}

/** `back` is off where there's nothing to go back to. `help` is the topic its question mark opens. */
export function TopBar({ title, back = true, help }: { title: string; back?: boolean; help?: string }) {
  const c = useColours();
  const { insets } = useLayout();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + 2, paddingHorizontal: 10, paddingBottom: 8 }}>
      {back ? (
        <Tap onPress={() => router.back()} accessibilityLabel="Back" style={{ width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M14 4L6 12L14 20" fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </Tap>
      ) : <View style={{ width: tokens.height.tap, height: tokens.height.tap }} />}
      <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header" style={{ flex: 1 }}>{title}</Display>
      {help === undefined ? <View style={{ width: tokens.height.tap }} /> : <Question topic={help} />}
    </View>
  );
}

/** Table Talk joins these two in Milestone 3. */
export function Dock() {
  const c = useColours();
  const { stacked } = useLayout();
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: tokens.space.pair }}>
      {([['Notes', '/notes'], ['Your role', '/panel']] as const).map(([label, path]) => (
        <Tap
          key={label}
          onPress={() => router.push(path)}
          style={{ flexGrow: stacked ? 0 : 1, flexBasis: stacked ? 'auto' : 0, minHeight: tokens.height.dock, borderRadius: tokens.radius.dock, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 4 }}>
          <Body weight={700} size={tokens.size.small}>{label}</Body>
        </Tap>
      ))}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColours();
  return <View style={[{ backgroundColor: c.card, borderRadius: tokens.radius.card, paddingVertical: 14, paddingHorizontal: 16, gap: 5 }, style]}>{children}</View>;
}

/** A tick, 1 for the size it has beside ordinary text. */
export function Tick({ size }: { size: number }) {
  const c = useColours();
  return <View style={{ width: 8 * size + 3, height: 13.6 * size + 3, borderColor: c.ont, borderRightWidth: 3, borderBottomWidth: 3, transform: [{ rotate: '42deg' }, { translateX: -2 }, { translateY: -1 }] }} />;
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
            style={{ flex: stacked ? undefined : 1, minHeight: tokens.height.pair, borderRadius: tokens.radius.pair, backgroundColor: on ? c.on : c.soft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 * body, paddingHorizontal: 10, paddingVertical: 4 }}>
            {on && <Tick size={body} />}
            <Body weight={700} colour={on ? c.ont : c.t} style={{ flexShrink: 1 }}>{label}</Body>
          </Tap>
        );
      })}
    </View>
  );
}

/** A row that leads somewhere. */
export function LinkRow({ title, about, onPress }: { title: string; about: string; onPress: () => void }) {
  const c = useColours();
  return (
    <Tap onPress={onPress} accessibilityLabel={`${title}. ${about}`} style={{ minHeight: tokens.height.row, borderRadius: tokens.radius.card, backgroundColor: c.card, justifyContent: 'center', gap: 1, paddingVertical: 12, paddingHorizontal: 16 }}>
      <Body weight={700} size={17}>{title}</Body>
      <Small>{about}</Small>
    </Tap>
  );
}

export function Switch({ label, about, on, onChange }: { label: string; about?: string; on: boolean; onChange: (on: boolean) => void }) {
  const c = useColours();
  return (
    <View style={{ minHeight: tokens.height.tap, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
      <View style={{ flex: 1 }}>
        <Body weight={700}>{label}</Body>
        {about && <Small>{about}</Small>}
      </View>
      <Tap onPress={() => onChange(!on)} accessibilityRole="switch" accessibilityLabel={label} accessibilityHint={about} accessibilityState={{ checked: on }} style={{ width: 54, height: tokens.height.tap, justifyContent: 'center' }}>
        <View style={{ height: 32, borderRadius: 16, backgroundColor: on ? c.on : c.mut, padding: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: on ? c.ont : c.white }} />
        </View>
      </Tap>
    </View>
  );
}

export const CoverSole = () => <Picture drawing={pictures.coverSole} width={19} height={38} />;
