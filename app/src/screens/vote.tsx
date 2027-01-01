import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens } from '@/theme';
import { Group, useAsking } from '@/ui/asking';
import { Button, TextButton, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { RoadBar } from '@/ui/road';
import { Body, Display } from '@/ui/text';
import { Tip } from '@/ui/tip';
import { HintBox, useNotes, YourNotes } from '@/ui/your-notes';
import { lessons } from '@/words/first-game';
import { roadNow } from '@/words/road';
import { verdictAbout } from '@/words/words';

const SUSPECT = { bar: 'Sole Suspect', title: 'Who do you suspect?', about: 'Optional. Tomorrow everyone sees the totals, never who picked whom.', button: 'Save' };
const VERDICT = { bar: 'The Verdict', title: 'Who is the mole?', button: 'Cast my vote' };

/** Sole Suspect each night, and the Verdict on the last. The button never names anyone. */
export function Vote({ step, game }: { step: 'suspect' | 'verdict'; game: Seen }) {
  const { view, pick } = game;
  const next = useNext(step);
  const notes = useNotes();
  const { page, ask, answered, group } = useAsking();
  const faces = group('pick');
  const { bar, title, about, button } = step === 'suspect' ? SUSPECT : { ...VERDICT, about: verdictAbout(view) };
  // In a first game the new line says it instead.
  const { vote } = lessons(view);
  const done = () => {
    if (pick !== null) return next();
    // An open panel would cover the message.
    notes.close();
    ask('pick');
  };
  return (
    <Page
      scroller={page}
      buttons={
        <>
          <YourNotes game={game} holding={notes} />
          <Button label={button} onPress={done} />
          {step === 'suspect' && <TextButton label="Skip" onPress={() => next(true)} />}
        </>
      }>
      <TopBar title={bar} help="vote" />
      <Content><RoadBar road={roadNow(view)} rome={view.balance.rome} /></Content>
      <Content middle>
        <Display size={tokens.size.h1}>{title}</Display>
        {vote ? <Tip lesson={vote} /> : <Body>{about}</Body>}
        <HintBox view={view} />
        <View style={{ paddingTop: faces.message === null ? 10 : 0 }}>
          <Group {...faces} gap={tokens.space.block}>
            <Picker
              choices={others(view.players, view.seat)}
              chosen={pick === null ? [] : [pick]}
              columns={3}
              onChoose={([who]) => {
                answered();
                store.pick(who ?? null);
              }}
            />
          </Group>
        </View>
      </Content>
    </Page>
  );
}
