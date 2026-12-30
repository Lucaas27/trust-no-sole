import { useState } from 'react';
import { View } from 'react-native';

import type { Seen } from '@/game/flow';
import { useNext } from '@/game/show';
import { game as store } from '@/game/store';
import { tokens } from '@/theme';
import { Button, Missing, TextButton, TopBar } from '@/ui/controls';
import { PeekCover } from '@/ui/cover';
import { ErrandBox, trackerLine } from '@/ui/errand';
import { Know } from '@/ui/know';
import { Content, Page } from '@/ui/page';
import { others, Picker } from '@/ui/players';
import { Body, Display } from '@/ui/text';
import { useHolding } from '@/use-holding';

type Words = { bar: string; title: string; about: string; button: string };
const SUSPECT: Words = { bar: 'Sole Suspect', title: 'Who do you suspect?', about: 'Optional. Tomorrow everyone sees the totals, never who picked whom.', button: 'Save' };
const VERDICT: Words = { bar: 'The Verdict', title: 'Who is the mole?', about: "Whoever gets the most votes is named. A tie names nobody. If you don't vote, the last player you suspected counts, if there is one.", button: 'Cast my vote' };

/** Sole Suspect each night, and the Verdict on the last. The button never names anyone. */
export function Vote({ step, game }: { step: 'suspect' | 'verdict'; game: Seen }) {
  const { view, pick, tracker } = game;
  const next = useNext(step);
  const cover = useHolding('peek');
  const [missing, setMissing] = useState(false);
  const { bar, title, about, button } = step === 'suspect' ? SUSPECT : VERDICT;
  return (
    <Page
      buttons={
        <>
          <PeekCover label="What you know" holding={cover} errand={trackerLine(game)} foot={tracker && <ErrandBox game={game} />}>
            <Know view={view} />
          </PeekCover>
          {missing && <Missing>Pick one player.</Missing>}
          <Button label={button} onPress={() => (pick === null ? setMissing(true) : next())} />
          {step === 'suspect' && <TextButton label="Skip" onPress={() => next(true)} />}
        </>
      }>
      <TopBar title={bar} help="vote" />
      <Content middle>
        <Display size={tokens.size.h1}>{title}</Display>
        <Body>{about}</Body>
        <View style={{ paddingTop: 10 }}>
          <Picker
            choices={others(view.players, view.seat)}
            chosen={pick === null ? [] : [pick]}
            columns={3}
            onChoose={([who]) => {
              setMissing(false);
              store.pick(who ?? null);
            }}
          />
        </View>
      </Content>
    </Page>
  );
}
