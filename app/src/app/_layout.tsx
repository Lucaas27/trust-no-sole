import { Stack } from 'expo-router';

/** Home is always underneath, also when the app opens in the middle of a game. */
export const unstable_settings = { anchor: 'index' };

/** The steps that open with a clip. */
const CLIPS = ['role', 'headline', 'last', 'unmask'];

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* A clip begins with its own movement, so its screen doesn't slide in as well. */}
      <Stack.Screen name="game/[step]" options={({ route }) => ({ animation: CLIPS.includes((route.params as { step?: string } | undefined)?.step ?? '') ? 'fade' : 'default' })} />
    </Stack>
  );
}
