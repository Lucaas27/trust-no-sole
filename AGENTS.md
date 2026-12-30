# AGENTS.md

Trust No Sole: a social deduction game for iPhone and Android, in Expo. There is no server yet. Progress, and what comes next: `docs/build-app.md`.

## Project Instructions

- This repository is public. No real people's names or quotes, private links, session ids, account details or secrets.
- Any new cost needs the project owner's approval first. Prefer free, open-source and native solutions.
- No Rive. Artwork is made by Claude only, as vectors in code, with no other image tools.
- Approved artwork, words and screens don't change without approval.
- Add a native library only when a screen needs it.

## Where things are

- `app/`: the app. Screens are in `app/src/screens/`, shared parts in `app/src/ui/`.
- `packages/art/`: the artwork as data, drawn with SVG or Skia.
- `packages/engine/`: the rules and the bots, with no screens, clock or chance inside. Its example games are made from `GAMEPLAY.md` by `node packages/engine/make.mjs`.
- `design/handoff/README.md`: what each screen looks like. `docs/architecture.md`: how to build it.
- `release/`: version and commit message rules, with its own `package-lock.json`.

## Generated files: never edit by hand

- After changing the design or its notes, run `node design/handoff/make.mjs`, then `node packages/art/make.mjs`.
- `app/ios` and `app/android` come from `npx expo prebuild` and aren't committed.

## Before a commit

Run only what matches the change. GitHub runs everything on each pull request.

- Code: `npm run check:types`, `npm run check:lint`, and the test for what you changed, such as `node --test app/src/pick.test.ts`
- Artwork or design: `npm run check:art`
- `release/`: `npm run check --prefix release`

## Commits and pull requests

- Conventional Commits, such as `feat(app): add the vote screen`. Scopes: `app`, `server`. No full stop at the end.
- Work on a branch and open a pull request. The project manager may merge it after reviewing it, once the checks pass. Use merge commits.
- New milestones, costs, changes to approved design or words, and releases still need the project owner's approval.
- No AI attribution in commits or pull requests.

## Easy to break

- Name simulators by ID, never `booted`.
- Covers over secrets look the same for every role, and hidden content isn't on the page until opened.
- Orange means the mole struck. Green means "only for you".
- Day and night belong to the game, not to the phone's dark mode.
- Set the status bar with `app/src/ui/status-bar.tsx`: iPhone and Android need different handling.
- Views that turn in 3D need their own flat layer (`collapsable={false}`), or an iPhone hides the half behind their neighbours.
- Skia pictures ignore a group's opacity. Mark a layer that fades with `fades`.
- Keep one copy of each native library: `packages/art` pins the app's exact versions. Don't run `npm audit fix`, which downgrades them.
