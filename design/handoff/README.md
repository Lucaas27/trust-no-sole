# Trust No Sole: build notes

*Stage 5, approved on 29 December 2026. Everything here describes the approved Stage 1 to 4 design, with the Keep going and Stop to spy wording, the goal numbers and the Notes layout approved the same day. Updated on 30 December 2026 with How to play and clearer words, also approved: see "How to play" in section 12. Updated on 31 December 2026 with *Your notes*, *The mole's tricks*, *the road to Rome bar*, day 1's map, the map that opens from the bar, and your km in the group's, all approved that day. AI readers who knew nothing about the game tested earlier versions, and every guess they had to make is answered here.*

**You are about to build this app and know nothing about it. Read this page first, then open [../stage-4.html](../stage-4.html) in a browser: it is the approved design, working.**

## 1. What to read, and what wins

| File | What it is |
|---|---|
| This page | Values, components, movement, sound, privacy, and the gaps filled in Stage 5 |
| [tokens.json](tokens.json) | Every colour, size and font, read by script from the approved files. The app should read this same file |
| [clips.json](clips.json) | The four big moments: length, every sound and vibration cue, still pictures for the short version |
| [screens.json](screens.json) | All 115 screens: id, name, day or night, the milestone that first needs it, and the Stage 1 states it stands for |
| [ASSETS.md](ASSETS.md) | Every asset for Milestones 1 to 4: size, status, source, licence |
| [RULES.md](RULES.md) | The design checked against GAMEPLAY.md, with the five conflicts, now settled |
| `../screens/screens.js`, `screens.css`, `tokens.css` | The 115 screens. `SCREENS` lists them by id. How to play's words are here too, in `howTo()` |
| `../screens/moments.js`, `moments.css` | The clips. `draw(q, t, …)` gives the exact picture at any time `t` |
| `../stage-1/screens.js` | The approved flows and their words. Look here for any state without its own Stage 4 picture |

**When two sources disagree:** GAMEPLAY.md wins on rules. Stage 4 wins on look and words. Stage 1 wins on order and behaviour where Stage 4 shows nothing. Choices marked **G1, G2…** below were made in Stage 5 to fill a gap. The five conflicts in RULES.md are settled: follow the answers there. Take any new one to the project owner before building.

**Words you'll meet**

| Word | Meaning |
|---|---|
| Traveller | A player, person or bot. Everyone is one of eight shoes |
| Mole | The one secret traitor. Never a shoe you can pick: it hides inside the shoe it was given |
| Turn | *Keep going*, or *stop* to spy on someone. Then the *alibi*: what you tell everyone, true or not |
| Headline | The nightly result: distance, how many stopped, how many lied, sabotage, alibis |
| Cover | A green button hiding something only you may see |
| Spy on | What you do when you stop: the app tells you, and only you, whether that player stopped |
| Quick game | Solo, 10 to 15 minutes, soles instead of walking. Milestones 2 to 4 build only this |
| Walking trip | Five real days with real steps. Milestone 5 onwards |

## 2. Colour

Two sets, day and night. Night is part of the game, **not** the phone's dark mode, which the app ignores.

| Name | Day | Night | Its one job |
|---|---|---|---|
| `bg` | #E9DFFC | #310D3C | Page |
| `card` | #FFFFFF | #48225A | Cards, list rows, inputs, dock buttons |
| `soft` | #D9C9F8 | #5A3170 | Second buttons, unselected choices, dividers, unused goal lace |
| `t` | #2A1238 | #FFFFFF | Text and selection outlines |
| `mut` | #533B6B | #DCCBFA | Quieter text. On a night card use #E9DFFC instead |
| `line` | #B99CEC | #7E5CA0 | Decoration only: dashed empty places |
| `main` / `maint` | #2A1238 / #FFFFFF | #CDB6F5 / #2A1238 | Main button / its label |
| `on` / `ont` | #2A1238 / #FFFFFF | #CDB6F5 / #2A1238 | Anything selected or counted / its label |
| `plan` | #8A68B5 | Not used | Your own piece of the road to Rome bar, on a day's page. Nothing else |
| `fog` | #FFFFFF | #8468AE | The fog on the road to Rome bar while the last day is hidden. Nothing else |
| `mine` / `mine2` | #0F6B4F / #0A5039 | #14735A / #0F5C47 | Covers / while pressed. Label always white |

The same by day and night: `ink` #2A1238, `lilac` #CDB6F5, `tile` #AE92E6 (behind every portrait), `sole` #E3A867, `orange` #FF7A1A.

- **Orange means the mole, and only after it has struck or been unmasked.** The exceptions are identical for everybody: the app icon, and a small touch in the middle of *both* role soles. Never use orange for an error, a badge or a highlight.
- **Green on a control means "only for you".** Never use it for success. (Green hills and Rufus are pictures, not controls.)
- **Colour is never the only signal.** Selected choices also get a tick, a number, a filled dot or a thick outline.
- **The unmasking has its own set:** page `orange`, card #FF9A4F, all text and buttons `ink`, button label white, portrait tile #FFD0AC, rays alternating #FF7A1A and #F46A08 every 10 degrees.
- Contrast, worked out from these values: the lowest text pair is 5.6 to 1 (ink on the darker orange ray). The next is 5.8 (white on the night cover). Used soles are drawn in `line`, which is fine only because the words below say the same. `line` is too faint for text or for anything a person must see.

## 3. Type

| Role | Font | Size / line height | Grows with the phone's text size |
|---|---|---|---|
| Big distance, main screen | Dela Gothic One 400 | 55 / 1.0, never wider than 16% of the screen. 44 on a small phone. Letter spacing -0.03em | Up to 1.12 times |
| Big distance, Headline | Dela Gothic One 400 | 48 / 1.0, never wider than 13.5%. "closer today" stands beside it on two lines, at 42% of that. The number keeps room for three digits, so the words don't jump while it counts | Up to 1.12 |
| Last Headline question, "Did you make it?" | Dela Gothic One 400 | 31 / 1.0 | Up to 1.12 |
| The road to Rome bar | Figtree 800 on the left and for the distance lost, 600 on the right | 16 / 1.25 | Fully |
| Headline counts | Dela Gothic One 400 | 40 / 1.0 | Up to 1.12 |
| Title (h1) | Dela Gothic One 400 | 33 / 1.08, letter spacing -0.01em | Up to 1.12 |
| Heading (h2) | Dela Gothic One 400 | 25 / 1.08. 22 inside a cover | Up to 1.12 |
| Statement builder | Dela Gothic One 400 | 23 / 2.1 | Up to 1.12 |
| Screen title in the top bar | Dela Gothic One 400 | 20 / 1.1 | Up to 1.12 |
| Small heading (h3) | Figtree 800 | 16 / 1.2 | Fully |
| Main button, status line | Figtree 700, 800 | 17 / 1.15 | Fully |
| Body | Figtree 500 | 16 / 1.32 | Fully |
| Small text | Figtree 500 | 15 / 1.32 | Fully |
| Names under portraits | Figtree 600 | 13 on the Headline, 14 in pickers | Fully |
| Tag ("Bot") | Figtree 700 | 13 | Fully |

- Sizes are points. Sentence case everywhere, no full capitals. Text in the source marked `em` is relative to 16.
- Numbers use a comma for thousands: 1,020 km. Distances travelled are always whole tens. What one player adds is not: see *What a choice adds*.
- Dela Gothic One has one weight. Never let the phone fake a bold.

## 4. Spacing and sizes

| Thing | Value |
|---|---|
| Side margin | 20. At stacked text sizes, 14 |
| Gap between blocks | 12. In lists and on the Headline 9. Inside a role panel 7. In a choice pair or dock 8. In button stacks 9 (7 on a small phone) |
| Card | Radius 18, padding 14 by 16, inner gap 5. No shadow and no border, anywhere |
| Sabotage box | Radius 16, padding 9 by 15, turned -1.5 degrees |
| Buttons | Height 54, radius 27. On a small phone 48. Text-only button 44 |
| Choice pair | Height 48, radius 24 |
| Dock | Height 46, radius 23, widths 1.3 : 1 : 1.15 |
| Smallest tap area | 44 by 44, always |
| Portrait | A square with corners at 24% of its width. 60, 44 or 40 wide, never smaller. In pickers up to 76, on people pages 72 |
| Top | The design reserves 46 for the status bar. Use the phone's own safe area |
| Bottom | The design leaves 28 under the last button. Use the safe area, at least 12 |

**Screen sizes.** The normal phone is drawn at 372 by 780 and the small one at 320 by 568. "Small phone" rules apply when the screen is **under 350 wide or under 620 tall** (**G1**). Heights written `cqh` are a percentage of screen height and `cqw` of its width.

| Picture | Height, normal | Small |
|---|---|---|
| Main screen | 55% (44% when it says `short`) | 49% |
| Headline and Last Headline | The top bar, and under it 63% of the screen's width: the whole bridge with no empty sky. **Shorter when needed** (approved 30 December 2026), so that nobody's face ends up behind the buttons: it gives up what the page under it lacks, down to the bridge showing for 32% of the screen's width. If that isn't enough, the page scrolls. **The whole bridge always shows** (approved 31 December 2026): where it would be cut off at full width it gets smaller instead, and the hills and the ground go on to both edges. It has its height from the start of the clip. **Never by what the private panel holds:** a long panel simply covers part of the picture. | The top bar and 44.8% of the width, never less. The page scrolls |

Everything between the picture and the buttons scrolls. The buttons stay at the bottom with a 14-point fade above them. On a small phone the Headline's buttons scroll with the page instead.

## 5. Components

Names match the design's code, so use the same names in the app. "Pressed" has no picture in Stage 4 except on covers: **G2** scales a pressed control to 0.96 for as long as the finger is down, the same as Save plan does in the lacing clip.

| Component | In code | States |
|---|---|---|
| **Main button** | `B(text)`, `.b` | Normal, pressed. Never greyed out: see G3 |
| **Second button** | `.b.two` | `soft` with `t` text |
| **Text button** | `.b.txt` | Underlined, 4 below the letters |
| **Top bar** | `nav` | Back arrow or cross, 22 in a 44 area. Title in the middle. In a quick game, a page with nothing to go back to has the house instead: `navHome` |
| **House** | `navHome`, `homeB` | Goes Home from a page without an arrow. 22 in a 44 area in the top bar. On a picture or a map it's 24 in a round `card` button of 44. Read as "Home". See *The way Home* in section 12 |
| **Dock** | `dock(n)` | Table Talk, Notes, Your role. A count pill only on Table Talk, never on the others. Only on the main screen of a walking trip. A quick game never shows that screen: it has *Your notes* and *Your role* instead. The walking-trip screens still say *Notes* and *Only for you*, until they are designed again before Milestone 5 |
| **Your notes** | `yourNotes(…)` | The green button just above the main one, on nearly every page. See section 12 |
| **The road to Rome bar** | `roadBar(…)` | How far is left, on every page of a quick game where it helps. A tap opens the map. See *The road to Rome bar* in section 12 |
| **The hint** | `hintBox(…)` | On Sole Suspect and the Verdict, between the text and the faces: a `soft` box, radius 16, the answer in 800 and the reason after it in 600. After the first sabotage it ends "Your notes add what only you know." |
| **The tricks** | `molesTricks(…)` | One explanation in three places. See section 12 |
| **Question mark** | `Q(topic)` | Opens How to play. A question mark, 26 in a 44 area, in the empty right corner of the top bar. On the Headline's picture it's a round `card` button, bottom right. On the main screen it's a pill opposite *Map*, with the words "How to play"; only the question mark at stacked sizes. Always read out as "How to play". Never shown during a clip |
| **Topic list** | `howTo()` | One card of rows at least 50 high, with an arrow that turns when a topic opens. Several can be open at once |
| **Card** | `card` | Plain, or `row` with a picture on the left |
| **Choice pair** | `seg(a, b)` | Unselected `soft`. Selected `on`, with a tick before the words |
| **Choice list** | `opts` | Row at least 60 high, empty ring on the right. Selected: 3-point outline inside, dot in the ring |
| **Link list** | `links` | The same row without a ring |
| **Player picker** | `pick(names, chosen, {max})` | Selected: 3-point gap, then a 3.5-point ring in `on`. A badge says ✓, or 1 and 2 where two can be picked. Five or fewer: one row. More: four in a row. Sole Suspect, Verdict, and *Who should look guilty?* on a small phone: three. At stacked sizes: always two |
| **Portrait** | `pt(name, size, mood)` | Whole shoe on `tile`, cropped with `crop` in `cast.js`. **Bot: an antenna on top**, 3 wide, a 7-point ball, at 78% of the width. Read out as "Pip, bot" |
| **Tag** | `bt(name)` | "Bot" in a 1.5-point outline. Shown where there's room beside the name |
| **Cover, peek** | `hold(…)` | Closed, pressed, open. Shows its panel 8 *above* the button while you hold. The panel is white by day and by night, with ink text and a 3-point green ring. It hides the alibis behind it. At stacked text sizes it opens *below* the button instead |
| **Cover, stay** | `hold(…, {stay: 1})` | Open, it replaces the button and hides the turn below it. Has a Hide button |
| **Four rows** | `bag(mole, chosen, left)` | Buttons for everyone, one open at a time. The open one has a 3-point outline. An innocent's sit under "What the mole can do" and only explain. The mole's sit under "What you can do today", say what is left, and the open one is chosen |
| **Choice pair, big** | `.seg.big` | Quick games only. Each button has the choice, what it is ("With the group", "Spy on 1 player") and its distance in the display font. At stacked sizes they sit one above the other |
| **Pace card** | `.pace` | The pace, a bar as long as its distance is to the others', the soles it uses, and "No spying", "Spy on 1 player" or "Spy on up to 2 players". No distance is written on it. "Errand reward" goes under the cost. None is chosen for you, and until one is, all three have the 2.5 edge of a group nobody has answered |
| **Someone you spied on** | `clue` | Inside *your days*: a face, "Magda stopped", and what it means |
| **Tip** | `.tip` | Radius 18, padding 12 by 16. White by day, lilac with ink text by night |
| **Soles words** | `.el` | Beside the seven soles. A sentence from the table under **Soles** takes the place of the usual words. Room for the longest is kept, so nothing moves. Read out politely when it changes |
| **Switch** | `.sw` | 54 by 32 in a 44-high area. Off `mut`, on `on` |
| **Goal lace** | `lace(p)` | Hidden, shown. Below the lace, two lines: "**Your goal: 4,340 steps**" with "45% there" or "Reached" on the right, and "**Extra mile: 7,130**" with "Optional, counts double" or "Reached, counts double". Nine eyelets: the bow at the sixth is the goal, the ninth is the extra mile. Walking trips only |
| **Soles** | `energy(left, days, chosen)` | Seven soles: left after this choice `t`, used by this choice `line`, already spent `soft` |
| **Message** | `say(who, text, reactions)` | Plain, yours (right side, lilac), or asking you (3-point outline) |
| **Reaction bar** | `.rbar` | Six faces of *your* shoe. Selected: 3-point ring |
| **Suspicion and vote bars** | `votes` | Bar as a share of the biggest number, at least 10 wide. Always with the number. Leaves out anyone with none |
| **Alibi groups** | `said` | "All six say they kept going", or two groups. Numbers as words |
| **Facts** | `facts` | "2 stopped", "2 lied" |
| **Sabotage / calm box** | `.boom`, `.calm` | Orange and tilted, or a plain card saying "No sabotage today". The orange box also says how many could be the mole: "One of the 3 who stopped did it", or "The only player who stopped did it" |
| **Day card** | `dayCard`, `.dc` | *What really happened*: `card`, radius 18. After a sabotage its top is orange with ink text. Under it a 40-point face and a line for each player, 14 apart |
| **Keyboard or switch focus** | `:focus-visible` | 3-point outline in `t`, 2 away |

- **G3. No greyed-out buttons.** A control that looks switched off can leak a secret. If something is missing, the button looks the same, and a tap puts a frame around what's missing with the message inside, for example "Pick one player to spy on." (approved 31 December 2026). It's never above the button.
  - **Where:** the day's page (`turnask`, `turnwho`, `turnsay`), *Sole Suspect* (`suspectask`) and *the Verdict* (`verdictask`), "Pick one player.", and *Name and shoe* (`shoeask`), "Enter your name."
  - **The frame:** `soft`, a 3.5 line in `t`, radius 32, reaching 10 over the margins.
  - **The message:** body text at weight 700 in `t`, 3 under the group's title, or 14 above the faces when there's no title. In front of it is a "!" in a circle, 18 wide and 7 away: the circle in `t`, the "!" in `soft`. It says this isn't a second heading. It grows with the text, stays beside the first line, and screen readers skip it. Never orange or green.
  - The button shuts *Your notes* first, because an open panel would cover the message. Then the page scrolls until the whole frame shows. With the keyboard open, *Name and shoe* scrolls to its end instead, so the message, the field and the button all show.
  - A screen reader hears the message, then goes to what's in the frame. On *Name and shoe* it ends on the field, and the keyboard doesn't open by itself.
  - The next choice, or the first letter of the name, takes the frame and the message away. Everything is the same for every role. *Skip* on *Sole Suspect* still works with nobody picked.
- **A private message:** if the message is about something private, it appears inside the open panel, never outside.
- **Loading and errors** have no picture. Solo runs on the phone, so nothing should ever need a spinner. If something does, write a plain sentence in the status line. The wait must be the same for every role.

## 6. Text size

The phone's own text size sets how the layout behaves. I measured the 66 screens of Stage 4 at nine sizes (in a browser, not on a phone). `howto`, `howto5`, `last3`, `home2` and Home's shoes came later, and were checked only at normal and largest text. The `newday` screens were checked in the app, on two simulated iPhones, at normal, 1.6 times and largest text:

| Text size against normal | Layout |
|---|---|
| Up to 1.0 | As drawn |
| Above 1.0, up to 1.2 | As drawn, but the reaction bar goes to two columns. "Suspicious" is hidden behind the next face otherwise |
| Above 1.2, up to 3.1 (**G4**) | **Stacked:** the design's `huge` rules. Single column, side margin 14, buttons scroll with the page. *Main screen:* the distance sits above the picture, which is 300 high. *Headline:* the picture is 290 high, with the distance below it as usual. The bar's words wrap, and the distance lost goes on its own line |

- Body text grows fully, up to 3.1 times (2.8 on a small phone). Dela Gothic One grows by `1 + 0.12 × (size - 1) ÷ 2.1`, so at most 1.12 times.
- In stacked layouts, in the role reveal too, the role sole shows only its picture, and the words appear in large text underneath, only while it's open.
- Android goes to 2.0, which is inside the tested range.

## 7. Day and night

- **Night starts at the Headline and ends at 8:00 the next morning,** when the morning message arrives, in the trip's time zone (**G5**). The last day's Headline comes an hour early, so its night does too.
- **In a quick game,** day covers the map that opens a new day, choosing a pace and a turn. Night runs from the Headline until that map. The map that opens from the bar follows the page it opens from. After the last Headline it stays night up to and including Play again.
- **Outside a trip** it is day. Home, Settings and Postcards follow a walking trip if you're on one.
- `screens.json` gives each screen's usual time. Two are drawn at the wrong one: see RULES.md.
- The change itself only happens on screen inside the Headline clip. Otherwise the next screen simply opens in the other set.
- One drawing gives both. Pass `night` to `place`, `bridgeScene`, `romeMap` and the rest: colours are in `DAY` and `NIGHT` in `scenes.js`. The night landscape also swaps clouds for stars and the sun for a moon.

## 8. Movement

Movement explains what changed. Only the four big moments are theatrical.

| What | How |
|---|---|
| A reaction lands | 0.38 s, from 0.6 size and -8 degrees, curve (.3, 1.7, .5, 1). Then still |
| A shoe walks | A loop of its own for each shoe, 0.4 to 1.5 s, in `motion.css`. Only on the main screen's road, the opening screen and in clips |
| Turning the shoe over | 0.5 s, curve (.4, 1.4, .5, 1) |
| Role sole trembles while held | 1.5 degrees each way, 0.1 s |
| The group moves on the map that opens a new day (approved 30 December 2026) | 0.4 s still while the page arrives, then 2 s along the road, slow at both ends, with the kilometres counting down in tens. Then still. No sound and no vibration. On day 1 nothing moves |
| The map opens from the bar (approved 31 December 2026) | Fades in over the page, 0.25 s. Closes: fades out, 0.2 s, and the page takes no taps until it's gone. Nothing on it moves. No sound and no vibration |
| Everything else | The phone's own screen changes. Nothing bounces, slides in or pulses |

- **Shoes stand still at night, and when a trip is paused** (**G6**), because the words say they're resting.
- **Reduced motion** (the phone's setting, or *Big moments: short*): no walking, no trembling, no pops. The shoe turns over at once. The map that opens a new day shows the final place at once, with a screen reader too. The map from the bar comes and goes at once, and the bar doesn't shrink under a finger. Clips use their short version.
- Clip curves: `io(x) = x²(3-2x)`, `out(x) = 1-(1-x)³`, `back(x) = 1+2.4(x-1)³+1.4(x-1)²`, each on 0 to 1.

## 9. The four big moments

Each clip is a drawing of time: `draw(q, t, options, width, height)` in `moments.js` always gives the same picture for the same `t`. Rebuild that idea: one clock drives everything, so a clip can be skipped, shortened and tested. Exact cues are in `clips.json`.

| Clip | Length | When | What may change it | What must never change it |
|---|---|---|---|---|
| **Role reveal** `role` | 7.8 s, and it waits for your finger | Once, at the start of a trip | Your shoe, who is travelling, and the words and picture on the sole | Role, in any other way: length, order of the light, sound, vibration, the wait |
| **Headline** `headline` | 9.0 s | Once for each Headline | What everybody is told: distance, counts, sabotage, alibis | Your role, your turn, whether someone spied on you, whether you reached your goal |
| **Stopping** `slip` | 3.6 s | Each time you save a plan | Your shoe | **Your plan.** Keep going, stop and sabotage give the same frames, sound and vibration |
| **Unmasking** `unmask` | 13.4 s | Once, after the vote | Who it was, the votes, whether Rome was reached | Before 10.0 s, nothing may hint at who it is |

**Role reveal.** It is a set of steps, not one film. The times are places in the drawing.

| Step | Drawing time | What happens | What moves it on |
|---|---|---|---|
| 1. Opening | 0 to 3.05 | "One of you has just become the mole". A light visits each traveller, 0.3 s each, in seating order. Dark. Your shoe hops in | Time. A tap jumps to step 2 |
| 2. **Wait** | Held at 3.2 | "Turn your shoe over. Hold it. Check nobody is looking." | Your finger, however long it takes |
| 3. Holding | 3.4 to 4.25 | A ring fills. The shoe trembles, growing to 2.4 degrees each way | Full ring. Letting go early empties the ring in 0.2 s and returns to step 2 |
| 4. Open | 4.3 to 4.7, then held | The shoe turns over and stays | Letting go, even halfway through the turn |
| 5. Closed | 7.0 to 7.5 | It turns back. "Keep it to yourself" moves up to sit above the button, and Continue fades in | Continue |

- **The tap that skips step 1 never counts as the first of two taps.** Otherwise skipping quickly would show the role.
- **Two taps** go from step 2 straight to step 4, without the ring or its six ticks. One more tap goes to step 5, and so do 15 seconds without a touch. A touch shows the ring only after 0.2 s, so a slow first tap plays nothing.
- **In step 5 the clip has become the *Your role* screen** (`role`), so nobody has to open it twice (**G7**). It keeps the clip's words, adds the title and the shoe at the `role` screen's size (58% of the height, moving there in 0.3 s), and has no back arrow. The `role` screen's own words, "Turn your shoe over", appear only when it is opened later from the menu. You can hold again there, now for 0.3 s. Continue stays hidden until the shoe has been turned once, for everybody.
- **Movement:** in the clip, turn and tremble as in this table. The 0.5 s turn and 1.5-degree tremble in section 8 are for the `role` screen opened later. Letting go mid-turn cancels any cue not yet played.
- **At stacked text sizes** the whole reveal is a scrolling page: shoe, then the caption, then Continue. While the shoe is open, its words replace the caption in large text.
- **Cues** follow the step, not the clock. `clips.json` gives each cue its step and the time since that step began.
- **Short version:** the pictures at 1.2 and 3.2, then the same wait. The picture at 5.6 is step 4: **never show it by itself.** It has no hold ticks, and step 4 lasts as long as you like. *Off* starts at step 2.
- **Sound** stays off unless the player turns on "Sound when you see your role", a switch in *Settings, Sound and vibration*, off at first (**G18**). It needs the general sound switch too. That Settings page isn't drawn: it's a list of switches, *Sound*, *Vibration* and this one. Vibration follows the ordinary vibration switch, sound or no sound.

**Headline, in order.** 0 clock at 8:59 · 1.55 night wipes down, bell · 2.15 slides to the page · 2.5 to 3.4 distance counts up in tens · 3.7 stopped · 4.3 lied · 5.0 bridge creaks · 5.8 it blows up, or holds · 5.8 to 6.5 what was lost comes off again · 6.6 to 7.0 everything takes its place · 7.0 faces pop in, 0.13 s apart · 8.1 buttons rise. It ends as the ordinary Headline screen, ready to use. In a quick game leave out the clock's digits, not the wipe (**G8**). The landscape is the town for last night's distance, with fog on the last day; the drawing always shows Paris.

**The bridge fills the screen while the news comes in** (approved 31 December 2026). Only the words stand on the page's colour, at the bottom. They rise at 3.45 for the counts, and at 5.85 for the sabotage box (5.55 on a quiet day). From 6.6 to 7.0 the bridge shrinks to its place at the top and the words move up under it.

**The number and the bar always agree.** Both grow with the whole day's distance, 2.5 to 3.4. When the bridge blows up, the lost part of the bar cracks, turns orange, drops and tilts, while the number and the distance left count back, all in tens. On a day that would have reached Rome the bar fills and says "0 km left to Rome". "You're in Rome" waits for 5.8, when the bridge has held or gone.

**The distances** (approved 31 December 2026). Each is said once.

| Day | Words |
|---|---|
| Every day but the last | "130 km closer today": what's left of the day after the loss, so losing it all says "0 km closer today" |
| On the bar | "610 km left to Rome", or "You're in Rome" |
| Sabotage | Also "370 of 500 km lost", in orange over the broken piece. The box says who could have done it, without kilometres |
| The last day | None of these. "Did you make it?", and on the bar "220 km left this morning" and "Today: after the vote" |

A screen reader hears them in one go: "130 kilometres closer today. 610 kilometres left to Rome. 370 of 500 kilometres lost."

Two Headlines have no clip of their own in Stage 4 (**G9**):
- **The Last Headline.** Same clip, same length, same cues. At 2.5 "Did you make it?" fades in over 0.2 s where the distance would be. **Today's distance may not appear or be read out,** and nothing on the bar moves: it stays at this morning's place, in fog, the same whether or not the mole struck. The counts still appear. The sabotage box doesn't mention the loss, because the bar already says "Today: after the vote". On a quiet day the plain card says only "No sabotage today", with the quiet sound.
- **The Headlines of a first game** are the ordinary ones.

**Stopping, in order.** Your choices vanish at the first frame · 0.36 two green halves close · 0.75 laces cross · 0.95 your shoe looks left, right, and ducks · 2.5 the eyelet shuts · 2.7 a bow · 2.85 "Your plan is tied up. Nobody can see it. You can still change it." In a quick game leave out the last sentence, because saving ends the day (**G10**).

**Unmasking, in order.** 0 to 3.7 everyone runs, fog clears, the distance counts down in tens · 3.7 "Rome!" or "10 km short" · 5.6 dark, "The mole was hiding in…" · 5.9 to 8.05 the light glides between travellers, ten steps, slowing the same way each time, and each face turns nervous when the light arrives · 8.6 the last shoe and its light grow until they fill the screen, innocent face, while the others fade · 9.0 it shakes · 10.0 the mole climbs out and the page turns orange · 10.5 name · 11.3 votes · 12.3 who won · 12.7 button. The run stops at 62% of the road when they fall short.

**The light, changed on 30 December 2026.** It used to jump, and the owner approved a glide instead. It also used to follow a fixed pattern, so the first shoe lit gave away the mole. That broke the rule for this clip and was fixed: only the last shoe is set by the mole now.
- **Each trip gets its own number for this clip, picked by chance.** `lightOrder` in `moments.js` turns it into the order. Everyone on the trip gets the same number, and the replay uses it again.
- **The number must never come from the mole, or from the game's own random seed.** Then a phone can have it early and learn nothing.
- **Steps 1 to 8 don't use the mole at all:** every traveller once, then anyone but the shoe just lit. Step 9 also avoids the mole, because the light never visits a shoe twice in a row. So from 7.6 on, a sharp eye can rule out one shoe. At 8.05 it settles on the mole.
- The layout has seats for six. Four, five, seven and eight need a design. The order itself works for all of them.

- **Skip:** a tap anywhere jumps to the last frame and silences the rest. In the role reveal it jumps to the wait, never past it.
- **Short version:** the two to four still pictures in `clips.json`, each held for its given time, fading in over 0.26 s with one light tap each. 
- **Off:** go straight to the last frame, except in the role reveal, as above.
- **Leaving the app during a clip:** come back to the last frame, except the role reveal, which turns the shoe face up at once and goes silent. It returns to the wait, or stays in step 5 if the shoe had already been opened (**G11**).
- **Screen reader on:** use the short version and read the final screen once, in order.
- **Six travellers** are drawn. Quick games always have six. Four, five, seven and eight need a layout before Milestone 6.

### The words at the end

`†` marks words written in Stage 5, because no approved screen has that ending (**G12**). `‡` marks words approved on 30 December 2026.

| Result | If you're innocent | If you're the mole |
|---|---|---|
| Rome, mole named | It was Magda. **A perfect win.** You reached Rome and named the mole. | They got you. **A perfect win for the group.** They reached Rome and named you. † |
| Short, mole named | It was Otto. **You win.** You didn't reach Rome, but you named the mole. | They got you. **The group wins.** They fell short of Rome, but they named you. |
| Rome, wrong name | It was Magda. **You win.** You reached Rome, though you blamed the wrong player. | It was you. **The group wins.** They reached Rome, but never knew it was you. † |
| Rome, and the group named you | It was Magda. **You win.** You reached Rome, though the group named you. ‡ | |
| Rome, tie | It was Magda. **You win.** You reached Rome, though a tie named nobody. † | As above |
| Short, wrong name | It was Tom. **The mole wins.** You were 220 km short, and you blamed Pip. † | It was you. **You win.** They were 220 km short, and they blamed Pip. |
| Short, and the group named you | It was Tom. **The mole wins.** You were 220 km short, and the group named you. ‡ | |
| Short, tie | It was Tom. **The mole wins.** A tie names nobody, and you were 10 km short of Rome. | It was you. **You win.** A tie names nobody, and they were 10 km short of Rome. |

**Playing alone and innocent, only your vote counts** (approved 1 January 2027), so the two ties and the two rows where the group named you can't happen. The headlines and sentences of the other four rows don't change. They still come in a game that started before this rule, in games with friends, and some when you're the mole.

- **On the unmasking** (`unmask1`) one line takes the place of the vote bars: the face of the player you voted for, and "You voted for **Pip**". The other endings keep the bars (`unmask`).
- **On the Verdict** (`verdict1`): "If you're innocent, your vote decides. If you're the mole, the most votes decide." It goes by the rule the game started with and never by your role, so the page is the same for everyone.
- **How to play** follows the same rule. Opened from a game that started before it, it has the earlier lines.

## 10. Sound and vibration

- Fifteen sounds, all made in code in `../sound/sound.js`. No samples and no licence to buy. The `.wav` files are whole clips, exported.
- **Everything works in silence.** Each fact in a sound is also on the screen. Follow the phone's silent switch, and don't stop anyone's music.
- **The role reveal is silent unless you turn its sound on.** The other three follow *Sound and vibration* in Settings, which starts on.
- **There are no sounds outside the four clips.** No tap sounds.
- Vibration uses the phone's own styles. The same names on Android are lengths: light 12 ms, medium 22, heavy 40, soft 8, rigid 16. Outside the clips there is one: *light* when a cover opens (**G13**), whatever is inside.
- **Cue lists are fixed.** `role` and `slip` have one list each. `headline` has two, chosen by whether there was a sabotage. `unmask` has two, chosen by whether Rome was reached. The code that plays them must not be given a role, a plan or a name.
- `role.wav` can't be used as it is, because the clip waits for a finger in the middle. See ASSETS.md.

## 11. Privacy

Assume a friend is sitting beside you. These rules are absolute.

1. **Outside, every cover looks the same:** the same words, size, green and place, whatever is inside and whoever holds the phone.
2. **Never vary these by role, plan, or missed goal:** clip length, sound, vibration, loading time, button labels, button order, page length, notifications, counts, greyed-out controls, what a screen reader says before opening.
3. **An innocent's four rows never change with the game** (30 December 2026: guessing the mole's move is gone). They sit under "What the mole can do", and the first is "No sabotage", "The mole does nothing today". Everyone's rows open with a tap, one at a time, showing what the row does, so a tap gives nobody away. *Sabotage* says "Blows up the bridge. The group loses most of the day's distance, or all of it if the mole went Fast". "3 uses", "1 use", on every day of every trip. Only the mole's say what is left ("2 left", "None left") and say "Chosen". A mole's row with nothing left looks the same shut and doesn't open, in quick games too. Tricks are also "None left" once the sabotages are gone. A mole's chosen sabotage is open when the panel opens. A False Trail adds a face for each player, so that open panel is taller than an innocent's can be.
4. **These appear only inside a cover:** your role, errand, set turn, what you saw, what you know, that someone spied on you, how your plan went, your reward in a walking trip. A label a screen reader can hear counts too.
5. **Goal progress and both goal numbers start hidden,** open with Show, and hide again when you leave the app or the screen. Closed, the numbers aren't on the page at all, not even for a screen reader.
6. **When the app stops being in front, close every cover first,** so the phone's app switcher never shows one (**G14**). Do it before the picture is taken, not after.
7. **An open "stay" cover closes after 15 seconds without a touch, and *Your notes* after 30** (31 December 2026), because there's more to read. With a screen reader, moving between items counts as a touch. On closing, the focus goes back to the green button. So does a "peek" cover opened with two taps.
8. **Screen readers:** a closed cover says its two lines, such as "Your role. Hold, or tap twice", and that it's collapsed. The shoe says "Your role. Hold to turn your shoe over, or tap twice". What's inside must not exist for the reader until it opens. A double tap opens it, since holding isn't possible.
9. **Never show or store anywhere another player could see it:** steps, a missed goal, a rest day, opting out of being the mole.
10. **Solo keeps secrets too.** The bots' real roles and turns never reach a screen, a log or a bot's own thinking before the reveal.
11. **Buttons on private screens never name a person.** "Save", not "Suspect Magda".

**The accepted limit:** an *open* role panel can be read from about a metre away. That's why it opens only when held or tapped twice.

## 12. How the main controls behave

**Covers.** Hold for 0.3 s to open. *Peek* closes when you let go. *Stay* stays open until Hide, 15 seconds without a touch, or leaving. *Your notes* is a peek cover that waits 30 seconds. Two taps within 0.6 s also open either kind. Stop the phone's own long-press menus and text selection. A finger that slides off still counts as holding until it lifts.

**What a choice does.** The approved words, 29 December 2026, for six players, with "spy on" and "move the group" from 30 December. They sit under the Stay and Stop to spy pair, and swap when you do.

- Keep going: "Walk with the group. Reach your step goal to move it 80 km."
- Stop to spy: "Spy on one player. Reach your step goal to move the group 60 km."

**No fraction or percentage anywhere** (approved 31 December 2026). Stopping keeps three quarters of what you'd move the group, and a sabotage destroys three quarters of the day. The app shows real kilometres where a page has them, and says "less" and "most" where it doesn't.

**A game saved with the older rules keeps them,** and its road: the bar, the map and the towns go by the distance to Rome that its trip started with.

**The km depend on the number of travellers,** as in GAMEPLAY.md. One goal is 480 km divided by everyone on the trip, bots and autopilot included, and is fixed when the trip starts. Show whole kilometres, not tens. They are what *you* move the group before the Headline rounds the total.

| Travellers | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|
| Keep going | 120 | 96 | **80** | about 69 | 60 |
| Stop to spy | 90 | 72 | **60** | about 51 | 45 |
| Extra mile, keep going | 240 | 192 | 160 | about 137 | 120 |
| Extra mile, stop | 180 | 144 | 120 | about 103 | 90 |

The project owner hasn't reviewed the wording below. It follows the same sentence shape:

| When | Words, for six |
|---|---|
| Wheelchair pushes | "Reach your push goal to move it 80 km." |
| Active minutes | "Reach your active minutes goal to move it 80 km." |
| Extra mile, under the picker | "Reach the extra mile to spy on your second pick too, and move the group 120 km." |

**In a quick game** the two choices are big buttons, with the same distances as the pace card and "Spy on 1 player" or "Spy on up to 2 players" (approved 30 December 2026). A screen reader hears each as one sentence: "Stop to spy. Spy on 1 player, adds 60 kilometres." So the text under them only says what they can't:

| Choice | Words |
|---|---|
| *Keep going* | None |
| *Stop to spy* | "You'll find out if they stopped too. The mole must stop to blow up the bridge." One paragraph, for every role |

**A walking trip's *Stop to spy*** has its own words above, then "The mole must stop to blow up the bridge."

- **"Walk" and "steps" mean only real life. In the game, you "travel"** (approved 30 December 2026). The names Quick game and walking trip stay.
- **A quick game's paces are *Slow*, *Steady* and *Fast*** (approved 30 December 2026), because nobody counts steps there. They were Easy, Goal and Extra mile. Walking trips will use the same names from Milestone 5. Until their screens are designed again, they keep the old ones.
- **Waiting for the project owner under that rule.** Nobody has approved new words for these, so they still say "walk" for travelling in the game. Don't change them without a yes:
  - A walking trip's *Keep going*: "Walk with the group. Reach your step goal to move it 80 km.", in all its forms.
  - The invitation, `invite`: "Walk to Rome together over five days."
- **Stage 1 pages keep their old words** as a record. Where they differ from `screens.js`, `screens.js` wins.
- **In a walking trip, never change these words because of a rest day, a free extra mile, a missed goal or a role.** Someone beside you can read them.
- **One word for one action (changed 30 December 2026).** The action is always *spy on*: on screens, in clips, in Table Talk, in what bots say and in the first game. It replaced *follow*. Never follow, tail, watch, check on or investigate. It's only ever something you do. Nobody is "a spy", because that sounds like a role. The one exception is the explanation of the mole's tricks, approved on 31 December 2026: "fool spies" and "What a spy sees" mean anyone who spies. In the code and in saved games it's still `follow`.
- **You *move the group*, in How to play and on walking trips** (approved 30 December 2026). In a quick game a choice *adds* to everyone's distance, as "+80 km", and Your notes has "You added" (approved 31 December 2026).
- Where Stage 1 says "full distance", "half distance" or "find out what someone did", use these words. The code is `ways()` in `screens.js`.

**The two targets** (approved 29 December 2026) are in the panel behind *Show*: "Your goal: 4,340 steps" and "Extra mile: 7,130", which is "Optional, counts double". They are 70% and 115% of your usual day, rounded to whole tens, and stop at 10,000 and 15,000 steps. Never add "only 900 to go" or a reminder: the extra mile is a choice. Pushes say "pushes", minutes say "active minutes". **Movement counts only if the phone or a watch measured it** (approved 30 December 2026), so nobody can say for themselves that they moved. Someone whose phone measures none of the three can't join a walking trip yet. What `move` and `nosteps` should tell them needs a design before Milestone 5. On a rest day it still shows the numbers, with "Reached" beside the goal.

**What everyone said and what you know** are apart in *Your notes*. The table has what everyone told everyone. What you did or saw is green, or on the tab *Your days*. All of it is behind the green button. It replaced the *Notes* page on 31 December 2026.

**Your turn** (`turn`)
- **Nothing is chosen for you** (approved 31 December 2026), so nobody says something by accident. Both groups open empty, or on what you chose before. A walking trip's screens still open on *Keep going*, until they're designed again before Milestone 5.
- Tapping *Stop to spy* shows the player picker. Changing between Keep going and Stop to spy **clears the alibi**. Tapping what's already on changes nothing.
- First pick is 1, second is 2. Removing 1 makes 2 the new 1. Tapping a third replaces the second. One pick is always enough, on an *Extra mile* day too (*Fast* in a quick game).
- **Choosing a sabotage changes nothing outside the panel,** not *Keep going* and not the alibi (approved 29 December 2026). While *Keep going* is set and a sabotage is chosen, the line under *Sabotage* says "This only works if you stop." It replaces "Miss your goal and nothing is used up.", and keeps the same height: on a small phone the longer sentence takes two lines, so reserve two there. The mole's row stays as chosen. A mole who keeps going anyway makes no sabotage, and neither it nor its trick is used up. A private line tells them that night.
- *Sabotage + False Trail* opens "Who should look guilty?" inside the panel: one pick. With nobody picked it still works, as GAMEPLAY.md says: the sabotage goes ahead and the trail isn't used up. The panel says so: "Pick someone, or the trail isn't used." (**G19**).

**In a quick game** the turn isn't a page of its own. It's part of the day's page, below.

**A quick game's day** (`energy`, `turnfar`, `dayslip`, `dayslow`, `daylow`, `daynone`; approved 1 January 2027) is one page that asks one question at a time. The title is "Day 3 of 5", or "Last day", and the button always says **Done**. Done is pale until the day is complete, but can still be pressed. It sends everything together.

From top to bottom:

1. The bar, with your own piece, as under **The road to Rome bar**.
2. *Your role*.
3. *How far will you go today?*: the seven soles, with "**Make 6 soles last 4 days.**" beside them. On the last day it's "**3 soles for today.**", and with none "**You have no soles left.**"
4. The three paces, as under **Pace card**. None is chosen when the day opens, also when only one costs nothing. At *Slow*, "You add **40 km**" (or 80, or 160) goes under them.
5. Once a pace is chosen, *Will you stop to spy?*, with "Stop, and see if someone stopped too.", then "Keep going", "You add **80 km**", and "Stop to spy", "You add **60 km**".
6. After *Stop to spy*: *Who will you spy on?*, and the faces. "Spy on one or two players" at *Fast*, and one at *Steady*.
7. After *Keep going*, or a pick: *What you'll tell everyone*.

A question that opens is read out, and the page scrolls to it if it's out of sight. The cards above it don't move. With reduced motion the scroll jumps.

- **On *Slow*** 5 to 7 give way to a box: "**On a Slow day there's no time to stop.** Everyone is told that you kept going." What was chosen comes back with another pace. The alibi is "I kept going" (**G15**).
- **With no soles left** there are no cards and nothing to ask. The box says "**Today you go Slow and add 40 km.**", and *Done* is ready.
- From *Fast* to *Steady* the first pick stays and the second goes (**G20**). Going up again doesn't bring it back. A screen reader hears "Now spying on Bramble only."
- **A group nobody has answered** has `card` options with a 2.5 edge in `t`. Once one is chosen, the group looks as it always did.
- **Done pressed too early stays on the page** (`turnfar`, `turnask`, `turnwho`, `turnsay`) and asks for one thing at a time, in page order: "Choose how far you go.", "Choose what you'll do.", "Pick a player to spy on.", "Choose what you'll tell everyone." It closes *Your role* and *Your notes* first, and scrolls to what's missing. The group gets the frame and the message of G3, at every text size.
- **The page is the same for every role,** also for a screen reader. While *Your role* is open, the choices and your piece of the bar aren't on the page.
- Every tap is saved, also when you go Home or close the app. A game saved on either of the two old pages opens here with its choices, and one saved with a pace chosen keeps it. **A game saved when the app still chose for you** opens with *Keep going* cleared, because it may never have been chosen. *Stop to spy* and its players stay, and what you'll say is cleared.
- ***Your notes* sits just above *Done*,** from day 1. Opening one green view shuts the other, and *Done* shuts both before the laces start. A walking trip's *Your turn* doesn't have it yet. Ask before Milestone 5.
- **Under 880 points high everything is a little closer together:** gaps of 8.5, green buttons of 46, soles of 36. Under 700, *Done* is 48. While you're spying it fits an iPhone of 390 by 844. A phone of 375 by 667 or 360 by 780 may scroll, and the page is cut where there's more.
- With large text the paces go one under the other.

**A free extra mile, in walking trips only,** is a switch *inside* the role panel, as in `panel5`, never outside it as in Stage 1 `a23` (**G21**). Off at first. Nothing outside changes. Turning it off removes the second pick. **A quick game has no switch** (approved 30 December 2026): the next Fast day simply uses 1 sole, once, as below.

**Errands.** GAMEPLAY.md lists them. At the bottom of *Your notes*, two lines: "**Your errand:** Stop to spy, and say you kept going." and how far along it is. The page (`errand`) that introduces it (Stage 1 `e16`) comes right after day 1's Headline, before the first Sole Suspect, so that errand 4 can always be done (changed on 30 December 2026). Its title is *Your errand*, and its green button is *Only for you*. That opens only the errand and how far along it is, without the reward, which the page already says (approved 30 December 2026). *Your errand* is only in *Your notes* since 31 December 2026, and no longer in *Your role*. Before that page has been shown, it isn't there.

**The clock on the buttons** (approved 30 December 2026). *Your notes* says at its end how long the errands have left, on every page that has it. *Your role* never does.
- "Errands", "2 days left", for everyone, whatever their errand is. It counts Headlines, so an errand that can only finish in a morning shows the same.
- "Errand", "Done", only once the page for your finished errand has been shown. Until then nothing outside a cover may differ.
- "Errand", "Time is up", from the day 4 Headline. For one more page that includes someone who finished it at that Headline.
- Nothing before the page that gives the errands out.
- It fits in the button's empty end, so the button never gets taller. At the largest text sizes it goes under the button's words.
- A screen reader hears it after the button: "Your notes. Hold, or tap twice. Errands, 2 days left."

**Inside** (`erLines()`) is the errand, then how far along it is. It stays in place at the bottom while the rest scrolls.

| Errand | Words |
|---|---|
| 1, 2, 7, 8 | "**Not done yet.** 2 days left." |
| 3 | "**Not done yet.** 2 mornings left." |
| 4 | "**0 of 3 nights done.** 3 nights left.", "**1 of 3 nights done.** Tonight, don't pick Otto again.", "**2 of 3 nights done.** Tonight is the last. Don't pick Otto or Magda again." |
| 5 | "**0 of 2.** 3 days left.", "**1 of 2.** You spied on Magda and Pip on day 2. 2 days left." Whoever spied on someone on day 1 also reads, before the days left: "Day 1 was before you got this errand." (approved 31 December 2026) |
| 6 | "**Not done yet.** 2 nights left." |
| Certain to fail, with days left | "**This can't be finished now.**" The button outside still counts the days |
| Time is up | "**Not finished.** Time is up. It costs you nothing." |
| Done | "**Done.** Your next Fast day uses 1 sole instead of 2." |
| Done, and the reward used | "**Done.** You used your reward." |
| Done, with no soles | "**Done.** You have no soles left, so you can't use your reward." |
| Done, the game is over, and it was never used | "**Done.**" |

**When you finish it** a page of its own comes next (`finished`, approved 30 December 2026). At night it's after the Headline, and Rome if you got there, and before Sole Suspect. Errands 3, 4 and 6 finish in the morning, so there it's after the round table. It has night colours then too. Outside its cover it says only "You have private news". Inside, by when it comes:
- "Your next Fast day uses 1 sole instead of 2."
- At the day 4 Headline, also: "Tomorrow is your last chance to use it." (`finished4`)
- With no soles left: "A Fast day that uses only 1 sole. But you have no soles left, so you can't use it in this game." (`finished0`)

**The reward in a quick game** (`energyr`). The day opens on *Fast*, whose card says "Errand reward" over its top edge and "Uses 1 sole" until it's used. It works with exactly 1 sole left, and it's used by itself. While it waits, the later days can use 1 sole less, so the sentence about soles to spare comes one earlier.

**Soles** (`energy`, the name the code and saved games keep; sums in `paint()`). `r` is what's left after this choice, `d` the days after today. Opens on *Steady*, on *Fast* while an errand's reward is ready, on *Slow* with no soles, and on *Fast* on day 1 of a first game.

The words beside them are above, under **A quick game's day** (soles instead of energy, approved 31 December 2026; the count is there instead of **G16**). Each card says what it uses: "Uses 1 sole", "Uses 2 soles". The bar at the top says how many days are still to come.

**A sentence takes their place only when the player can do something about it** (approved 30 December 2026; in a box under the paces until 1 January 2027):

| Case | Sentence |
|---|---|
| More left than the later days can use, and *Fast* can be paid for | "Soles to spare. You can go Fast.", or "A sole to spare." with 1 left |
| The same, but only *Steady* can be paid for | "A sole to spare. You can go Steady." |
| `r < d`, on *Steady* or *Fast* | "After this, only 1 more day of spying." |
| `r = 0`, one day after today | "After this, no spying tomorrow." |
| `r = 0`, more days after today | "After this, no spying for 2 days." |
| Enough. Soles to spare on *Fast*. Too few on *Slow*. No soles | None |

- On *Slow* the mole's role panel says "You can't sabotage on a Slow day." Nothing outside the cover says it. A sabotage chosen before is dropped.
- A pace you can't afford stays visible and looks the same. Tapping it doesn't select it, and the sentence is "You only have 1 sole left.", or "You have no soles left.", until you choose again. The seven soles are the sneaker's print for everybody.
- **The cards show what the pace is worth as a bar** (approved 1 January 2027), in proportion: the distances come from the rules, never typed in. A bar can't be heard, so a screen reader hears each card with its km, as one sentence: "Steady, adds 80 kilometres, uses 1 sole. Spy on 1 player.", or "Fast, adds 160 kilometres, uses 1 sole, errand reward. Spy on up to 2 players." The km you'd add are written under *Will you stop to spy?*.
- The back arrow goes Home. **A quick game is saved after every tap,** and Home then says Continue (**G22**).

**Player picker for a vote or suspicion** starts on your last pick, if there is one. You're never in the list.

**Table Talk** (approved 30 December 2026, built 1 January 2027). A part of every evening in a quick game: the Headline, Table Talk, then Sole Suspect, or the vote on the last night. The guided first game has none. Where a newer screen differs from the drawings, the newer one wins.

- **The page:** the title, the road to Rome bar, then what everyone said, each line beside the speaker's face. The face follows what the line means, never who's speaking. Your own lines are on the right, as "You". "Nobody has anything to say tonight." when there's nothing.
- **A line to you** has a frame, with the answers under it. Tapping one says it. Not answering is fine.
- **Buttons:** *Your notes*, then *Say something* beside *Continue*. On the last night *Say something* has "3 left" under it and the main button is *Vote now*. With large text they're stacked.
- **Say something:** first a face, under "Who is it about?", then one of five whole sentences, then *Say it*. "Everyone will hear it. It can be a lie." From day 2, "I spied on…" has a choice of day. *Say it* with nothing chosen says "Pick what to say.", in the usual frame.
- **What's said is saved** as it's said and can't be taken back. Sole Suspect's back arrow returns to Table Talk.
- **What really happened** marks a claim that was false with *Lie*.

**Your notes** (`yourNotes()`, screens `notes`, `notes5`, `notesdays`, `notessus`, `notesseen` and `notestrick`; approved 31 December 2026, *Suspects* and the softer words on 1 January 2027). One green button for everything that has happened and your errand. It replaced the *Notes* page and its white buttons, and the green *Only for you*.

- **Where:** just above the main button on the day's page, both Headlines, Sole Suspect, the Verdict and the round table. Not on the first role page, in clips, on the errand's own two pages, on a map, or after the vote. And on Table Talk, above *Say something* and the main button. *Your role* is a separate green button at the top of the day's page.
- **It opens over the page,** which never moves: hold, or tap twice. At stacked sizes it opens under the button. Tabs and links work once two taps have left it open. The button is there for everyone, every day, and looks the same shut.
- **Three tabs:** *What everyone said*, *Your days* and *Suspects*. On a phone 390 wide or less their names are 14 instead of 15. **They stay where they are:** the next tab is at least as tall as the one you leave, so the panel doesn't jump under your finger.
- Before the first Headline it says only "Your days will show here after each Headline." and has no tabs.
- **Days run from 1, left to right.** "Sabotage", with an orange line under it, marks the days the bridge blew up. The only kilometres are in *You added*, and the last day's give nothing away.

*What everyone said:*
- **What you can be certain of comes first** (approved 31 December 2026): a bold sentence, and why. It adds your own days and what you saw to everybody's numbers. When it says more than the hint, it ends in green: "The others may not know this."
  - The answers: "It could be anyone.", "It could still be anyone.", "It isn't Pip or Otto.", "Only two players could be the mole." and "Only one player could be the mole." The newest reason is here. Older ones are under *Can't be the mole*.
  - **Someone you caught is named with the facts** (approved 1 January 2027). Caught means that you saw them stop on a day with a sabotage, and they said they kept going. A day you saw them keep going never clears them, because a trick can explain it.

    | Nobody is ruled out for certain | After "It could still be anyone." |
    |---|---|
    | Caught once | "On day 2 you saw Otto stop, or a trick. They said they kept going." If you also saw them keep going: "On day 4 you saw them keep going, or a trick." If you saw someone else keep going, "But it isn't Rufus, unless you saw a trick." comes first |
    | Several caught once each | "You saw Otto stop on day 2 and Juno on day 4, but they said they kept going. Only one of those can be a trick." |
    | Caught twice or more | "You saw Otto stop on days 3 and 5, both with a sabotage, but they said they kept going. On day 4 you saw them keep going, or a trick." Without that day: "Only one of those can be a trick." |
    | Two caught equally often, twice or more | "You saw both Juno and Otto stop on two days with a sabotage, but they said they kept going. Only one of those can be a trick." |

  - **"Otto looks the most suspicious." only when others are ruled out for certain** and someone who could still be the mole was caught at least twice. It comes after today's sentences: "You saw them stop on days 2 and 3, but they said they kept going." With nobody ruled out, the player it would name is hardly more often the mole than a guess.
  - **It never says who the last one is,** and then no line on either tab says what a sighting means. "You can work out who."
  - The reasoning is `packages/engine/src/certain.ts` and the words are `app/src/words/what-you-know.ts`. Its test tries every possible story behind thousands of games, with 4 to 8 players and both tricks.
- **The table** has a row for each player it could still be: "Kept going" quiet, "Stopped" bold. With fewer than 5 days the name is beside the face, with 5 it's under it.
- **A sighting that isn't what they said** is in a green box under its day, "You saw: stopped", with a small arrow. Boxes that would touch go on the next line. Green lines under the table have only the sightings that a trick could still explain: "Day 2: you saw Pip keep going, or a trick.", or "Day 2: Magda is the mole, or was framed by a trick."
- **Everything you saw has a mark** (`sawMark()`, approved 31 December 2026): a white tick on green when it's what they said, "≠" in a green ring when it isn't, and none if you didn't spy on them that day. It's beside the word for up to 3 days and under "Kept going" from day 4, and before each green line. The rows don't get taller. Sightings that match and ones that don't have a line each. On a phone under 700 high, the table keeps 8 free on the right until day 4, so the last day's mark doesn't touch the edge. **A mark never says that someone lied:** the mole can fake what you see.
- **Can't be the mole** has those who are ruled out, small and dimmed, with any reasons that aren't at the top. *What they said* opens their rows. When nobody can be named it isn't there, and everyone is in the table.

*Your days:* what you did, what you said, with "Lie" under a lie, and whether someone spied on you. Then how many stopped and lied, counting you, and *What you saw*, each with what it's worth: "Can't be the mole", "Not the mole, unless it was a trick", "Could be the mole, unless it was a trick", or "Is the mole, or was framed by a trick". "Really stopped" means that no trick could explain it. Someone you caught on another day gets "Otto kept going, unless it was a trick", on a line of their own (approved 1 January 2027). On day 1 only, "You haven't spied on anyone. Stop one day to spy on someone."
- **"Yes" and "No" under *Spied on you* are true even after a trick. Never add that they saw you keep going:** a False Trail can make that false, and the player isn't told.
- **You added** (approved 31 December 2026) is under *Spied on you*: "80 km" and "of 480", your part of what everyone covered before any loss. Before the vote the last day says "80 km" and "of ?", and under the table "The group's km for day 5 come after the vote.", with the last day's own number. In words: "You added: 80 of 480 km". A screen reader hears "You added 80 of the group's 480 kilometres." With 5 or 7 players the shares can miss the total by a few kilometres, because each is rounded.
- **What others say they saw** is what was said at Table Talk, on the table under the day it was about: "Said they saw Otto stop".

*Suspects* (approved 2 January 2027, the by-player drawing): "Who suspects whom", from the same picks that turned over at the round table, so it is the same for every role. `suspectsTab()` draws it.
- **A row for each player,** you first: their face and name, an arrow, then the face they picked each night, oldest night first. From the next morning, so four nights at most. The last night is the vote.
- **A band joins the same pick** on nights in a row. A dashed square is no pick. On night 1 alone each pick is named too.
- **"Top suspect" under them** has each night's most picked face, shocked, with its number, by the round table's rule: two picks or more. A tie shows every one of them, three or more in small faces, and a dash means nobody agreed.
- **At large text** there is a block for each player, with every night across.
- The name column is wide enough for the longest bot's name beside the arrow.
- A screen reader hears each row as a sentence, "Magda suspected Rufus on night 1, and you on nights 2 and 3.", or "Juno hasn't picked anyone.", and each night as "Night 1. Top suspect: Juno, 2 picks.", "Night 2. Top suspects: you and Magda, 2 picks each." or "Night 3. Nobody agreed."
- Before the first morning: "Who the group suspects will show here each morning." If nobody has picked on any night: "Nobody picked a suspect." A night saved without picks is left out.

**The round table** (approved 1 January 2027; `app/src/screens/table.tsx`). In a quick game it takes the place of *Who the group suspects* on the mornings after nights 1 to 4. The first game has it too.
- **Everyone at one table,** you at the bottom. A card with "?" lies by each player for everyone who picked them.
- **The picks turn over one at a time:** face down for 1 s, 1.5 s for each, and 2.5 s for the last. The picker looks suspicious and their small face moves beside the player they suspect, who looks nervous. Everyone else is dimmed. The line above says "Pip suspects you", or "Jonah still suspects Elif" with "From last night." under it.
- **Then it settles:** a number on everyone suspected, the most suspected looking shocked, and "Magda is the top suspect", "Magda and Pip are the top suspects", "You are the top suspect" or "Nobody agrees yet". Under it, how many suspect you, and "You haven't picked anyone." if you never have. Before the vote, "The vote is tomorrow."
- **A tap anywhere jumps to the end** ("Tap to see them all"), and so does Android's back. Home, *Your notes* and *Continue* come once it has settled, without moving the table.
- **It plays once,** as you arrive. Reopened, or with reduced motion or a screen reader, it's already settled.
- **Large text and screen readers** get a list instead, one sentence a row, in the same order.
- **It's the same for every role,** the mole included: same words, same timing.

*All three:*
- **"a trick" is always a link,** at least 44 high. It opens the explanation in the same panel, with *Back*.
- **At stacked sizes the tables become sentences,** a block for each player or day (`.yw`). The app also does this whenever the table's words would have to shrink by more than 15%.
- On a phone under 700 high the faces are smaller and ruled-out names sit beside their faces. They do with any name over 8 letters too.
- A screen reader hears each square as a sentence, "Otto, day 2, said they kept going. You saw something else: stopped." or "Magda, day 4, said they kept going. You saw the same.", with ", or a trick" where one could explain it. The sentences at the top are one item, and *Can't be the mole* is a heading. It hears each of your days as one: "Day 2. You stopped and said you kept going, a lie. Someone spied on you."
- **The mole gets only what everybody can work out,** with no "or a trick", no meanings and nothing in green after it, because they know. Their own words aren't written yet.

**The hint** (approved 31 December 2026) says who can't be the mole, and why. It's on Sole Suspect and on the Verdict, and *Your notes* starts from it.
- **It uses only what everybody was told:** the Headlines' numbers and what everyone said. So no trick can fool it, it's the same for every role, and it can sit outside a cover.
- The proof: after a sabotage, the two numbers say how many hid that they stopped. If nobody did, everyone who said they kept going really kept going, while the mole stopped.
- **It never names who is left.** With fewer than two others left it says only how many players it could be.
- After the first sabotage it ends "Your notes add what only you know.", for every role and whatever they saw.
- The code is `app/src/words/hint.ts`. Its test tries every possible truth behind thousands of games.

**The mole's tricks** (`molesTricks()`, screen `tricks`; approved 31 December 2026). One explanation, with the same words, pictures and layout in three places.
- **Each trick, from the top:** its name with "Once a game" on the right, its line, then "What happened" and "What a spy sees" directly above their two pictures.
- **Its own page,** straight after the first Headline with a sabotage, once on each phone, for every role and whatever you did. If the last day has the first one, it comes before the Verdict. The phone remembers it apart from the game. *Continue* is what counts as seen, so closing the app on it is safe, and the arrow goes back to the Headline.
- **Inside *Your notes*,** from "a trick".
- **In How to play,** under *Sabotage and tricks*.
- **It explains rules only. Never hint that a trick was used, or which.**
- The pictures are `trickScene()` in `../scenes/scenes.js`. The green edge marks what a spy sees. They stay side by side at every text size, and a screen reader hears each trick as one item. On a phone under 700 high the gaps are smaller, so all of it fits.
- **On Table Talk,** "What's a False Trail?" opens it, when an answer you're offered names a False Trail.

**What else a walking trip or a mole is told,** on a Headline, before the days. None of it is in the app yet, and its place in this view needs a design before Milestone 5:

| Part | Words |
|---|---|
| How the plan went | "Your plan: done in full", and so on. Walking trips only |
| The mole chose a sabotage but kept going | "Your plan: no sabotage", then "You kept going, so the sabotage didn't happen and wasn't used up." With a trick: "You kept going, so the sabotage and False Trail didn't happen and weren't used up." (or "Cover Story"). It takes the place of the row above. If the goal was missed too, show the ordinary cancelled result instead. Quick games show it as well |
| Your Cover Story was used | "Your Cover Story was on, so they saw you keep going." Only on a day someone spied on you |

**What the mole took on the last day** (approved 1 January 2027). A page of its own between the Verdict and the unmasking clip, only after a sabotage that day, in every game, the first one too. Without one, *Cast my vote* leads straight to the clip. Nothing before it says what was taken, and no later page adds a note about it.

- **The picture:** the night with the bridge blown, as tall as on the Headline, with the round Home button and "The last day" as its title. The vote is cast, so there is no arrow back.
- **The orange box,** tilted: "The mole took" and "610 km", or "All 820 km". It doesn't say who.
- **Under it:** "Only 210 of today's 820 km count.", or "None of today's 820 km counts.", and the day's distance as a broken bar, with the piece the mole took in orange. A screen reader hears the sentences, not the bar.
- **The button:** *Continue*, which starts the clip.

**What really happened** (`replay`, `dayCard()`, approved 30 December 2026) is a card for each day, in every case.

- **After a sabotage** the top of the card is orange, with ink text: the day, "All 640 km lost" or "240 of 320 km lost", and "Magda blew up the bridge". The distances are the ones that day's Headline said. The last day had no Headline for them: its were said after the vote, on the page for *What the mole took on the last day*.
- **After a trick,** under a line: "**False Trail:** made it look as if Pip stopped. It fooled Bramble." or "**Cover Story:** made it look as if Magda kept going. It fooled nobody." The mole is never fooled. A False Trail with nobody picked isn't used, so it isn't shown.
- **With no sabotage** the top is plain: the day and "No sabotage".
- **Then a line for everyone who stopped or lied,** in the order of travellers, with their face: "**Otto** spied on **you**", or "**Stan** kept going". Under it, only for a lie, a "Lie" label and what they said: "Said they kept going". Nobody else is listed.
- **"Everyone kept going. Nobody lied."** only when both are true. That can't happen on a day with a sabotage.
- **"Who voted for whom"** has the same lines without a card, the most votes first, with the face of the player voted for: "You, Sam and Otto voted for **Magda**, the mole". If only your vote counted, it's "Your vote" with one line (`replay1`).
- You are "you", and bold. So is whoever a line is about.
- A screen reader hears each line in one go: "Magda spied on Sam. Lie. Said they kept going".

**After a sabotage the Headline is closer together** (30 December 2026), so the new line fits and every face stays above the buttons at 390 points. The picture didn't get smaller.

**The road to Rome bar** (`roadBar`; approved 31 December 2026)

- **Where:** under the title on the day's page, both Headlines, Sole Suspect, the Verdict and What really happened, in a quick game. And on Table Talk. Not on private pages, in full-screen clips, on the map, on the Rome page, on the unmasking, on the round table, on Home or in How to play.
- **Looks:** 16 high, rounded, `on` on `soft`, with a folded map at the right end, in the text's colour: 24 points, or 32 at stacked sizes. The bar ends 8 before it. The full part is the way travelled. It's at least a dot, and never looks full before Rome. The fog and the broken piece stop before the map, so right in front of Rome the break is drawn a little early and the fog lies over the end of the full part. The number above it is right.
- **All of it is one button,** words and bar, 53 high. A tap opens the map: see *The map that opens from the bar* below. While the Headline's clip plays a tap skips, as anywhere. A screen reader hears one button, "520 kilometres left to Rome. 2 days to go", with the hint "Opens the map". On the Headline the lost kilometres are in its label, after "240 kilometres closer today" as an item of its own.
- **Left:** "520 km left to Rome", or "You're in Rome".
- **Right:** "3 days to go". By day today counts too. At night only the days to come do. Nothing on day 5, whose title says it's the last day.
- **From the Last Headline until the vote is over:** "220 km left this morning" and "Today: after the vote". Fog covers the rest of the road. It's one cloud with a flat base and uneven bumps (`barCloud()`, approved 31 December 2026), in one flat colour. It starts 3 after the full part and ends 2 past the bar, and is never narrower than 48: with less room it lies over the end of the full part. That makes 10, 60 and 200 km look the same, and only the number tells them apart. The bar's full and empty parts end 12 inside the cloud, so nothing shows between the bumps. With large text it grows with the bar, 1.35 times. It depends on this morning's distance only, never on the day or a sabotage.
- **On What really happened:** "10 km short of Rome" or "You're in Rome", and "1,530 km lost to the mole" when anything was.
- **Everyone sees the same bar,** apart from their own piece. The full part is drawn only from what a Headline told the whole group. Trying a pace never moves it: that would show a guess as a fact.
- **The broken piece** shows only on that day's own Headline. It's at least 26 wide. If the group reached Rome in spite of the loss, the bar is full and nothing breaks off, because nothing undoes Rome.
- **Your own piece** (`plan`; approved 1 January 2027) goes on from the bar's end, with the same height and rounded end, and "You" under it in 12 points. It's as long as what you'd add of the whole way, changes with the pace and with stopping, and stops at Rome. It's only on a day's own page while you can choose, it never says anything about the others, and with the group in Rome there's none. A screen reader hears after the rest: "You plan to add 60 kilometres today." On day 1 it starts after the bar's round start.

**The Last Headline's buttons:** *Vote now* is the main button (`last`), under *Your notes*. The second *Notes* button is gone since 31 December 2026. Since Table Talk has its screens (1 January 2027), the one main button is *Talk before you vote*, and *Vote now* is on Table Talk. It replaces `last3`, which had *Vote now* second on the Headline.

**How to play** (`howto`, and `howto5` from Milestone 5; approved 30 December 2026)

- **One page, the same for everyone.** Nothing on it depends on your role, your choices or the day. A short card comes first, then topics, all closed at first. They close again when you leave.
- **The words are in `howTo()`** in `screens.js`. Use them exactly. The numbers are for six players: with other group sizes the page still says six, which needs an answer before Milestone 6.
- **From Milestone 5** three parts appear, all about walking trips: the topic *Walking trip: how your steps count*, the last line of *Spying on someone*, and the sentence about real steps in the card. Until then `howto` has eight topics, and its card says that daily steps don't count.
- **The first game,** in a row of its own under the card (approved 1 January 2027): "Play the tutorial", "Learn by playing, with a guide". See *The first game* in section 13.
- **From Home:** a row under the games, "How to play", "All the rules on one page". *Help* in Settings opens it too.
- **During a game:** the question mark. It opens the page with one topic open, its name just under the top bar:

| From | Opens at |
|---|---|
| A quick game's day | *Quick game: your day and your soles* |
| The Headline, the Last Headline | *Reading the Headline* |
| Sole Suspect, The Verdict | *Suspects and the vote* |
| The main screen, Your role | The top, with nothing open |

- *Your turn* in a walking trip opens at the top for now, because soles have no part there. Which topic it should open isn't decided: ask before Milestone 5.
- **The way back:** the arrow, and *Back to the game* during a game, return to the same screen, at the same place, with your choices as you left them. Every cover is closed first.  *Your role* has no page of its own in a quick game: it opens on *Choose a pace* and *Your turn*, and shuts when you leave.
- It's never on the role reveal or in a clip.
- **The app's sample screens don't have any of this yet.** They still show the old words, and no way to How to play. Milestone 2 replaces them.

**Home grows with the game** (decided 30 December 2026). Milestone 2 uses `home2`, with only what works by then. `home` is the full approved screen. What isn't there yet is left out completely: no greyed-out rows and no "coming soon". The code is `homeAt()`.

**With a game running** (`homegame`; approved 31 December 2026), Home starts with *Continue*, "Quick game, day 3 of 5", and under it *New game*, "10 to 15 minutes, no walking". New game asks first, in the phone's own box, so it looks different on an iPhone and on Android:

| Part | Words |
|---|---|
| Title | "Start a new game?" |
| Text | "Your game on day 3 will end. You can't get it back.", or "on the last day" |
| Buttons | "Cancel", which changes nothing, and "New game", red on an iPhone |

It says nothing else about the old game: not who the mole was, and not how it was going. A game that has reached *When are we playing again?* is over, so there it doesn't ask.

**Which role?** (approved 30 December 2026; `app/src/screens/which-role.tsx`). It comes after *Quick game*, *New game* and *Play again*, under the title "Quick game":

| Card | Under it |
|---|---|
| Innocent | "Reach Rome or name the mole" |
| Mole | "Stop them, and don't get named" |
| Surprise me | "Anyone could be the mole, even you." |

One is always chosen: Surprise me at first, then your last choice. *Start* begins the game. The arrow goes back and changes nothing. The tutorial never shows it, and neither does the first game of someone who skips the tutorial: you're innocent in both. Outside *Your role*, nothing ever says which role Surprise me gave you.

**The way Home** (approved 31 December 2026): every page of a quick game that waits for you has one you can see. Pages with an arrow keep it. The others have the house:

| Page | Where |
|---|---|
| Your role, Your errand, Your errand is done, the round table, What really happened | In the top bar, in the arrow's place. On the first *Your role* it comes together with *Continue* |
| Both Headlines, the unmasking, What the mole took on the last day | Round, at the top left of the picture. On the unmasking it's in that page's card colour, #FF9A4F |
| The map that opens a day, Rome early | Round, at the bottom left, 14 above *Continue*, clear of every town |
| Welcome, When are we playing again? | None. *Done* goes Home |

- **Not while a clip plays.** A tap skips the clip first, as before.
- **Going Home never ends or changes the game.** *Continue* comes back to the same page, and its clip doesn't play again.
- The swipe on an iPhone and Android's own Back still work.
- A walking trip has its own way Home, from its main screen. Its Headlines are drawn with the house too, and its other pages are settled before Milestone 5.

| Part of Home | Appears in |
|---|---|
| Quick game, How to play | Milestone 2 |
| Name and shoe | Milestones 2 and 3. In Milestone 4 it moves to Settings |
| Postcards, and your portrait, which opens Settings | Milestone 4 |
| Five-day trip | Milestone 5 |
| Trip with friends | Milestone 6 |

**Name and shoe** (approved 30 December 2026, `myshoe`) is the last row on Home, with the ones you have now under it, such as "Lena, sneaker". It opens *Your shoe* with both filled in. The button says *Save* and goes back to Home. The arrow changes nothing. **It never starts, ends or replaces a game:** a game in progress keeps the name and shoe it started with, and the new ones apply from the next. While a game is in progress, a small line under the name says so: "Your current game keeps your old name and shoe." It's never there without a game, or from Welcome. The link `trustnosole://shoe` does the same once you've played. The first time, from Welcome, the button is *Continue* and starts the first game.

**The six shoes on Home** (approved 30 December 2026, shown in `../home-shoes.html`). They fill the space under the last row, down to the bottom edge, in `home2` and `home`. The code is `crew()`, with its sizes in `screens.css`.

- **The scene** is `place('calais')`, by day or night, along the bottom edge. Its height is 90% of the space, but at least 105% and at most 130% of the screen's width. What doesn't fit goes behind the rows. The whole page takes the scene's sky colour, #CDB6F5 by day and #2A0B35 by night, in place of `bg`.
- **The shoes**, left to right: Bramble, Pip and Magda at the back, then Rufus, Otto and Juno in front, overlapping them. All are the same size and in the `neutral` mood. Always these six, whoever is playing.
- **The space left under the rows decides the layout.** Text size and new rows change it by themselves:

| Space left | What shows |
|---|---|
| Over 230 | Two rows of three. Each shoe is 48% of the screen's width, or 56% of the space if that's smaller. The back row stands about half a shoe higher |
| Over 75, up to 230 | One row on the road: Rufus, Bramble, Otto, Pip, Juno, Magda. Each is 20% of the width, or 88% of the space if that's smaller |
| 75 or less | No scene and no shoes, only the sky colour, with at least 26 under the last row |

- On a normal phone that means two rows of three in Milestones 2 and 4, then one row from Milestone 5. **The rows of buttons always come first:** the picture never squeezes one or makes the page scroll.
- **Only decoration.** It can't be tapped, and screen readers skip it.
- **Nothing moves,** so Reduce Motion looks the same. Nothing about it depends on a role or on the last game.

**The bot's message on Home** (`home`) is left off until Milestone 3, when bots remember the last game. Nothing takes its place: the games move up. From then it shows only when there is a last game to refer to, with clearer words, such as "You framed me last time. I'm not sitting next to you." The final words get approved in Milestone 3. Decided on 30 December 2026.

**After reaching Rome early,** later Headlines say "You're in Rome" where the kilometres to Rome, or "Did you make it?", would be (**G23**). In the last clip it fades in at the same moment. On the bar the same words come with no fog and no days to go, because nothing undoes reaching Rome. On the Last Headline the question's place says them, so the bar there has no words.

**The distance left always says "left to Rome"** (30 December 2026), except on the bar and the map it opens, which also say "left this morning" and "short of Rome": on the main screen, the map, the last clip and a postcard, as in the Headline.

**The number on the main screen and map is last Headline's.** The picture and the marker may move on during the day. The number doesn't.

**The map that opens a new day** (`newday1`, `newday`, `newdaystay`, `newdayfog`, `newdayrome`; approved 30 December 2026, and `newday1` on 31 December) is a page of its own, every day of a quick game, just before the day's page. Its buttons are *Continue* and the round house, and both work during the movement too.
- **Day 1** (`newday1`) says where the trip is going, before anyone has moved. Its marker holds everyone's shoe, 4 to 8 of them in two rows, you first (`crewMarker()`). The point and the right edge stay where one shoe has them. The title is 21 and the distance 27, the other way round from later days. Nothing moves, with or without reduced motion. No bot has its antenna here. The words also go above the map when they would touch the shoes, which only a 360-wide phone with text 1.2 times larger needed. A screen reader hears "Reach Rome together", "1,800 km in 5 days" and the line.
- **From day 2 the marker holds your own shoe.** It moves from where the group was yesterday to where it is now. The road behind it turns white, each town it reaches does too, and Rome wakes up when it gets there.
- **It shows only what everyone knows,** so it's the same for every role.
- **The movement plays once,** when the page first opens. Coming back to the app shows the final place.

| Part | Words |
|---|---|
| Day 1 | "Reach Rome together", "1,800 km", "in 5 days", then "The mole wants the trip to fail". True for the mole too, because it never says "you" |
| Title | "Day 2 of 5", or "Last day" |
| Distance | "1,120 km", then "left to Rome". In Rome: "You're in Rome" |
| Line, on most days | "Next town: Lyon" |
| Line, when the group didn't move | "No closer than yesterday" |
| Line, on the last day | "Fog hides the road ahead", and fog covers the road, even when the group didn't move |
| Line, in Rome | "Name the mole too, and it's a perfect win". On the last day too, and then without fog |

- **Pisa and Rome stand on the boot** (approved 31 December 2026). The Colosseum is on the toe, with "Rome" on the sea beside it. Pisa's tower is on the leg, without its house on this map only, and its name is white, as Milan's is. The leg is slimmer. The road and its towns didn't move. One change to `romeMap()` does every map.
- A screen reader hears the final distance and the line under it, never the numbers on the way.
- **At stacked sizes, and on a phone under 350 wide,** the words are a full-width card above the map. On the map they would cover the marker. The page scrolls if it doesn't fit.

**The map that opens from the bar** (`barMap()`, screens `barmap`, `barmapnight`, `barmapfog`, `barmaprome` and `barmapend`; approved 31 December 2026) opens on every page that has the bar, over the page. The page stays as it was: choices, typed words and how far it was scrolled.

- **It says no more than the bar,** because it's made from the bar. It's the same for every role, and shows no distance that a Headline hasn't told yet. From the Last Headline until the vote is over it stays at that morning's place, in fog, whether or not the mole struck.
- **Close:** a round cross, 44, at the top left, in the main button's colours. There's no *Continue*. Android's own back closes only the map. On an iPhone the swipe from the edge waits until it's closed. Leaving the app keeps it open. The page comes back scrolled where it was: an iPhone counts a tap near the top as "scroll up", so the page doesn't listen for that while the map is open.
- **The marker holds your own shoe** and stands still. No kilometres lost are drawn, so there's no orange.
- **The card** at the top right is `bg` at night, because `card` is almost the colour of the land behind it. By day, and at stacked sizes, it's `card`.
- **At stacked sizes, and on a phone under 350 wide,** the cross and the card share a row above the map.
- **No white coast** at the top left, beside the cross. The maps that open a day keep it.
- **An open green panel** shuts first, on the same tap, and is still shut afterwards. Where a panel lies over the bar, the tap is the panel's. While a finger holds a panel open, the bar does nothing.
- **A screen reader** starts at the title, then hears "520 kilometres left to Rome" and the line. *Close* is one step before the title, because phones read from the top left. The drawing is skipped and the page can't be reached. The two-finger gesture closes it too. Then it goes back to the bar.

| When | Title | Distance | Line |
|---|---|---|---|
| Days 1 to 4, by day and at night | "Day 4 of 5" | "520 km", "left to Rome" | "Next town: Pisa", also after a day without progress |
| The last morning | "Last day" | "200 km", "left to Rome" | "Fog hides the road ahead", with fog |
| From the Last Headline until the vote is over | "Last day" | "200 km", "left this morning" | "Today: after the vote", with fog |
| In Rome early | "Day 4 of 5" or "Last day" | "You're in Rome" | "Name the mole too, and it's a perfect win" |
| What really happened | "Last day" | "10 km", "short of Rome", or "You're in Rome" | "1,530 km lost to the mole". Nothing if nothing was lost |

**Shoes.** No two travellers in a trip share one. Bots are picked at random from what is left, and the order of travellers is you, then the bots at random, fixed for the whole game (**G24**). A bot with the player's own name is left out, whatever the capitals and the spaces around it. Names are 10 characters at most. What a person sees when another *person* took their shoe needs a design before Milestone 6.

**Postcards** are earned at a Headline, after any loss is taken off, for each town the group has reached. One for each town and trip, in quick games too (**G17**). Every traveller is in the picture, always.

## 13. A quick game, screen by screen

Screen ids from `screens.json`. Words that differ in a quick game are in Stage 1, flows `a` and `b`.

1. **First game ever:** `welcome` → `shoe` → role reveal → `role` → the guided first game, in *The first game* below.
2. **After that:** `home2` (`home` later) → `rolepick` → role reveal → `role` → `mybag`, only if you're the mole → day 1.
3. **Days 1 to 4:** `newday1` on day 1, after `role` or `mybag` → `energy`, with Your notes and Your role → `turn` (not after Slow) → lacing clip → Headline clip → `headline` → `tricks`, once on each phone, after the first sabotage → `errand` on day 1, or `finished` if your errand just finished → `suspect` → `talk` (Milestone 3) → the round table → `finished` if the morning finished your errand → next day, which opens with `newday`, or `newdaystay` if the group didn't move, or `newdayrome` in Rome.
4. **Day 5:** `newdayfog`, or `newdayrome` in Rome → `energy` → `turn` → Last Headline clip → `last`, with Your notes → `verdict` → what the mole took on the last day, only after a sabotage that day → unmasking clip → `unmask` → `replay` → `again`, with the buttons from Stage 1 `a20`.
   With Table Talk it's `last` → `talk`, the last night → `verdict`. The Verdict's arrow goes back to `talk`.
5. **How to play:** `howto` opens from Home and from the question mark on any of these screens that has one, and goes back to the same place.
6. **Reaching Rome early:** `early` comes after that night's Headline.

Playing alone and innocent, `verdict1`, `unmask1` and `replay1` take the place of `verdict`, `unmask` and `replay`. `votes` ("4 of 6 have voted") is skipped, because bots vote at once.

**Milestone 1's sample screens** should be `day`, `turn`, `headline` and `role`, each by day and by night. Between them they use the type, nearly every component, a landscape, a cover and the characters.

### The first game

Approved on 1 January 2027, as a tutorial with the pages of a real game. It replaces the earlier first game, which showed one new thing a day; the `first…` screens listed here are pictures of that one and are no longer built. It also replaces Stage 1 `a4` to `a20`, and the rule about picking Otto's or Juno's shoe (**G25**): the script's five parts are dealt to the five bots by chance. GAMEPLAY.md, section 12, has the script. You're always innocent, and your choices are real.

**The pages** are those of a quick game: *Your role*, the errand, the day's page with *Your role* and *Your notes* with its tabs, both Headlines, Table Talk, Sole Suspect, the round table each morning, the last day and the Verdict. There are no tricks.

**The guides** darken the page but for one part, which works for real. *Back* and *Home* stay lit. The words are the same for everyone and name nobody. Each shows once. *Next* finishes it, or, for the two questions, the answer. It comes half a second after the page, and with reduced motion it comes at once and the page jumps to it.

| When | Lit | The words |
|---|---|---|
| The day's page, first | How far you go | **Choose how far you go today.** Going faster uses more soles. Make them last all 5 days. |
| Then | What you'll do | **Stop to spy on a player, or keep going.** If you stop, you see if they stopped too, but you travel less. |
| Then | What you'll tell everyone | **Tonight everyone says if they stopped or kept going.** Anyone can lie, even you. Tap what you'll say. |
| The first Headline | How many stopped and lied | **These numbers are always true.** What the players say below might not be. |
| The first Table Talk | The first lines | **Here the players talk about the day.** Any of them can lie. You can say something too, or just listen. |
| The first Headline once you've spied | *Your notes* | **What you found out by spying is in here.** Nobody else sees it. Tap twice to open. |
| *Your notes* left open | Its tabs, and it doesn't shut by itself | **Everything so far is kept here.** What everyone said, your own days, and who the group suspects. |
| The first sabotage | The orange box | **The mole had to stop to do this.** But innocent players stop too, so anyone who stopped is only a suspect. |

A game of the earlier first game, saved before this, carries on with the full pages and no guides or round table.

**Around it** (approved 1 January 2027):

The app calls it **the tutorial** (approved 1 January 2027).

| Where | What |
|---|---|
| `tutorialchoice`, after *Your shoe* and before your role, only on a phone that never started a game | "Is this your first game?", "Learn by playing, with a guide to help you.", *Play the tutorial*, *Skip the tutorial*, and under them "You can play it later from How to play." Both buttons start a game. Closing the app on it opens it again, and someone who already has the app is never asked |
| Home, while it's on (`firsthome`) | "Tutorial, day 2 of 5" under *Continue*. *New game* leaves it for an ordinary one, and asks first, as ever |
| *How to play*, under the first card | "Play the tutorial", "Learn by playing, with a guide". Absent until you have a name and shoe |
| The last page (`firstagain`) | "Next time the mole also has tricks. What you see when you spy won't always be true.", under the title, after every first game. *Play again* starts an ordinary game |

With a game on, the row in *How to play* asks first, in the phone's own box: "Start the tutorial?", "Your game on day 3 will end. You can't get it back.", with "Keep playing" and "Start", red on an iPhone. Without one, or once the game has reached *When are we playing again?*, it starts at once.

## 14. Moving it to React Native

Recommendations. The architecture review has the final say, and none of this has been run in React Native.

| In the design | In the app |
|---|---|
| `shoe`, `place`, `romeMap` return SVG text | The same numbers as `react-native-svg` components. `parts()` already returns separate parts for each shoe |
| Moods are only numbers (`MOOD`, `REST`, each shoe's `moods`) | Animate between them. Merge in this order: `REST`, shoe's `rest`, `MOOD[mood]`, shoe's `moods[mood]` |
| `var(--…)` inside SVG | Pass colours as props. The library reads CSS variables only through its separate CSS package |
| `cqh`, `cqw`, `:has()` | Work out from screen size and state |
| Orange rays (`repeating-conic-gradient`) | 36 drawn wedges |
| Night wipe (`clip-path: inset`) | A clipped view that grows downwards |
| White lettering with an outline on the Pisa card (`paint-order`) | Not confirmed in `react-native-svg`. Draw the outline first, then the letters, or export the card as a picture |
| Laces in the slip clip (`vector-effect`) | Supported by `react-native-svg` |
| Prints use a clip shape with an id | Give every copy its own id |
| Shoe turning over | `perspective: 1000`, `rotateY`, back face hidden |

**Try first, on real phones, in Milestone 1:** Rufus walking, his six reactions, and the unmasking of one shoe. If it's slow, simplify the drawings or try Skia.

## 15. Not proven

On a real iPhone, only the three clips in [the drawing test](../../docs/drawing-test.md), the role reveal, the app switcher and the opening splash have been checked. Still not proven: speed on a real Android phone, sound and vibration, VoiceOver and TalkBack, text sizes in the real app, background steps, the 75-second day, and whether people learn secrets by watching. Everything else was checked by AI, on simulated phones or in a browser.
