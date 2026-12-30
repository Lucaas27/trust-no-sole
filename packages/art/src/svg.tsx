// Draws shapes with react-native-svg. Moving parts are separate views, so the phone moves pictures it has already drawn.
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { Frame, Layer } from './layers.ts';
import type { Drawing, Fit } from './shapes.ts';

const FIT = { meet: 'xMidYMid meet', slice: 'xMidYMid slice', 'slice-top': 'xMidYMin slice', 'slice-bottom': 'xMidYMax slice' } as const;

type PictureProps = { drawing: Drawing; width: number; height: number; fit?: Fit };

/** A still picture. Screen readers skip it: the words beside it say the same. */
export const Picture = memo(function Picture({ drawing, width, height, fit = 'meet' }: PictureProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox={drawing.box.join(' ')}
      preserveAspectRatio={FIT[fit]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none">
      {drawing.shapes.map((s, i) => (
        <Path
          // An iPhone keeps a shape's last matrix, dashes and line width when the next drawing has none. So only a shape with the same properties is used again.
          key={`${i} ${Object.keys(s).join(' ')}`}
          d={s.d}
          fill={s.fill ?? 'none'}
          fillRule={s.evenOdd ? 'evenodd' : 'nonzero'}
          stroke={s.stroke}
          strokeWidth={s.width}
          strokeLinecap={s.cap}
          strokeLinejoin={s.join}
          strokeDasharray={s.dash ? [...s.dash] : undefined}
          opacity={s.opacity}
          transform={s.matrix ? [...s.matrix] : undefined}
        />
      ))}
    </Svg>
  );
});

const LayerView = memo(function LayerView({ layer, frame }: { layer: Layer; frame: SharedValue<Frame> }) {
  const { key, x, y, w, h, pivot, colour, round, clip, drawing, fit, children } = layer;
  const moving = useAnimatedStyle(() => {
    const at = key ? frame.value[key] : undefined;
    if (!at) return {};
    return {
      opacity: at[5],
      transform: [{ translateX: at[0] }, { translateY: at[1] }, { rotate: `${at[2]}deg` }, { scaleX: at[3] }, { scaleY: at[4] }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.layer,
        { left: x, top: y, width: w, height: h, transformOrigin: pivot ? [pivot[0], pivot[1], 0] : 'center', backgroundColor: colour, borderRadius: round ? Math.min(w, h) / 2 : 0, overflow: clip ? 'hidden' : 'visible' },
        moving,
      ]}>
      {drawing && <Picture drawing={drawing} width={w} height={h} fit={fit} />}
      {children?.map((child) => <LayerView key={child.id} layer={child} frame={frame} />)}
    </Animated.View>
  );
});

/** `spills` lets a picture that grows show outside its own space. */
export function SvgScene({ layers, frame, width, height, spills }: { layers: readonly Layer[]; frame: SharedValue<Frame>; width: number; height: number; spills?: boolean }) {
  return (
    <View style={{ width, height, overflow: spills ? 'visible' : 'hidden' }} pointerEvents="none">
      {layers.map((layer) => <LayerView key={layer.id} layer={layer} frame={frame} />)}
    </View>
  );
}

const styles = StyleSheet.create({ layer: { position: 'absolute' } });
