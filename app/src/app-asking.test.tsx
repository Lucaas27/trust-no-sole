/// <reference types="jest" />
// What a page does when its main button is pressed too early: the frame, the message, and what a screen reader gets.
import { KEY, type Tree, button, checked, doubleTap, gameAt, launch, lib, mockDisk, noSecrets, path, press, put, saved, style, words, paced } from './app-for-tests';

import { tokens } from './theme';
import { chooseTurn } from './game/flow';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const native = () => require('react-native') as typeof import('react-native');
/** What the app tells an iPhone's screen reader, from here on. */
const listen = () => {
  const said: string[] = [];
  jest.spyOn(native().AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => void said.push(text));
  return said;
};
/** The page in the order it's read, without what the test library adds for a message. */
const page = () => words().filter((one) => one !== 'Alert');
const someone = (seat: number) => new RegExp(`^${saved()!.trip.players[seat]!.name}, bot`);
/** Every part of the page that passes. */
function parts(passes: (props: Record<string, unknown>) => boolean, tree = lib.screen.toJSON() as Tree | Tree[] | string | null): Tree[] {
  if (tree === null || typeof tree === 'string') return [];
  if (Array.isArray(tree)) return tree.flatMap((one) => parts(passes, one));
  return (passes((tree.props ?? {}) as Record<string, unknown>) ? [tree] : []).concat((tree.children ?? []).flatMap((one) => parts(passes, one as Tree)));
}
const frames = () => parts((props) => (style({ props }) as { borderWidth?: number } | undefined)?.borderWidth === 3.5 && (style({ props }) as { borderRadius?: number }).borderRadius === 32);

const ASKING = [
  ['suspect', 'Save', 'Pick one player.'],
  ['verdict', 'Cast my vote', 'Pick one player.'],
  ['energy', 'Done', "Choose what you'll do."],
  ['shoe', 'Continue', 'Enter your name.'],
] as const;
async function open(where: (typeof ASKING)[number][0], fontScale = 1, calm?: 'isScreenReaderEnabled', mole = false) {
  if (where === 'shoe') {
    mockDisk.clear();
    return launch('/shoe', calm, fontScale);
  }
  const reached = gameAt(where, where === 'verdict' ? 5 : 2);
  const game = structuredClone(where === 'energy' ? paced(reached) : reached);
  if (mole) game.trip.mole = 0;
  put(game);
  return launch('/', calm, fontScale);
}

test('the message is in the frame around what is missing, in bold, with a mark a screen reader skips, at every text size', async () => {
  for (const fontScale of [1, 1.2, 1.6, 3.1])
    for (const [where, main, message] of ASKING) {
      await open(where, fontScale);
      expect(frames()).toHaveLength(0);
      await press(main);
      expect(lib.screen.getAllByText(message)).toHaveLength(1);
      const [frame, ...more] = frames();
      expect(more).toHaveLength(0);
      expect(words(frame)).toContain(message);
      const c = where === 'suspect' || where === 'verdict' ? tokens.colour.night : tokens.colour.day;
      expect(style(frame as { props: object })).toMatchObject({ borderColor: c.t, backgroundColor: c.soft });
      expect(style(lib.screen.getByText(message))).toMatchObject({ fontFamily: 'Figtree-Bold', color: c.t });
      const mark = lib.screen.getByTestId('mark', { includeHiddenElements: true });
      expect(lib.screen.queryByTestId('mark', { includeHiddenElements: false })).toBeNull();
      const { fontSize } = style(lib.screen.getByText(message)) as { fontSize: number };
      expect((style(mark) as { width: number }).width / fontSize).toBeCloseTo(18 / 16);
      const drawn = JSON.stringify(mark.toJSON());
      expect(drawn).not.toMatch(/FF7A1A|0F6B4F/i);
    }
});

test('on Sole Suspect and the Verdict the message is right before the faces, the same for the mole, and a pick takes it away', async () => {
  for (const [step, main] of [['suspect', 'Save'], ['verdict', 'Cast my vote']] as const)
    for (const fontScale of [1, 1.6]) {
      const pages: string[] = [];
      for (const mole of [false, true]) {
        await open(step, fontScale, undefined, mole);
        const said = listen();
        const before = page();
        await press(main);
        await press(main);
        const now = page();
        const at = now.indexOf('Pick one player.');
        expect(now[at + 1]).toMatch(someone(1));
        expect(now.toSpliced(at, 1)).toEqual(before);
        expect(said).toEqual(['Pick one player.', 'Pick one player.']);
        expect(saved()!.at).toBe(step);
        noSecrets();
        pages.push(JSON.stringify(lib.screen.toJSON()));
        await press(someone(2));
        expect(lib.screen.queryByText('Pick one player.')).toBeNull();
        expect(frames()).toHaveLength(0);
        await press(main);
        expect(saved()!.at).not.toBe(step);
      }
      expect(pages[1]).toBe(pages[0]);
    }
});

test('Save and Cast my vote with nobody picked shut Your notes first', async () => {
  for (const [step, main] of [['suspect', 'Save'], ['verdict', 'Cast my vote']] as const) {
    await open(step);
    await doubleTap(/^Your notes/);
    expect(words().join('\n')).toMatch(/What everyone said/);
    await press(main);
    noSecrets();
    lib.screen.getByText('Pick one player.');
  }
});

test('Skip on Sole Suspect still works with nobody picked, also after Save has asked', async () => {
  for (const asked of [false, true]) {
    await open('suspect');
    if (asked) await press('Save');
    await press('Skip');
    expect(saved()!.at).not.toBe('suspect');
  }
});

test('on Name and shoe the message is between "Your name" and the field, and the first letter takes it away', async () => {
  const line = 'Your current game keeps your old name and shoe.';
  for (const playing of [false, true])
    for (const fontScale of [1, 1.6]) {
      if (playing) {
        put(paced(gameAt('energy', 3)));
        await launch('/shoe', undefined, fontScale);
        await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), '');
      } else await open('shoe', fontScale);
      const said = listen();
      const disk = mockDisk.get(KEY);
      await press(playing ? 'Save' : 'Continue');
      expect(path()).toBe('/shoe');
      expect(mockDisk.get(KEY)).toBe(disk);
      expect(said).toEqual(['Enter your name.']);
      const [frame] = frames();
      // The label, the message, and the field's own name.
      expect(words(frame).filter((one) => one !== 'Alert')).toEqual(['Your name', 'Enter your name.', 'Your name']);
      if (playing) lib.screen.getByText(line);
      await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'L');
      expect(lib.screen.queryByText('Enter your name.')).toBeNull();
      expect(frames()).toHaveLength(0);
    }
});

test("an iPhone's screen reader hears the message and then goes to the framed part, and on Name and shoe to the field, without the keyboard", async () => {
  for (const [where, main, message] of ASKING) {
    await open(where, 1, 'isScreenReaderEnabled');
    const { AccessibilityInfo } = native();
    const said = listen();
    const went = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
    const heard = AccessibilityInfo.addEventListener as jest.Mock;
    heard.mockClear();
    await press(main);
    expect(said).toEqual([message]);
    // Not before it has been heard.
    expect(went).not.toHaveBeenCalled();
    const finished = heard.mock.calls.filter(([name]) => name === 'announcementFinished').map(([, tell]) => tell as () => void);
    expect(finished).toHaveLength(1);
    finished[0]!();
    expect(went).toHaveBeenCalledTimes(1);
    const [to, how] = went.mock.calls[0] as unknown as [{ props: Record<string, unknown>; isFocused?: () => boolean; focus?: jest.Mock }, string];
    expect(how).toBe('focus');
    if (where === 'shoe') {
      expect(to.props.accessibilityLabel).toBe('Your name');
      expect(to.isFocused?.()).toBeFalsy();
      if (jest.isMockFunction(to.focus)) expect(to.focus).not.toHaveBeenCalled();
    } else expect(style(to)).toMatchObject({ borderWidth: 3.5, borderRadius: 32 });
  }
});

test('on a day each message follows its heading, or comes right before the faces, and nothing is said above Done', async () => {
  for (const fontScale of [1, 1.6])
    for (const [game, message, before] of [
      [paced(gameAt('energy', 2)), "Choose what you'll do.", 'Will you stop to spy?'],
      [chooseTurn(paced(gameAt('energy', 2)), { move: 'stay' }), "Choose what you'll tell everyone.", "What you'll tell everyone"],
      [chooseTurn(paced(gameAt('energy', 2)), { move: 'slip' }), 'Pick a player to spy on.', 'Who will you spy on?'],
    ] as const) {
      put(game);
      await launch('/', undefined, fontScale);
      await press('Done');
      const now = page();
      const at = now.indexOf(message);
      expect(now[at - 1]).toBe(before);
      expect(at).toBeLessThan(now.findLastIndex((one) => /^Your notes/.test(one)));
      expect(button('Done')).toBeTruthy();
      expect(checked()).toHaveLength(before === "What you'll tell everyone" ? 4 : 2);
    }
});

test('the page scrolls to the frame when it is out of sight, and with the keyboard open Name and shoe goes to its end', async () => {
  const box = (top: number, bottom: number) => ({ getBoundingClientRect: () => ({ top, bottom, height: bottom - top }) });
  for (const [where, main] of ASKING)
    for (const typing of [false, true]) {
      if (typing && where !== 'shoe') continue;
      await open(where);
      const { ScrollView, TextInput, View } = native();
      const page = ScrollView.prototype as unknown as Record<'getInnerViewRef' | 'getNativeScrollRef' | 'scrollTo' | 'scrollToEnd', jest.Mock>;
      Object.assign(View.prototype as object, box(700, 900));
      (TextInput.prototype as unknown as { isFocused: jest.Mock }).isFocused.mockReturnValue(typing);
      page.getInnerViewRef.mockReturnValue(box(0, 1000));
      page.getNativeScrollRef.mockReturnValue(box(0, 600));
      page.scrollTo.mockClear();
      page.scrollToEnd.mockClear();
      await press(main);
      // The bottom of the frame is 8 above the buttons' fade, or above the edge where the buttons scroll too.
      expect(page.scrollTo.mock.calls.map(([to]) => (to as { y: number }).y)).toEqual(typing ? [] : [where === 'shoe' ? 308 : 322]);
      expect(page.scrollToEnd).toHaveBeenCalledTimes(typing ? 1 : 0);
    }
});
