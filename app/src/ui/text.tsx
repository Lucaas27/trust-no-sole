import { Platform, Text, View, type TextProps, type TextStyle } from 'react-native';

import { tokens, useColours, useLayout } from '@/theme';

// Each weight is its own font file, so the phone never makes up a bold.
const WEIGHT = { 500: 'Figtree-Medium', 600: 'Figtree-SemiBold', 700: 'Figtree-Bold', 800: 'Figtree-ExtraBold' } as const;

type Props = TextProps & { size?: number; line?: number; colour?: string; center?: boolean };

/** Figtree. Grows fully with the phone's text size. */
export function Body({ size = tokens.size.body, weight = 500, line = tokens.lineHeight.body, colour, center, style, ...rest }: Props & { weight?: keyof typeof WEIGHT }) {
  const { body } = useLayout();
  const c = useColours();
  const look: TextStyle = { fontFamily: WEIGHT[weight], fontSize: size * body, lineHeight: size * body * line, color: colour ?? c.t, textAlign: center ? 'center' : 'auto' };
  return <Text allowFontScaling={false} {...rest} style={[look, style]} />;
}

export const Small = (p: Props) => {
  const c = useColours();
  return <Body size={tokens.size.small} colour={c.mut} {...p} />;
};
export const Heading3 = (p: Props) => <Body weight={800} size={tokens.size.h3} line={1.2} accessibilityRole="header" {...p} />;

// The font's own line is 1.448 times its size. In a shorter line, iOS keeps the letters at the bottom of
// that height, so they sit too high. Android and the design centre them.
const FONT_LINE = 1.448;
const lower = (line: number) => (Platform.OS === 'ios' ? Math.max(0, (FONT_LINE - line) / 2) : 0);

/** Dela Gothic One. `overflow` stops Android cutting off what hangs below a line, such as the tail of a y. Already large, so it grows by 1.12 times at most. */
export function Display({ size = tokens.size.h2, line = tokens.lineHeight.title, spacing = -0.01, colour, center, style, ...rest }: Props & { spacing?: number }) {
  const { display } = useLayout();
  const c = useColours();
  const s = size * display;
  const look: TextStyle = { fontFamily: 'DelaGothicOne-Regular', fontSize: s, lineHeight: s * line, letterSpacing: s * spacing, color: colour ?? c.t, textAlign: center ? 'center' : 'auto', includeFontPadding: false, overflow: 'visible', top: s * lower(line) };
  return <Text allowFontScaling={false} {...rest} style={[look, style]} />;
}

/** Beside something that wasn't true. `plain` is for a narrow table, as bold text. */
export function Lie({ plain }: { plain?: boolean }) {
  const c = useColours();
  if (plain) return <Body size={13} line={1.2} weight={800} style={{ marginTop: 2 }}>Lie</Body>;
  return <View style={{ backgroundColor: c.on, borderRadius: 8, paddingHorizontal: 6 }}><Body size={12} line={1.3} weight={800} colour={c.ont}>Lie</Body></View>;
}

/** What a choice adds, on a card or a button. Display text hardly grows, so at large text sizes this keeps up with the words around it. */
export function Km({ km, line, colour }: { km: number; line: number; colour?: string }) {
  const { body, display } = useLayout();
  return <Display size={Math.max(20, (17 * body) / display)} line={line} colour={colour}>{`+${km} km`}</Display>;
}
