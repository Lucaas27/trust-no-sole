// Draws the same shapes with Skia, on one canvas. Only the drawing test uses this until Skia or SVG is chosen.
import { Canvas, createPicture, FillType, Group, Paint, PaintStyle, Picture as Recorded, Rect, rect, RoundedRect, rrect, Skia, StrokeCap, StrokeJoin, type SkPicture } from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { Frame, Layer } from './layers.ts';
import { place, type Drawing, type Fit } from './shapes.ts';

const recorded = new WeakMap<Drawing, SkPicture>();

/** Each drawing is recorded once, in its own units. */
function record(drawing: Drawing) {
  const known = recorded.get(drawing);
  if (known) return known;
  const picture = createPicture((canvas) => {
    for (const s of drawing.shapes) {
      const read = Skia.Path.MakeFromSVGString(s.d);
      if (!read) throw new Error(`Skia can't read this path: ${s.d}`);
      const path = s.evenOdd ? Skia.PathBuilder.MakeFromPath(read).setFillType(FillType.EvenOdd).build() : read;
      canvas.save();
      if (s.matrix) {
        const [a, b, c, d, e, f] = s.matrix;
        canvas.concat(Skia.Matrix([a, c, e, b, d, f, 0, 0, 1]));
      }
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      if (s.fill) {
        paint.setColor(Skia.Color(s.fill));
        paint.setAlphaf(s.opacity ?? 1);
        canvas.drawPath(path, paint);
      }
      if (s.stroke) {
        paint.setStyle(PaintStyle.Stroke);
        paint.setColor(Skia.Color(s.stroke));
        paint.setAlphaf(s.opacity ?? 1);
        paint.setStrokeWidth(s.width ?? 1);
        if (s.cap) paint.setStrokeCap(StrokeCap.Round);
        if (s.join) paint.setStrokeJoin(StrokeJoin.Round);
        if (s.dash) paint.setPathEffect(Skia.PathEffect.MakeDash([...s.dash], 0));
        canvas.drawPath(path, paint);
      }
      canvas.restore();
    }
  });
  recorded.set(drawing, picture);
  return picture;
}

function Drawn({ drawing, w, h, fit }: { drawing: Drawing; w: number; h: number; fit?: Fit }) {
  const { scale, x, y } = place(drawing.box, w, h, fit);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale }]}>
      <Recorded picture={record(drawing)} />
    </Group>
  );
}

const LayerGroup = memo(function LayerGroup({ layer, frame }: { layer: Layer; frame: SharedValue<Frame> }) {
  const { key, x, y, w, h, pivot, colour, round, clip, fades, drawing, fit, children } = layer;
  const transform = useDerivedValue(() => {
    const at = key ? frame.value[key] : undefined;
    if (!at) return [{ translateX: 0 }];
    // A recorded picture ignores its group's opacity, so hiding it means shrinking it to nothing.
    if (at[5] === 0) return [{ scale: 0 }];
    return [{ translateX: at[0] }, { translateY: at[1] }, { rotate: (at[2] * Math.PI) / 180 }, { scaleX: at[3] }, { scaleY: at[4] }];
  });
  const opacity = useDerivedValue(() => (key ? (frame.value[key]?.[5] ?? 1) : 1));
  const edge = round ? Math.min(w, h) / 2 : 0;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group transform={transform} clip={clip ? rrect(rect(0, 0, w, h), edge, edge) : undefined} origin={{ x: pivot?.[0] ?? w / 2, y: pivot?.[1] ?? h / 2 }} layer={fades ? <Paint opacity={opacity} /> : undefined}>
        {colour && (round ? <RoundedRect x={0} y={0} width={w} height={h} r={edge} color={colour} /> : <Rect x={0} y={0} width={w} height={h} color={colour} />)}
        {drawing && <Drawn drawing={drawing} w={w} h={h} fit={fit} />}
        {children?.map((child) => <LayerGroup key={child.id} layer={child} frame={frame} />)}
      </Group>
    </Group>
  );
});

export function SkiaScene({ layers, frame, width, height }: { layers: readonly Layer[]; frame: SharedValue<Frame>; width: number; height: number }) {
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      {layers.map((layer) => <LayerGroup key={layer.id} layer={layer} frame={frame} />)}
    </Canvas>
  );
}
