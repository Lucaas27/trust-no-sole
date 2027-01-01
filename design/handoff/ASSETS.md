# Assets for Milestones 1 to 4

*Made from assets.json by make.mjs. 46 entries: 5 finished, 32 need converting, 6 still to draw, 3 still to write.*

"Needs converting" means the artwork is approved and only its format changes. M is the milestone that first needs it. Paths are inside `design/`.

## Fonts

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Dela Gothic One Regular | 2.5 MB, mostly Japanese | Needs converting | 1 | Google Fonts, Dela Gothic Project Authors | SIL Open Font License 1.1, checked at source | Keep only Latin and Latin Extended, so accents still work. No reserved font name, so the cut-down file may keep its name. Put the licence text in the app |
| Figtree 500, 600, 700, 800 | 63 KB for all weights in one file | Needs converting | 1 | Google Fonts, Figtree Project Authors | SIL Open Font License 1.1, checked at source | Use four fixed weights if the one-file version misbehaves on either phone. Put the licence text in the app |

## Characters

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Eight shoes: Bramble, Pip, Otto, Magda, Rufus, Juno, Stan, Duchess | 240 × 240 vector each | Needs converting | 1 | Claude, characters/cast.js | Ours | Resting face and six reactions each: 56 poses from numbers, not 56 drawings. Milestone 1 needs Rufus only, Milestone 2 all eight |
| Portrait framing for each shoe | Square crop | Finished | 1 | Claude, crop in characters/cast.js | Ours | On #AE92E6, corners 24% |
| Eight walks | Movement values | Needs converting | 1 | Claude, characters/motion.css | Ours | Milestone 1 needs Rufus only |
| Eight unmaskings | 288 × 356 vector | Needs converting | 2 | Claude, characters/mole.js | Ours | The same mole in each shoe |
| The mole, full figure | 240 × 240 vector | Finished | 4 | Claude, characters/mole.js | Ours | No approved app screen uses it. Kept for later |
| Two role soles, innocent and mole | 220 × 440 vector | Needs converting | 2 | Claude, characters/soles.js | Ours |  |
| Eight sole prints | 220 × 440 vector | Needs converting | 2 | Claude, characters/soles.js | Ours | Choose a pace uses Rufus's. Postcard backs use all of them |

## Brand

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Logo | Vector, no font | Needs converting | 1 | Claude, brand/brand.js | Ours | Ink by day, white by night, tan sole |
| App icon for iPhone: mole | 1024 × 1024 PNG: light, dark, tinted | Needs converting | 1 | Claude, iconMole in brand/brand.js | Ours | Export only |
| App icon for Android: mole | 432 × 432: front, back and single-colour layers | Needs converting | 1 | Claude, iconMole in brand/brand.js | Ours | Split shoe and mole from the background. Keep the art inside the middle 264 circle |
| Opening splash | One picture, day colours | Finished | 1 | Claude, logo() in brand/brand.js | Ours | Approved 30 December 2026: the day logo on #CDB6F5. 230 wide on iPhone, 168 on Android, whose circle of 192 would cut it. In app/assets/splash.png |

## Places

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Six landscapes: Calais, Paris, Lyon, Milan, Pisa, Rome | 400 × 420 vector, day and night | Needs converting | 1 | Claude, place() in scenes/scenes.js | Ours | Milestone 1 needs one only, Milestone 2 all six |
| Fog | Vector layer, day and night | Needs converting | 2 | Claude, fogBank() in scenes/scenes.js | Ours |  |
| The laced bridge, whole and blown up | 400 × 262 vector, day and night | Needs converting | 1 | Claude, bridge() in scenes/scenes.js | Ours | Keep posts, planks, laces and blast separate, so the clip can move them |
| Map to Rome | 372 × 792 vector, day, night and fog | Needs converting | 2 | Claude, romeMap() in scenes/scenes.js | Ours | Town distances are game values, not real ones: see RULES.md |

## Postcards

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Pisa, front | 600 × 400 vector | Needs converting | 4 | Claude, cardPisa() in scenes/scenes.js | Ours | Lettering has to become outlines |
| Card back | Built from parts, 3 : 2 | Needs converting | 4 | Claude, cardBack() in scenes/scenes.js | Ours | The sample is signed by Duchess, who isn't on that trip: see RULES.md |
| Calais | 600 × 400 | **Still to draw** | 4 | - | - | At the standard of Pisa: one place, one joke about shoes, the whole group |
| Paris | 600 × 400 | **Still to draw** | 4 | - | - | As above |
| Lyon | 600 × 400 | **Still to draw** | 4 | - | - | As above |
| Milan | 600 × 400 | **Still to draw** | 4 | - | - | As above |
| Rome | 600 × 400 | **Still to draw** | 4 | - | - | As above. The one people will share most |
| Six small town cards | 330 × 226 crop | Needs converting | 4 | Claude, townCard() in scenes/scenes.js | Ours | Used in the collection |
| Result to share | 1080 × 1350, suggested | **Still to draw** | 4 | - | - | Play again has a Share button with nothing behind it. It must show only what's public after the reveal |

## Small parts

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Back, cross, arrow, map, tick | 24 × 24 vector | Needs converting | 1 | Claude, screens/screens.js | Ours |  |
| Bot antenna | 3 and 7 points | Finished | 1 | Claude, .pt.bot in screens/screens.css | Ours | Two plain shapes |
| Sole on the green covers | 220 × 440 vector, drawn small | Needs converting | 1 | Claude, screens/screens.js | Ours |  |
| Orange rays | 36 wedges | Needs converting | 2 | Claude, .rays in screens/screens.css | Ours |  |
| Laces, eyelets, bow and hiding places | Vector, in the clip | Needs converting | 2 | Claude, slip in screens/moments.js | Ours |  |

## Clips

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Role reveal, 7.8 s | Code and cues | Needs converting | 2 | Claude, screens/moments.js | Ours | Simple in Milestone 2, finished in 4. Needs the waiting part added |
| Headline, 9.0 s | Code and cues | Needs converting | 2 | Claude, screens/moments.js | Ours | Plus the Last Headline and first Headline described in the build notes |
| Slipping away, 3.6 s | Code and cues | Needs converting | 2 | Claude, screens/moments.js | Ours |  |
| Unmasking, 13.4 s | Code and cues | Needs converting | 2 | Claude, screens/moments.js | Ours |  |

## Sounds

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Role reveal | 10.3 s WAV, 0.9 MB | Needs converting | 4 | Claude, made in code, sound/sound.js | Ours, no samples | Split in four: the opening, one hold tick, turning over, turning back. The clip waits for a finger, so one long file can't fit |
| Headline, sabotage | 11.5 s WAV, 1.0 MB | Needs converting | 4 | Claude, made in code, sound/headline.wav | Ours, no samples | Compress. Also for a Last Headline with a sabotage |
| Headline, quiet day | 11.5 s WAV, 1.0 MB | Needs converting | 4 | Claude, made in code, sound/headline-quiet.wav | Ours, no samples | Compress. Also for a quiet Last Headline. Days 1 to 3 of the first game need their own versions, without what isn't on the page yet |
| Slipping away | 6.1 s WAV, 0.5 MB | Needs converting | 4 | Claude, made in code, sound/slip.wav | Ours, no samples | Compress |
| Unmasking, Rome reached | 15.9 s WAV, 1.4 MB | Needs converting | 4 | Claude, made in code, sound/unmask.wav | Ours, no samples | Compress |
| Unmasking, fell short | 15.9 s WAV, 1.4 MB | Needs converting | 4 | Claude, made in code, sound/unmask-short.wav | Ours, no samples | Compress |
| One tick, for the short versions | Under 0.1 s | Needs converting | 4 | Claude, tick in sound/sound.js | Ours, no samples | Recipe exists. Never exported by itself |

## Words

| Asset | Size | Status | M | From | Licence | Notes |
|---|---|---|---|---|---|---|
| Screen words, including the guided first game | Text | Finished | 2 | Claude, stage-1/screens.js and screens/screens.js | Ours | The endings are in the build notes. Some are new |
| Bot lines for Table Talk | Text, for eight characters | **Still to write** | 3 | - | - | The approved screens show examples |
| Postcard lines | Text, six towns by eight characters | **Still to write** | 4 | - | - | One example exists: "It leans. I do not." |
| Character memories between games | Text | **Still to write** | 3 | - | - | GAMEPLAY.md has examples |

**Font sources:** [Dela Gothic One licence](https://github.com/google/fonts/blob/main/ofl/delagothicone/OFL.txt), [Figtree licence](https://github.com/google/fonts/blob/main/ofl/figtree/OFL.txt), read on 29 December 2026. Both allow use inside an app for free. The copyright line and licence text must come with the app.
