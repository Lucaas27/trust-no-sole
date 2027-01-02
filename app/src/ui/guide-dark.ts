export type Rect = { x: number; y: number; width: number; height: number };

/** The rectangles that cover a screen but for the holes. A tap in a hole reaches what is under it. */
export function around({ width, height }: { width: number; height: number }, holes: readonly Rect[]): Rect[] {
  const cut = holes
    .map(({ x, y, width: w, height: h }) => ({ left: Math.max(0, x), right: Math.min(width, x + w), top: Math.max(0, y), bottom: Math.min(height, y + h) }))
    .filter((one) => one.right > one.left && one.bottom > one.top);
  const edges = [...new Set([0, height, ...cut.flatMap(({ top, bottom }) => [top, bottom])])].sort((a, b) => a - b);
  return edges.slice(1).flatMap((bottom, i) => {
    const y = edges[i]!;
    const band: Rect[] = [];
    let x = 0;
    for (const hole of cut.filter((one) => one.top <= y && one.bottom >= bottom).sort((a, b) => a.left - b.left)) {
      if (hole.left > x) band.push({ x, y, width: hole.left - x, height: bottom - y });
      x = Math.max(x, hole.right);
    }
    if (x < width) band.push({ x, y, width: width - x, height: bottom - y });
    return band;
  });
}

export type Lit = Rect & { radius: number };

/** The dark as one SVG path with round holes in it. Fill it with the even-odd rule. The holes mustn't lie over one another. */
export function shade({ width, height }: { width: number; height: number }, holes: readonly Lit[]): string {
  const cut = holes.map(({ x, y, width: w, height: h, radius }) => {
    const r = Math.min(radius, w / 2, h / 2);
    const to = (atX: number, atY: number) => `A${r} ${r} 0 0 1 ${atX} ${atY}`;
    return `M${x + r} ${y}H${x + w - r}${to(x + w, y + r)}V${y + h - r}${to(x + w - r, y + h)}H${x + r}${to(x, y + h - r)}V${y + r}${to(x + r, y)}Z`;
  });
  return `M0 0H${width}V${height}H0Z${cut.join('')}`;
}
