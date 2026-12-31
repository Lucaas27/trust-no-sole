# Trust No Sole: design approach

*Approved 29 December 2026. All five design stages are approved: the direction is **The Sole Truth**. See also [PRODUCT.md](PRODUCT.md), [GAMEPLAY.md](GAMEPLAY.md) and [ROADMAP.md](ROADMAP.md).*

To build a screen, start with the [build notes](design/handoff/README.md). This page holds the reasons and the rules behind them.

## What the design has to achieve

People should feel three things: *I want to be in this group. Somebody is lying to me. I can't wait for tonight.*

Four moments carry the game, so they get most of the effort:

1. **The role reveal.** Private, tense, and exactly the same for everyone watching from outside.
2. **The nightly Headline.** Read in ten seconds, argued about for an hour.
3. **Slipping away.** Choosing to lie should feel delicious.
4. **The unmasking.** The clip people send to friends who weren't playing.

Everything else should be quick, quiet and clear.

## The direction: The Sole Truth

Flat, loud poster shapes. Every player *is* a shoe with a face, and the truth is on the sole. The name, the walking and the lie become one joke.

- **The mole is the host and storyteller,** never a player, so nobody mistakes it for a suspect. Nobody can pick it.
- **Orange belongs to the mole.** No traveller wears it. It appears only after the mole strikes or is unmasked, apart from the exceptions in the build notes, which are the same for everyone.
- **Green means only for you.**
- **Bright days, dark nights.** They follow the game's clock and turn at the Headline, so night *means* something. The phone's dark mode is ignored.
- **Every shoe has its own sole print.** It gives a second signal besides colour. It must never reveal who slipped away before the unmasking.
- **No eyebrows at rest,** only in reactions. Resting eyebrows made a shoe look guilty.
- **The two role soles use the same colours in the same places.**
- **Nobody may look like the villain.**
- **One main screen changes with the time of day,** instead of a row of tabs. Table Talk and Notes sit one tap away. Table Talk stays hidden until Milestone 3.

## The five stages

| Stage | Question | Approved | Files |
|---|---|---|---|
| 1. How it works | Is the app obvious within seconds? | 29 December 2026 | `design/stage-1/` |
| 2. Creative direction | What world is this? | 29 December 2026: The Sole Truth, with the private role reveal on the sole | Not in this repository |
| 3. Characters and brand | Would people pick a favourite? | 29 December 2026: eight shoes, their personalities and expressions, the logo, the mole app icon and the portrait framing | `design/stage-3.html`, `design/characters/`, `design/brand/` |
| 4. The whole experience | Does it feel exceptional? | 29 December 2026: 66 screens by day and night, four clips, the map to Rome and the Pisa postcard | `design/stage-4.html`, `design/scenes/`, `design/screens/`, `design/sound/` |
| 5. Ready to build | Could a new developer build this without guessing? | 29 December 2026, with the recommended answer to all five disagreements in [RULES.md](design/handoff/RULES.md) | `design/stage-5.html`, `design/handoff/` |

**Accepted limit from Stage 4:** an opened role panel can be read from about a metre away, so it opens only when held or tapped twice.

**Changes to approved screens, also approved on 29 December 2026:**

1. Stay says "Walk with the group. Reach your step goal to add 80 km." Slip away says "Follow one player. Reach your step goal to add 40 km." The action is called "follow" everywhere, never "spy". *(The words changed on 30 December 2026, below.)*
2. Today's goal, once opened, shows both numbers: the goal and the extra mile.
3. Notes are split into "What really happened" and "What they told you".

The kilometres are for six players and follow GAMEPLAY.md's Distance table.

**Approved on 30 December 2026,** and shown in `design/how-to-play.html`:

1. How to play is a new screen, opened from Home and by a question mark during a game. Milestone 5 adds its walking trip parts.
2. Choose a pace has Notes and Your role. The Last Headline has Notes.
3. Choose a pace and a quick game's Your turn say whose kilometres they are and what following tells you.
4. "Walk" and "steps" mean only real life. In the game you "travel", so the first screen says "Six of you are travelling to Rome."
5. Home has no message from a bot until Milestone 3. In Milestone 2 it shows only the quick game and How to play, and grows from there. The six shoes stand in Calais in the space under the rows, as in `design/home-shoes.html`.
6. Movement counts only if the phone or a watch measured it. The screen for saying so yourself is gone, and so is that choice on *How do you move?*
7. Notes has a "You" row at the top of its second part, which is now called "What everyone said". It shows only what you told everyone.
8. The action is called "spy on" everywhere, instead of "follow". It's only something you do: nobody is "a spy". You "move the group", instead of "adding" distance.
9. Choose a pace and a quick game's Your turn show the distance if you stay, and if you spy.
10. Clearer clues: the Headline says how many could be the mole, *Only for you* says what each result means, and *What you know* lists it all on Sole Suspect and on the Verdict.
11. "What really happened" in Notes is three rows: slipped away, lied and sabotage.
12. Notes, *Only for you*, has your own days: what you did, what you said, who you spied on and whether someone spied on you.
13. Home has a *Name and shoe* row, last, until Settings arrives in Milestone 4.
14. The distance left says "left to Rome" everywhere.
15. An innocent no longer guesses the mole's move. The four rows stay, as "What the mole can do", with nothing to tap.
16. Your days, as in Notes, are also behind *Only for you* on a quick game's Your turn and on the Headline, from day 2.
17. Simpler screens. *Only for you* is the same view everywhere, so *What you know* is gone and each result says what it means in fewer words. *What really happened* is a card for each day. Notes calls its first part "From the Headline". A quick game's Your turn, How to play and the errand's page say less. This replaces the words in 3, 10 and 11.
8. The Headline says what each distance is: "480 km travelled today", "So you moved 240 km. 800 km left to Rome."

**Approved on 31 December 2026:** the road to Rome bar. One slim bar says how far is left on nearly every page of a quick game. The Headline says each distance once, beside or on the bar. This replaces the words in the line above.

## Rules for each part

| Part | Approach |
|---|---|
| **Type** | One expressive typeface for headlines and one very readable one for everything else. Both are licensed for apps, have clear numbers, and cover accented letters |
| **Colour** | A small palette with set jobs, tested for contrast by day and by night |
| **Movement** | Movement explains what changed. Only the four big moments get to be theatrical, and every one can be skipped or reduced |
| **Sound** | A small set of signature sounds, made in code. Everything must work in silence, because roles are secret. Sound and vibration are identical for every role |
| **Illustration** | Scenes in layers, so day, night, fog and a blown-up bridge come from one picture |
| **Accessibility** | Checked at every stage, not at the end |
| **Fairness** | Every screen gets the shoulder test: can somebody glancing at it learn a secret? |

**Project rules, permanent since 29 December 2026:**

- **No Rive.** Characters move with free, native tools.
- **Avoid paid third-party services** wherever reasonably possible. Free, open-source and native solutions come first.
- **Any additional cost needs the project owner's approval first.**
- **Artwork is made by Claude only,** drawn as vectors in code. No ChatGPT, Codex, OpenAI or other image tools.

## From design to the Expo app

[docs/architecture.md](docs/architecture.md) has the final say.

| Design | In the app |
|---|---|
| Colours, type and spacing | **One shared file** that both the designs and the app read, so they can't disagree |
| Components | The same names in both |
| Screens and simple movement | React Native, with Reanimated |
| Characters and big moments | The Stage 3 vector parts, moved with Reanimated and a free, open-source SVG library. Test on real phones early in Milestone 1. If it is slow, simplify the drawings or try Skia, which is also free and open source |
| Map, fog and night | Layered pictures first. Skia only if those aren't good enough |
| Postcards and backgrounds | Compressed pictures, with a size limit for each |

**Nothing gets installed on a guess.** A native library is added only when a screen needs it and it has proved itself. An extra rebuild is the cheaper mistake.

**A design file can't prove how it runs on a phone.** Milestone 1 puts one finished character on an iPhone and an Android phone before anyone else is animated in full.

### Keeping assets tidy

- Everything lives in `design/`, with `characters`, `scenes`, `screens`, `brand` and `sound` inside.
- Editable originals are kept beside the finished files.
- The lists named `assets.json` record where each asset came from, its licence and the edits made.

## Risks

| Risk | What we do |
|---|---|
| Characters look inconsistent | They are drawn from clean, separate vector parts that can move |
| It looks like every other app | Fresh reviewers, and removing anything that would suit another product |
| Beautiful but slow on real phones | Size limits, and the test character on real phones in Milestone 1 |
| A design gives away the mole | The shoulder test on every screen |
| Store rules on AI-made pictures | Google Play's [help page](https://support.google.com/googleplay/android-developer/answer/17262077) describes a declaration and a public label. Check the exact rule before the beta |
