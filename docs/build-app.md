# Progress

**Step 5 of 9, Foundation, is finished.** This was Milestone 1 in [ROADMAP.md](../ROADMAP.md). Pull request 1 is merged, and the four sample screens were approved on 30 December 2026.

**In progress: step 6, the first complete game.** This is Milestone 2, approved to start on 30 December 2026.

**How to play** was approved on 30 December 2026, with clearer words on three screens: [design/how-to-play.html](../design/how-to-play.html). It's in the approved screens, and gets built in Milestone 2.

**Tested on a real iPhone:** the [drawing test and the app switcher test](drawing-test.md) passed.

**Built so far:** the app shell, automatic checks, the drawing test, and four sample screens (`day`, `turn`, `headline` and `role`) by day and by night, with made-up players.

**App ID:** `com.trustnosole.app`, for iPhone and Android. Registered with Apple on 30 December 2026, and it doesn't change. HealthKit gets added to it in Milestone 5. **App Store record:** made on 30 December 2026, as "Trust No Sole" in English (UK). **Signing keys for TestFlight** wait for step 8. **Opening splash:** the logo on lilac, approved on 30 December 2026. It's always the day version, because a splash can't know whether it's night in the game. **Before anyone else gets a build:** show the fonts' licences inside the app. **Before anyone gets an Android build:** pass the same two tests on a real Android phone. Until then Android is simulated only, and SVG and Skia both stay.

| Step | State |
|---|---|
| 1. Spec | Approved 29 December 2026: [PRODUCT.md](../PRODUCT.md), [GAMEPLAY.md](../GAMEPLAY.md) and [ROADMAP.md](../ROADMAP.md) |
| 2. Data | No outside data source. Movement from Apple Health and Health Connect gets proven at the start of Milestone 5 |
| 3. Look | Approved 29 December 2026, all five design stages: [DESIGN-APPROACH.md](../DESIGN-APPROACH.md) |
| 4. Accounts and secrets | Done for now: app ID and App Store record. Signing keys wait for step 8 |
| 5. Foundation | Done, 30 December 2026: Milestone 1, merged in pull request 1 |
| 6. First feature | In progress: Milestone 2, approved to start on 30 December 2026 |
| 7 to 9 | Not started |

**Version on a phone:** a build of `c378f51`, installed by cable on 30 December 2026. Nothing is on TestFlight yet.

## Where to read

- **How to build it:** [architecture.md](architecture.md).
- **What it looks like:** [design/handoff/README.md](../design/handoff/README.md). After changing the notes or the design, run `node design/handoff/make.mjs`. It rebuilds the lists and `design/stage-5-data.js`, and fails if they disagree. Then run `node packages/art/make.mjs`, which turns the drawings into the shapes the app uses.

## Project rules

- No Rive. Characters move with free, native tools.
- Avoid paid third-party services wherever reasonably possible. Free, open-source and native solutions come first.
- Any additional cost needs the project owner's approval first.
- Artwork is made by Claude only, drawn as vectors in code. No ChatGPT, Codex, OpenAI or other image tools.
- Approved artwork and screens don't change without approval.
- Native libraries are added when a screen needs them, not all at once.

## Still to design

- Home in Milestone 2 has only the quick game and How to play, so most of it is empty. Whether to fill it is still open.
- Words that still say "walk" for travelling in the game: the guided first game before it's built, the rest before Milestone 5. They're listed in the build notes, section 12.
- What *How do you move?* and *We can't see any steps* tell someone whose phone can't measure movement, before Milestone 5. Whether and how they can join a walking trip is an open question in the roadmap.
- Where Notes goes on the Last Headline once Table Talk exists, before Milestone 3.
- The replay's full day list, before Milestone 3.
- An "Autopilot" tag, before Milestone 6.

## Not proven

- **Any real Android phone.** The emulator was slow, so the drawings and clips are unproven there.
- **On a real iPhone:** vibration, sound, VoiceOver, and any model but the iPhone 13 Pro Max. Only the three clips in the drawing test have been measured.
- Real people, background step reporting and the 75-second day.
