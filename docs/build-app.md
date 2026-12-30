# Progress

**Step 5 of 9: Foundation.** This is Milestone 1 in [ROADMAP.md](../ROADMAP.md), approved on 30 December 2026.

**Waiting for:** runs 2 and 3 of the [drawing test](drawing-test.md) on a real iPhone. Run 1 and the app switcher test passed, and the role screen's fix is confirmed on the phone. That finishes the phone testing for Milestone 1.

**Built so far:** the app shell, automatic checks, the drawing test, and four sample screens (`day`, `turn`, `headline` and `role`) by day and by night, with made-up players.

**App ID:** `com.trustnosole.app`, for iPhone and Android. Registered with Apple on 30 December 2026, and it doesn't change. HealthKit gets added to it in Milestone 5. **App Store record:** made on 30 December 2026, as "Trust No Sole" in English (UK). **Signing keys for TestFlight** wait for step 8. **Opening splash:** the logo on lilac, approved on 30 December 2026. It's always the day version, because a splash can't know whether it's night in the game. **Before anyone else gets a build:** show the fonts' licences inside the app. **Before anyone gets an Android build:** pass the same two tests on a real Android phone. Until then Android is simulated only, and SVG and Skia both stay.

| Step | State |
|---|---|
| 1. Spec | Approved 29 December 2026: [PRODUCT.md](../PRODUCT.md), [GAMEPLAY.md](../GAMEPLAY.md) and [ROADMAP.md](../ROADMAP.md) |
| 2. Data | No outside data source. Movement from Apple Health and Health Connect gets proven at the start of Milestone 5 |
| 3. Look | Approved 29 December 2026, all five design stages: [DESIGN-APPROACH.md](../DESIGN-APPROACH.md) |
| 4. Accounts and secrets | Done for now: app ID and App Store record. Signing keys wait for step 8 |
| 5. Foundation | In progress |
| 6 to 9 | Not started |

**Version on a phone:** none yet.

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

- The replay's full day list, before Milestone 3.
- An "Autopilot" tag, before Milestone 6.

## Not proven

Real people, real phones (vibration, sound and VoiceOver included), background step reporting, the 75-second day, and the drawings and clips inside React Native.
