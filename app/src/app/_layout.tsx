import { Stack } from 'expo-router';

/** Home is always underneath, also when the app opens in the middle of a game. */
export const unstable_settings = { anchor: 'index' };

export default function Layout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
