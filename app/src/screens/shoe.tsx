import { travellers, type ShoeId } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';

import { useShow } from '@/game/show';
import { game } from '@/game/store';
import { tokens, useColours, useLayout } from '@/theme';
import { Group, useAsking } from '@/ui/asking';
import { Button, Card, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Picker } from '@/ui/players';
import { Body, Small } from '@/ui/text';
import { KEEPS_OLD, SHOES } from '@/words/words';

const CHOICES = SHOES.map(({ shoe }, id) => ({ id, shoe, name: travellers[shoe].name }));
const LONGEST_NAME = 10;

/** From Welcome it goes on to the question about the tutorial. Once you've played, it only changes your name and shoe, for the next game. */
export function Shoe() {
  const c = useColours();
  const { body, insets, stacked } = useLayout();
  const show = useShow();
  // As the page opened, so it never turns into the other one while it's closing.
  const [{ player: before, game: playing, newcomer }] = useState(game.now);
  const [shoe, setShoe] = useState<ShoeId>(before?.shoe ?? 'rufus');
  const [name, setName] = useState(before?.name ?? '');
  // The page ends where the keyboard begins. A tall phone still shows the shoes, and a short one moves to the name and the button.
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const { page, ask, answered, group } = useAsking(field);
  const keepInSight = useCallback(() => {
    if (field.current?.isFocused()) page.current?.scrollToEnd();
  }, [page]);
  useEffect(() => {
    let late: ReturnType<typeof setTimeout>;
    // An iPhone scrolls to the field by itself as well, and stops a little short of the end.
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      keepInSight();
      late = setTimeout(keepInSight, 300);
    });
    return () => {
      clearTimeout(late);
      shown.remove();
    };
  }, [keepInSight]);
  const at = SHOES.findIndex((one) => one.shoe === shoe);
  const { name: title, about } = SHOES[at]!;
  const save = before && !newcomer;
  const onDone = () => {
    if (!name.trim()) return ask('name');
    game.setPlayer({ name: name.trim(), shoe });
    if (newcomer) return router.push('/tutorial');
    if (before) return router.dismissTo('/');
    game.start();
    show();
  };
  return (
    // The keyboard covers the home bar, so an iPhone doesn't need the space kept for that below the button.
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? Math.min(0, 12 - insets.bottom) : 0} style={{ flex: 1, backgroundColor: c.bg }}>
      <Page
        scroller={page}
        onRoom={keepInSight}
        scrollButtons
        shrinks
        buttons={<Button label={save ? 'Save' : 'Continue'} onPress={onDone} />}>
        <TopBar title="Your shoe" />
        <Content>
          {/* You always have one shoe, so a second tap on it changes nothing. */}
          <Picker choices={CHOICES} chosen={[at]} columns={4} onChoose={([id]) => id !== undefined && setShoe(SHOES[id]!.shoe)} />
          <Card style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: 14 }}>
            <View style={{ width: 96, height: 96, borderRadius: 20, padding: 8, backgroundColor: c.tile }}><Picture drawing={travellers[shoe].stand.neutral} width={80} height={80} /></View>
            <View style={{ flexShrink: 1 }}>
              <Body weight={700}>{title}</Body>
              <Small>{about}</Small>
            </View>
          </Card>
          <View style={{ gap: 6 }}>
            <Group {...group('name')} gap={6} title={<Body weight={700} accessible={false} importantForAccessibility="no">Your name</Body>}>
              <TextInput
                ref={field}
                value={name}
                onChangeText={(text) => {
                  answered();
                  setName(text);
                }}
                accessibilityLabel="Your name"
                maxLength={LONGEST_NAME}
                autoCorrect={false}
                autoComplete="off"
                autoCapitalize="words"
                returnKeyType="done"
                allowFontScaling={false}
                selectionColor={c.t}
                style={{ minHeight: tokens.height.button, borderRadius: tokens.radius.box, backgroundColor: c.card, color: c.t, paddingHorizontal: 16, paddingVertical: 8, fontFamily: 'Figtree-SemiBold', fontSize: 17 * body }}
              />
            </Group>
            {before && playing && <Small>{KEEPS_OLD}</Small>}
          </View>
        </Content>
      </Page>
    </KeyboardAvoidingView>
  );
}
