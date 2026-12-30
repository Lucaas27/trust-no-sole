import { Stack, useIsFocused } from 'expo-router';
import { StatusBar as AndroidBar } from 'expo-status-bar';

/** The clock and battery at the top. iPhone takes it from the screen in front, Android from the last bar drawn. */
export function StatusBar({ night = false, hidden = false }: { night?: boolean; hidden?: boolean }) {
  const inFront = useIsFocused();
  const style = night ? 'light' : 'dark';
  return (
    <>
      <Stack.Screen options={{ statusBarStyle: style, statusBarHidden: hidden, statusBarAnimation: 'fade' }} />
      {inFront && <AndroidBar style={style} hidden={hidden} />}
    </>
  );
}
