# Progress

**Step 5 of 9, Foundation, is finished.** This was Milestone 1 in [ROADMAP.md](../ROADMAP.md). Pull request 1 is merged, and the four sample screens were approved on 30 December 2026.

**Step 6, the first complete game, is finished too.** This was Milestone 2. The project owner played a full quick game on their iPhone and confirmed on 30 December 2026 that it works.

**Now: Milestone 3,** Table Talk and smarter bots. Authorised on 30 December 2026, designs first. Every design was approved the same day: Table Talk, with your own reaction faces left for games with friends, playing as the mole, the Last Headline with one button, "Talk before you vote", and Home's lines.

**How to play** was approved on 30 December 2026, with clearer words on three screens: [design/how-to-play.html](../design/how-to-play.html). It's in the approved screens, and was built in Milestone 2.

**Tested on a real iPhone:** the [drawing test and the app switcher test](drawing-test.md) passed.

**Built so far:** the app shell, automatic checks, the drawing test, the rules and simple bots, and the quick game from Home to the replay, saved on the phone after every tap. The clips are in: the role reveal, lacing up, both Headlines and the unmasking, with vibration, skipping and a short version for reduced motion. Five fixes followed, approved on 30 December 2026: no bot has your name, the ending says when the group named you, the errand comes before the first Sole Suspect, the replay showed your own guesses, and the Headline's picture makes room for everyone's faces. Then, also approved that day: Notes starts with what you said yourself, and the Headline says what each distance is. Then clearer clues, approved the same day: what you know about each player is on Sole Suspect and on the Verdict, Notes privately keeps what you did, said and saw each day, the paces show both distances, and the game says "spy on" instead of "follow". Home has a *Name and shoe* row, for the next game. Guessing the mole's move is gone: *Your role* only explains what the mole can do. Then errands you can follow, approved the same day: the green buttons count the days left, each cover says how far along yours is, finishing it gets a page of its own, and the reward is a cheaper Fast day (then called Extra mile) on Choose a pace. That was pull request 10, merged as `3279d79`. Then a map opens days 2 to 5 and shows the group moving along the road to Rome, and your errand stays in view under the clues in *What you know*. That was pull request 11, merged as `e256850`. Then the paces of a quick game are called Slow, Steady and Fast, instead of Easy, Goal and Extra mile, and *Your role* opens on Choose a pace itself, from a green button beside Notes. That was pull request 12, merged as `a818b1b`. Then Choose a pace got simpler: each card shows one distance, and the energy box appears only when a different pace would help. That was pull request 13, merged as `013dadb`. Then your days came within reach: the *Only for you* view from Notes is also on Your turn from day 2 and on the Headline. That was pull request 14, merged as `eb6fd84`. Then simpler screens: *What really happened* is a card for each day, *Only for you* is the same view on every screen that has it, and several screens say less. That was pull request 15, merged as `5e484f8`. Then Spain and Portugal joined the map, and How to play lost a word. That was pull request 16, merged as `f99b7f8`. Walking trips get the same names in Milestone 5: until then their rules and screens keep the old ones. Sound (Milestone 4) comes after Milestone 3.

**On the project owner's iPhone since 31 December 2026:** seven more pull requests. First, the rules, engine and bots behind Table Talk. That was pull request 17, merged as `a907758`. The app skips each night's talk until its screen exists. Bots also stop blaming players the Headlines prove innocent, and that already changes today's games. In 8,000 simulated games each, the mole is named in 34% without talk and 41% with it, instead of 19%. The group wins 62% and 66%, instead of 53%. That stays until real people have played.

Then *Your notes* and *The mole's tricks*, both approved on 31 December 2026. *Your notes* is one green button in the same place on nearly every page. It has what everyone said, your days, your errand and a hint about who can't be the mole, and it replaces the Notes page and *Only for you*. *The mole's tricks* is a page that comes once on each phone, after the first sabotage. The same explanation opens inside Your notes and in How to play. That was pull request 18, merged as `eb3957a`.

Then the Headline shows the whole bridge where the picture is short, also in its clip, approved on 31 December 2026, and *Your notes* no longer shows through the lacing clip. That was pull request 19, merged as `8a4fd88`.

Then the road to Rome bar, approved on 31 December 2026. One slim bar says how far is left on nearly every page of a quick game. It grows on the Headline, and loses a broken orange piece when the mole strikes. The Headline says each distance once, and its bridge fills the screen in the clip. That was pull request 20, merged as `efe6f27`.

Then four changes to the quick game, approved on 31 December 2026. The map opens from the bar on any page that has it. Day 1 opens on the map, with everyone at the start and "Reach Rome together". Choose a pace, Your turn and *Your notes* say what you add to the group's km. A small mark says whether what you saw matches what they said. That was pull request 21, merged as `2c64185`.

Then three changes, approved on 31 December 2026. Pisa and Rome stand on land on the map. *Your notes* works out what your own days and what you saw make certain. Three rules are new: stopping keeps three quarters of your distance, a sabotage destroys three quarters of the day, and Rome is 1,800 km away. A saved game keeps the rules it started with. That was pull request 22, merged as `74b102a`.

Then two more, approved on the same day. Your turn opens with nothing chosen, and *Done* says what's missing. Every page has a way Home, and Home can start a new game while one is running, after asking. That was pull request 23, merged as `a091d76`.

Then clearer messages, approved on 31 December 2026. When something still needs picking, the message is in bold with a "!", inside a frame around what's missing, instead of just above the button. It's on Your turn, Sole Suspect, the Verdict and Name and shoe. That was pull request 24, merged as `e474052`.

Then soles instead of energy, approved on 31 December 2026. A quick game gives you 7 soles, and going faster wears out more of them. Only the words changed. The code and saved games still say `energy`, so a game in progress still opens. That was pull request 25, merged as `5cb1ca7`.

Then your vote decides, approved on 1 January 2027. Playing alone and innocent, only your vote names the mole, and the unmasking and *What really happened* show only yours. A game that was already running keeps the group's vote. No number of the game changed. In 12,000 simulated games each, the group wins 35% if you guess, 60% if you go by what you saw and 65% if you weigh up everything, instead of 47 to 49%. Whether to change a number waits for the project owner. That was pull request 26, merged as `440d7f8`.

Then a Suspects tab and a fairer hint in *Your notes*, approved on 1 January 2027. *Suspects* keeps every night's totals. Someone you saw stop on a day with a sabotage, while they said they kept going, is no longer cleared by a day you saw them keep going. A game in progress shows both at once. That was pull request 27, merged as `891eebe`.

Then a first game that teaches one new idea a day, over five scripted days, approved on 1 January 2027. It was planned for Milestone 4, and came before Table Talk's screens. The rules are in pull request 28, merged as `d921a59`: the script, and a game without tricks or errands. The pages are in pull request 29, merged as `ed9b0e7`: each day shows only what has been taught, with one line for the new thing, and a phone with no name and shoe yet starts with this game. The rest is in pull request 30, merged as `243b4ea`: *Skip the first game* on *Your shoe*, a row in *How to play* to play it again, "First game" on Home, and a line on its last page about what comes next. Ordinary games play and look exactly as before.

Then a whole day on one page, approved on 1 January 2027. The pace, what you'll do and what you'll tell everyone are together, and *Done* sends them at once. Your own piece of the bar shows what you'd add. The first game's lines lose "New:", and each stays on its own day, also after going Slow. The rules and the numbers are the same, and a game saved on either old page opens on the new one. Ordinary games are in pull request 31, merged as `cfdbf96`. The first game, the design notes and these docs are in pull request 32, merged as `e74857a`.

Then Table Talk's screens, as approved on 30 December 2026, with the Last Headline's one button, "Talk before you vote". Every night of an ordinary quick game has them. The first game has none. That was pull request 33, merged as `c4d4e25`.

Then the round table, approved on 1 January 2027. The morning after each Sole Suspect, the picks turn over one at a time, so everyone sees who suspects whom, and *Your notes* keeps the names. Bots pick their Sole Suspect by what they told everyone. The rules are pull request 37, merged as `690498c`. The round table's screens are pull request 38, merged as `cb70473`.

Then the tutorial, approved on 1 January 2027, in place of the first game that taught one new thing a day. Its script, with your errand and the bots' Sole Suspects, is pull request 39, and its pages and guides the one after it: the pages are those of a real game, and a dark layer lights one part at a time. The app now asks *Is this your first game?* after *Your shoe*, once, on a phone that never started a game, and calls the first game the tutorial everywhere. The tutorial has Table Talk too, opened from its script, with a guide on the first night.

Designed with it, and not built until trips with friends:

- A waiting page that shows who has picked, never what, until the table opens in the morning.
- *Change my pick*, until then.
- A player on autopilot is dimmed at the table, and their old pick isn't used.
- A choice when you start a trip, *Show who picked whom*, On or Off. Off shows only how many, and *Your notes* then keeps totals.

**Change in progress:** what the mole took on the last day gets a page of its own, between the vote and the unmasking, approved on 1 January 2027. It shows only after a sabotage that day, in every game.

**Then:** "keep going" and "stop" in place of "stay" and "slip away" everywhere, and a new day page that asks one question at a time, with a distance bar on each pace card instead of km. Approved on 1 January 2027, in two pull requests. Screen tests pass. It was seen on both simulators before the merge with main, and on the small one after. Not on a phone.

**Then playing as the mole,** approved on 30 December 2026. *Your role* lets the mole choose, and *Your days* shows what each sabotage did. Then *Which role?* comes before a new game: Innocent, Mole or Surprise me. It remembers your last choice, and Surprise me never says which you got outside *Your role*. The tutorial, and the first game of someone who skips it, are always innocent. Screen tests pass.

**Then a picture Suspects tab,** approved on 2 January 2027. *Suspects* in *Your notes* has a row for each player with the face they picked each night, and each night's top suspect under them, by the round table's own rule. It replaces the totals and most of the words. Screen tests pass, and it was seen on both simulators, with night 1 only, four nights, at the largest text and as the mole. Not seen on Android.

**Next:** Home's lines.

**App ID:** `com.trustnosole.app`, for iPhone and Android. Registered with Apple on 30 December 2026, and it doesn't change. HealthKit gets added to it in Milestone 5. **App Store record:** made on 30 December 2026, as "Trust No Sole" in English (UK). **Signing keys for TestFlight** wait for step 8. **Opening splash:** the logo on lilac, approved on 30 December 2026. It's always the day version, because a splash can't know whether it's night in the game. **Before anyone else gets a build:** show the fonts' licences inside the app. **Before anyone gets an Android build:** pass the same two tests on a real Android phone. Until then Android is simulated only, and SVG and Skia both stay.

| Step | State |
|---|---|
| 1. Spec | Approved 29 December 2026: [PRODUCT.md](../PRODUCT.md), [GAMEPLAY.md](../GAMEPLAY.md) and [ROADMAP.md](../ROADMAP.md) |
| 2. Data | No outside data source. Movement from Apple Health and Health Connect gets proven at the start of Milestone 5 |
| 3. Look | Approved 29 December 2026, all five design stages: [DESIGN-APPROACH.md](../DESIGN-APPROACH.md) |
| 4. Accounts and secrets | Done for now: app ID and App Store record. Signing keys wait for step 8 |
| 5. Foundation | Done, 30 December 2026: Milestone 1, merged in pull request 1 |
| 6. First feature | Done, 30 December 2026: Milestone 2, confirmed by the project owner on their iPhone |
| 7. More features | Milestone 3 authorised on 30 December 2026: every design approved, Table Talk's screens in the app |
| 8 and 9 | Not started |

**Version on a phone:** a build of `e74857a`, installed by cable on 1 January 2027, with everything up to pull request 32. Nothing is on TestFlight yet.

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

- How a walking trip's screens get *Your notes*, before Milestone 5.
- The walking screens with the names Slow, Steady and Fast, and the steps each one needs, before Milestone 5.
- Words that still say "walk" for travelling in the game: before Milestone 5. They're listed in the build notes, section 12.
- What *How do you move?* and *We can't see any steps* tell someone whose phone can't measure movement, before Milestone 5. Whether and how they can join a walking trip is an open question in the roadmap.
- Where a walking trip's plan and the mole's own news go in *Your notes*, before Milestone 5.
- An "Autopilot" tag, before Milestone 6.

## Not proven

- **Any real Android phone.** On an emulator, two whole quick games worked with every clip, but the unmasking showed only about 10 pictures a second. The clips are unproven on Android until a real phone has run them.
- **On a real iPhone:** vibration, sound, VoiceOver, and any model but the iPhone 13 Pro Max. Only the three clips in the drawing test have been measured. The project owner has played a full quick game there, but nobody measured its clips.
- Real people, background step reporting and the 75-second day.
