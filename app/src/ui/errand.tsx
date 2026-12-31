import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useLayout } from '@/theme';
import { errandStatus, errandTask, trackerWords } from '@/words/words';

import { Body, Heading3 } from './text';

/** What a button says about errands, for its end. The same for everyone, until your own errand's page has been shown. */
export const trackerLine = ({ tracker, view }: Seen) => (tracker && view.you.errand ? trackerWords(tracker, view.you.errand.daysLeft) : null);
export type Line = ReturnType<typeof trackerLine>;
export const trackerSpoken = (line: Line) => (line ? ` ${line.join(', ')}.` : '');

/** Above this text size the errand goes under a button's own words. */
const BESIDE_UP_TO = 1.65;
export function useTrackerBeside() {
  return useLayout().body <= BESIDE_UP_TO;
}

export function TrackerEnd({ line: [title, text], colour, edge }: { line: NonNullable<Line>; colour: string; edge: string }) {
  const { stacked } = useLayout();
  const beside = useTrackerBeside();
  return (
    <View style={[{ borderColor: edge }, beside ? { minWidth: stacked ? undefined : 86, borderLeftWidth: 2, paddingLeft: 10 } : { alignSelf: 'stretch', borderTopWidth: 2, paddingTop: 5, marginTop: 5 }]}>
      <Body size={13} line={1.2} weight={600} colour={colour} center={!beside}>{title}</Body>
      <Body size={14} line={1.2} weight={800} colour={colour} center={!beside}>{text}</Body>
    </View>
  );
}

/** Your errand and how far along it is, on the page that gives it out. For the inside of a green cover, and nowhere else. */
export function ErrandBox({ view }: { view: Seen['view'] }) {
  const { errand } = view.you;
  if (!errand) return null;
  const [bold, rest] = errandStatus(errand, view.you, view.players);
  return (
    <View style={{ gap: 3 }}>
      <Heading3>Your errand</Heading3>
      <Body>{errandTask(errand.errand)}</Body>
      <Body><Body weight={800}>{bold}</Body>{rest && ` ${rest}`}</Body>
    </View>
  );
}

/** The same in two lines, at the bottom of Your notes. Only once that page has been shown. */
export function ErrandLines({ view }: { view: Seen['view'] }) {
  const { stacked } = useLayout();
  const { errand } = view.you;
  if (!errand) return null;
  const [bold, rest] = errandStatus(errand, view.you, view.players);
  const size = stacked ? 16 : 15;
  return (
    <View style={{ gap: 3 }}>
      <Body size={size} line={1.3}><Body size={size} line={1.3} weight={800}>Your errand:</Body>{` ${errandTask(errand.errand)}`}</Body>
      <Body size={size} line={1.3}><Body size={size} line={1.3} weight={800}>{bold}</Body>{rest && ` ${rest}`}</Body>
    </View>
  );
}
