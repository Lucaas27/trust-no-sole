import { pictures, travellers, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { Player, Seen } from '@/game/flow';
import { practiceStore, usePractice } from '@/game/practice-store';
import { useShow } from '@/game/show';
import { tokens, useLayout } from '@/theme';
import { LinkRow } from '@/ui/controls';
import { startOver } from '@/ui/start-over';
import { PRACTICE } from '@/words/practice';
import { askNew, goOn, HOW_LONG, nameAndShoe, NEW_GAME, QUICK_GAME } from '@/words/words';

// Only a picture: the same six for everyone, all in the plain mood, and nothing moves.
// Across and up are in shoe widths. The back three come first, so the front three overlap them. `row` is the place in a single row.
const SIX: { shoe: ShoeId; across: number; up: number; row: number }[] = [
  { shoe: 'bramble', across: -0.58, up: 0.45, row: -1.5 },
  { shoe: 'pip', across: 0.02, up: 0.45, row: 0.5 },
  { shoe: 'magda', across: 0.58, up: 0.45, row: 2.5 },
  { shoe: 'otto', across: 0.03, up: -0.04, row: -0.5 },
  { shoe: 'rufus', across: -0.6, up: -0.04, row: -2.5 },
  { shoe: 'juno', across: 0.6, up: -0.04, row: 1.5 },
];

/** The shoes fill the room the rows leave, so they never squeeze a row or make the page scroll. */
function Crew() {
  const { width } = useLayout();
  const [room, setRoom] = useState(0);
  const scene = Math.min(Math.max(width * 1.05, room * 0.9), width * 1.3);
  const two = room > 230;
  const size = two ? Math.min(width * 0.48, room * 0.56) : Math.min(width * 0.2, room * 0.88);
  return (
    <View onLayout={(e) => setRoom(e.nativeEvent.layout.height)} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flex: 1, minHeight: 26 }}>
      {room > 75 && (
        <>
          <View style={{ position: 'absolute', left: 0, bottom: 0 }}><Picture drawing={pictures.calaisDay} width={width} height={scene} fit="slice-bottom" /></View>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
            {SIX.map(({ shoe, across, up, row }) => (
              <View key={shoe} style={{ position: 'absolute', left: width / 2 + (two ? across * size : row * width * 0.158) - size / 2, bottom: two ? up * size : 3 }}>
                <Picture drawing={travellers[shoe].stand.neutral} width={size} height={size} />
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

export function Home({ player, game }: { player: Player; game: Seen | null }) {
  const { insets, side } = useLayout();
  const show = useShow();
  // Nothing is lost until Start on the next page.
  const choose = () => router.push('/new-game');
  const practising = usePractice();
  const practise = () => {
    if (!practising || practising.at === 'reveal') practiceStore.start();
    router.push('/practice');
  };
  return (
    <ScrollView style={{ backgroundColor: tokens.colour.sceneDay.sky }} contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
      <View style={{ zIndex: 1, alignItems: 'center', paddingTop: insets.top + 2, paddingBottom: 8 }} accessible accessibilityRole="header" accessibilityLabel="Trust No Sole">
        <Picture drawing={pictures.logoDay} width={142} height={69} />
      </View>
      <View style={{ zIndex: 1, paddingHorizontal: side, gap: tokens.space.list }}>
        {game ? (
          <>
            <LinkRow title="Continue" about={goOn(game.view.day, game.view.balance, game.view.firstGame)} onPress={show} />
            <LinkRow title={NEW_GAME} about={HOW_LONG} onPress={() => startOver(game, askNew, choose)} />
          </>
        ) : <LinkRow title={QUICK_GAME} about={HOW_LONG} onPress={choose} />}
        <LinkRow title={PRACTICE.title} about={practising && practising.at !== 'reveal' ? PRACTICE.resume : PRACTICE.about} onPress={practise} />
        <LinkRow title="How to play" about="All the rules on one page" onPress={() => router.push('/howto')} />
        {/* It moves to Settings in Milestone 4. */}
        <LinkRow title="Name and shoe" about={nameAndShoe(player)} onPress={() => router.push('/shoe')} />
      </View>
      <Crew />
    </ScrollView>
  );
}
