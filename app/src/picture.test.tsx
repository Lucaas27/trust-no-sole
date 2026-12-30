/// <reference types="jest" />
import { travellers, type Drawing } from '@trust-no-sole/art';
import { Picture } from '@trust-no-sole/art/svg';
import { cleanup, render, screen } from '@testing-library/react-native';

type Host = { type: string; props: Record<string, unknown>; children: (Host | string)[] };
const paths = (from = screen.root as unknown as Host): Host[] => [
  ...(from.type === 'RNSVGPath' ? [from] : []),
  ...from.children.flatMap((one) => (typeof one === 'string' ? [] : paths(one))),
];
const given = ({ props }: Host) => Object.keys(props).filter((name) => props[name] !== undefined && props[name] !== null);

const stands = Object.values(travellers).map(({ stand }) => stand.neutral);
const faces = Object.values(travellers).flatMap(({ portrait }) => Object.values(portrait));

// An iPhone keeps a shape's last matrix, dashes and line width when the new drawing has none, so such a shape has to be a new one.
test.each([['shoes', stands], ['faces', faces]] as [string, Drawing[]][])('a picture that changes keeps nothing of the last one: %s', async (_, drawings) => {
  const kept: string[] = [];
  for (const [a, from] of drawings.entries()) {
    for (const [b, to] of drawings.entries()) {
      if (a === b) continue;
      await render(<Picture drawing={from} width={80} height={80} />);
      const before = new Map(paths().map((path) => [path, given(path)]));
      await screen.rerender(<Picture drawing={to} width={80} height={80} />);
      const after = paths();
      expect(after.map(({ props }) => props.d)).toEqual(to.shapes.map(({ d }) => d));
      for (const path of after) {
        const now = given(path);
        for (const name of before.get(path) ?? []) if (!now.includes(name)) kept.push(`${a} to ${b}: ${name}`);
      }
      await cleanup();
    }
  }
  expect([...new Set(kept)]).toEqual([]);
});
