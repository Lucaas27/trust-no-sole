import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useShow } from '@/game/show';
import { game } from '@/game/store';
import { tokens, useColours } from '@/theme';
import { Button, Tap, TopBar } from '@/ui/controls';
import { Content, Page } from '@/ui/page';
import { Body, Display, Small } from '@/ui/text';
import { QUICK_GAME, ROLES, WHICH_ROLE } from '@/words/words';

const EDGE = 2.5;

/** Before a quick game. It shows your last choice, never which role Surprise me gave you. */
export function WhichRole() {
  const c = useColours();
  const show = useShow();
  const [{ player, role: last }] = useState(game.now);
  const [role, setRole] = useState(last ?? 'surprise');
  if (!player) return <Redirect href="/" />;
  const start = () => {
    game.start(role);
    show();
  };
  return (
    <Page bar={<TopBar title={QUICK_GAME} />} buttons={<Button label={WHICH_ROLE.start} onPress={start} />}>
      <Content middle>
        <Display size={tokens.size.h1} accessibilityRole="header">{WHICH_ROLE.title}</Display>
        <View accessibilityRole="radiogroup" style={{ gap: tokens.space.list }}>
          {ROLES.map((one) => {
            const on = one.role === role;
            return (
              <Tap key={one.role} onPress={() => setRole(one.role)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ minHeight: tokens.height.row, borderRadius: tokens.radius.card, backgroundColor: c.card, borderWidth: EDGE, borderColor: on ? c.t : c.card, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 - EDGE, paddingHorizontal: 16 - EDGE }}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Body weight={700} size={17}>{one.name}</Body>
                  <Small>{one.about}</Small>
                </View>
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: EDGE, borderColor: on ? c.t : c.line, alignItems: 'center', justifyContent: 'center' }}>
                  {on && <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c.t }} />}
                </View>
              </Tap>
            );
          })}
        </View>
      </Content>
    </Page>
  );
}
