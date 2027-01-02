import { pictures } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { use, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { tokens, useColours, useLayout, type Colours } from '@/theme';

import { FootContext, Part } from './guide-part';
import { Body, Display, Small } from './text';

/** Anything you can tap. It shrinks a little while the finger is down. */
export function Tap({ style, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" {...rest} style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.96 }] }]} />;
}

/** `short` is for a page that needs the room on a phone with little height. */
/** `under` is a smaller second line. */
/** `ink` is dark by night too, for on a lilac card. */
/** `pale`: something is still to be chosen. It can be tapped all the same, and says what. */
export function Button({ label, under, second, pale, short, ink, onPress }: { label: string; under?: string; second?: boolean; pale?: boolean; short?: boolean; ink?: boolean; onPress?: () => void }) {
  const c = useColours();
  const { small } = useLayout();
  const inFoot = use(FootContext);
  const button = (
    <Tap
      onPress={onPress}
      style={{ minHeight: small || short ? tokens.height.buttonSmallPhone : tokens.height.button, borderRadius: tokens.radius.button, backgroundColor: ink ? c.ink : second || pale ? c.soft : c.main, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 8 }}>
      <Body weight={700} size={tokens.size.button} line={tokens.lineHeight.button} colour={ink ? c.white : pale ? c.mut : second ? c.t : c.maint} center>{label}</Body>
      {under !== undefined && <Body size={14} line={1.2} colour={second ? c.t : c.maint} center>{under}</Body>}
    </Tap>
  );
  return inFoot ? <Part>{button}</Part> : button;
}

export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={{ minHeight: tokens.height.textButton, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 8 }}>
      <Body weight={700} size={tokens.size.button} line={tokens.lineHeight.button} center style={{ textDecorationLine: 'underline' }}>{label}</Body>
    </Tap>
  );
}


export const QUESTION_MARK = 'M7.5 8.2a4.5 4.5 0 1 1 6.7 3.9Q12 13.3 12 15.2M12 20v.01';
/** Opens How to play at a topic, or at the top. */
export function Question({ topic = '', round }: { topic?: string; round?: boolean }) {
  const c = useColours();
  return (
    <Part>
      <Tap
        onPress={() => router.push({ pathname: '/howto', params: { topic, from: 'game' } })}
        accessibilityLabel="How to play"
        style={[{ width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }, round && { borderRadius: 22, backgroundColor: c.card }]}>
        <Svg width={26} height={26} viewBox="0 0 24 24"><Path d={QUESTION_MARK} fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Tap>
    </Part>
  );
}

/** Goes Home from a page of a game that has no arrow. The game stays as it is, and Continue comes back to the page. `round` is for on a picture. */
export function HomeButton({ round, colour }: { round?: boolean; colour?: string }) {
  const c = useColours();
  return (
    <Part keep>
      <Tap
        onPress={() => router.dismissTo('/')}
        accessibilityLabel="Home"
        style={[{ width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }, round && { borderRadius: 22, backgroundColor: colour ?? c.card }]}>
        <Svg width={round ? 24 : 22} height={round ? 24 : 22} viewBox="0 0 24 24"><Path d={HOUSE} fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Tap>
    </Part>
  );
}
const HOUSE = 'M3 11.5L12 4L21 11.5M6 10V20H18V10';

/** `home` is for a page with nothing to go back to: a house in place of the arrow. `help` is the topic its question mark opens. */
/** `onBack` is for a page inside a screen. */
export function TopBar({ title, home, help, onBack, bare }: { title?: string; home?: boolean; help?: string; onBack?: () => void; bare?: boolean }) {
  const c = useColours();
  const { insets } = useLayout();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + 2, paddingHorizontal: 10, paddingBottom: 8 }}>
      {bare ? <View style={{ width: tokens.height.tap, height: tokens.height.tap }} /> : home ? <HomeButton /> : (
        <Part keep><Tap onPress={onBack ?? (() => router.back())} accessibilityLabel="Back" style={{ width: tokens.height.tap, height: tokens.height.tap, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M14 4L6 12L14 20" fill="none" stroke={c.t} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </Tap></Part>
      )}
      <Part style={{ flex: 1 }}>{title !== undefined && <Display size={tokens.size.bar} line={1.1} center accessibilityRole="header">{title}</Display>}</Part>
      {help === undefined ? <View style={{ width: tokens.height.tap }} /> : <Question topic={help} />}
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

/** An option of a group nobody has answered yet: white, with an edge as thick as this. */
export const OPEN_EDGE = 2.5;
export const openLook = (c: Colours) => ({ backgroundColor: c.card, borderWidth: OPEN_EDGE, borderColor: c.t });

/** Two choices. The chosen one has a tick as well as a colour. With nothing chosen yet, both are white with an edge. */
export function Pair({ options, chosen, short, onChoose }: { options: readonly [string, string]; chosen: number | null; short?: boolean; onChoose: (i: number) => void }) {
  const c = useColours();
  const { stacked, body } = useLayout();
  const edge = chosen === null ? OPEN_EDGE : 0;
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
            style={[{ flex: stacked ? undefined : 1, minHeight: short ? tokens.height.dock : tokens.height.pair, borderRadius: tokens.radius.pair, backgroundColor: on ? c.on : c.soft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 * body, paddingHorizontal: 10 - edge, paddingVertical: 4 - edge }, edge > 0 && openLook(c)]}>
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

export const CoverSole = () => <Picture drawing={pictures.coverSole} width={19} height={38} />;
