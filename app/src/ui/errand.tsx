import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useColours, useLayout } from '@/theme';
import { errandStatus, errandTask, FINISH_ERRAND, trackerWords } from '@/words/words';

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

/** `hug` makes it only as wide as its words, for a button with little room. */
export function TrackerEnd({ line: [title, text], colour, edge, hug }: { line: NonNullable<Line>; colour: string; edge: string; hug?: boolean }) {
  const { stacked } = useLayout();
  const beside = useTrackerBeside();
  return (
    <View style={[{ borderColor: edge }, beside ? { minWidth: stacked || hug ? undefined : 86, borderLeftWidth: 2, paddingLeft: 10 } : { alignSelf: 'stretch', borderTopWidth: 2, paddingTop: 5, marginTop: 5 }]}>
      <Body size={13} line={1.2} weight={600} colour={colour} center={!beside}>{title}</Body>
      <Body size={14} line={1.2} weight={800} colour={colour} center={!beside}>{text}</Body>
    </View>
  );
}

/** Your errand and how far along it is. For the inside of a green cover, and nowhere else. `explain` adds what finishing it is for. */
export function ErrandBox({ game: { tracker, view }, divided, explain }: { game: Seen; divided?: boolean; explain?: boolean }) {
  const c = useColours();
  const { errand } = view.you;
  // Until the page that gives it out, only that page says what it is.
  if (!errand || !(tracker || explain)) return null;
  const [bold, rest] = errandStatus(errand, view.you, view.players);
  return (
    <View style={[{ gap: 3 }, divided && { borderTopWidth: 2, borderColor: c.soft, paddingTop: 10, marginTop: 3 }]}>
      <Heading3>Your errand</Heading3>
      <Body>{errandTask(errand.errand)}{explain && errand.status === 'open' && ` ${FINISH_ERRAND}`}</Body>
      <Body><Body weight={800}>{bold}</Body>{rest && ` ${rest}`}</Body>
    </View>
  );
}
