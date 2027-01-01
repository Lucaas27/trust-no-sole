# Trust No Sole: roadmap

*Approved 29 December 2026, including all amendments. See also [PRODUCT.md](PRODUCT.md), [GAMEPLAY.md](GAMEPLAY.md) and [DESIGN-APPROACH.md](DESIGN-APPROACH.md).*

From an empty folder to an external beta, in steps that each leave something you can play. This is not a backlog, and it has no dates.

**Labels** are explained in PRODUCT.md. Everything here is approved unless it says otherwise.

## Where we're starting from

- The documents and the design are approved. Milestone 1 is built: the app shell, automatic checks, the drawing test and four sample screens.
- Built directly with Claude Code on a Mac.
- React Native, Expo and TypeScript, for iPhone and Android.
- Cloudflare preferred for the backend, from Milestone 6.
- No throwaway web prototype. The first playable version is accelerated solo, inside the real app.

## The order, and why

1. **Visual foundations come first,** as part of Milestone 1. Every later screen starts from the design approved in the design phase, so nothing has to be restyled.
2. **Engine, simple bots and screens arrive together,** so you can play much sooner. Bots improve fastest once there's a real game to play.
3. **Real movement and five-day solo come before multiplayer.** They can run entirely on the phone, so the full game can be lived with for a week before any server is built. Multiplayer is the most expensive part.
4. **Polish is part of every milestone.** You can't judge whether a reveal is exciting if it isn't polished yet.
5. **Privacy, dropouts and accessibility get their own step** before strangers play.

**The risk of building solo first.** Solo can prove the rules, the look and the bots. It can't prove that lying to your friends is fun, which is the heart of the idea. We'd first learn that in Milestone 6, unless the optional WhatsApp game runs earlier.

## How this fits build-app

The work follows a nine-step way of building apps, called `build-app`. Progress is kept in [docs/build-app.md](docs/build-app.md).

| build-app step | Here |
|---|---|
| 1. Spec | Done: the three approved documents. The repository is public, decided on 30 December 2026 |
| 2. Data | Not needed. No outside data, only the phone's own movement |
| 3. Look | Done, 29 December 2026: the design phase, in DESIGN-APPROACH.md |
| 4. Accounts and secrets | Includes creating the App Store record |
| 5. Foundation | Done, 30 December 2026: Milestone 1. No server yet, since solo runs on the phone |
| 6. First feature | Done, 30 December 2026: Milestone 2 |
| 7. More features | Milestone 3, and most of Milestone 4 |
| 8. Review and ship | The end of Milestone 4: a full review, then the first TestFlight build |
| 9. Wrap up | Straight after that. The app then counts as "live" |
| The change loop | Milestones 5 and 6, each treated as a **large** change: update the spec, mock up, approve, build. Milestone 6 adds the server, with a test server from the start |
| Before strangers use it | Milestone 7, before the external beta |

## Before any code

| Step | Done when |
|---|---|
| **Approve these documents** | Done, 29 December 2026 |
| **Visual design** | Done, 29 December 2026. The steps in DESIGN-APPROACH.md are done: type, colours, main components, character direction and navigation are agreed, along with the main screens: role reveal, map, turn, Choose a pace, Headline, Table Talk, Verdict and unmasking |
| **Architecture review** | Done, 30 December 2026: [docs/architecture.md](docs/architecture.md) answers the questions below |

### Developer accounts

| Account | Needed |
|---|---|
| **Apple Developer Program** | For TestFlight and the App Store record |
| **Google Play** | From Milestone 6. Until then, Android builds are installed by cable. Nobody gets one until the app has passed [its tests](docs/drawing-test.md) on a real Android phone. If a new personal account is needed, start it early in Milestone 6, because the testing rule below takes at least two weeks |

### For the architecture review

These are options to evaluate, not decisions:

- **App:** Expo Router, development builds, EAS Build and deployment (has a paid tier, so compare it with free builds on a Mac or GitHub), Reanimated, and Skia for the richest visuals.
- **Movement:** Apple HealthKit and Android Health Connect.
- **Backend:** Cloudflare Workers, D1, Durable Objects and R2.
- **Across both:** sign-in, multiplayer sync, push notifications and offline play.

Four questions matter most:

1. Can the same game rules run on the phone for solo and on the server for multiplayer?
2. How do we make sure nobody's phone ever receives who the mole is?
3. How reliably can each platform report movement before the Headline?
4. Can an unlimited free beta stay inside the free limits?

Prefer well-maintained tools that suit Expo, and as few as possible.

**Project rules, permanent:** no Rive. Avoid paid third-party services wherever reasonably possible, and put free, open-source and native solutions first. The review names the cost of every option, free limits included. Any additional cost needs the project owner's approval first. Artwork is made by Claude only, drawn in code, with no other image generator.

## Milestones

### 1. Foundation

*Done, 30 December 2026.*

**Objective:** a small app that runs on both kinds of phone and already looks like Trust No Sole.

- **You'll see:** the app opens on an iPhone and on a simulated Android phone. You can move between a few sample screens, by day and by night, with a character on them.
- **Visual foundations:** type, colours, the main buttons and cards, navigation, and the direction for the characters, all taken from the approved design.
- **Done when:** a small change can go from a Mac to an iPhone and to a simulated Android phone, the drawing test passes on a real iPhone, basic checks run automatically, and the project owner agrees the sample screens match the approved look.
- **Not yet:** a server, player accounts, finished artwork, or components no screen needs yet.

### 2. First complete game

**Objective:** play a whole accelerated game from role reveal to unmasking, using the visual foundations, with simple artwork. Approved to start on 30 December 2026, and in progress.

- **You'll see:** five days in 10 to 15 minutes as an innocent, against five simple bots. The seven soles always show what a choice uses and what it leaves.
- **Includes:**
  - **Notes:** the facts from each Headline, and what everyone claimed.
  - **Home** with only the quick game, How to play and *Name and shoe*, decided on 30 December 2026. Each other part appears in the milestone that makes it work.
  - **How to play:** the rules on one screen, opened from Home and during a game. It's the same page for everyone. *Approved on 30 December 2026: [design/how-to-play.html](design/how-to-play.html).*
- **Done when:** all the rules in GAMEPLAY.md for this format work, and you can finish without help. Behind the scenes, an automatic check replays the test data for all three example games and gets exactly the same results.
- **Not yet:** Table Talk, which stays hidden until Milestone 3, clever bots, playing as the mole yourself, or final artwork.

### 3. Bots worth playing against

**Objective:** make the characters feel alive.

- **You'll see:** Table Talk for the first time, with the cast remembering, lying, accusing and defending through it, and pulling faces at each other. You can play as the mole.
- **Includes:** a bot's message on Home about your last game, left off until now. It shows only when there is a last game to refer to. Its final words get approved in this milestone.
- **Done when:**
  - Bots pass the fairness test: changing hidden facts never changes what they do.
  - Thousands of automatic games show no strategy that always wins.
  - You can tell the characters apart by how they play, with their names hidden.
- **Not yet:** AI-written dialogue.

### 4. Accelerated solo, ready to share

**Objective:** something you'd proudly hand to a friend.

- **You'll see:** the guided first game (moved into Milestone 3 on 1 January 2027), finished artwork and animation for the main moments, sound, postcards and an instant rematch.
- **Includes:** Postcards and Settings on Home. *Name and shoe* moves from Home to Settings.
- **Done when:** five to ten people have played it without your help.
- **Also check on real phones:** press and hold, private panels, larger text and a small screen. Stage 1 tested these in a browser only.

> **Decision point 1.** Do people start another game without being asked? If not, fix this before going further. Nothing later will rescue it.

### 5. Real movement and five-day solo

**Objective:** make everyday movement drive the game.

- **You'll see:** your steps moving the map, personal goals, the extra mile, the nightly Headline and notifications.
- **Outstanding checks, in this order:**
  1. **On real phones, first thing:** does an iPhone and an Android phone report steps while the app is closed and the phone is locked? Planning ahead depends on it.
  2. **Daily engagement:** time what a day really needs. The target is two minutes at most. The estimate of 75 seconds is only from words and taps. Also count how many days people open the app without being reminded.
- **Done when:** both checks above are done, five-day games have been finished on both kinds of phone, at least three in all and by at least two people, movement arrives reliably, and step counts demonstrably never leave the device.
- **Includes:** wheelchair pushes and active minutes, rest days, and pausing. Home gets its *Five-day trip* row.
- **Open question:** how can someone who can't walk, or whose phone can't measure it, join a walking trip fairly, without letting people add anything they like? Since 30 December 2026 only measured movement counts.
- **How to play:** show the topic that explains how your real steps count in a walking trip, the line about walking trips in *Spying on someone*, and the sentence about real steps in the card at the top. Showing them from this milestone was decided on 30 December 2026. *Its words were approved the same day: [design/how-to-play.html](design/how-to-play.html).*

> **Decision point 2.** Did anyone go for a walk *because of the game*? Is five days with bots enjoyable, or is accelerated the better solo game?

**Optional, no code:** a five-day game over WhatsApp with five or six friends, run by hand. It's the cheapest way to find out whether friends enjoy lying to each other. Nothing waits for it, and skipping it is fine.

### 6. Friends and mixed games

**Objective:** play with real people, with bots in the empty seats.

- **You'll see:** an invitation link, a lobby, and a five-day game with a friend and four bots.
- **Home** gets its *Trip with friends* row, which completes the approved screen.
- **Done when:** one mixed game and one all-human game have finished across iPhone and Android, nobody's phone could reveal the mole, and a dropout didn't ruin a game.
- **Includes:** opting out of being the mole, autopilot, and sharing Table Talk and reactions between phones. The autopilot example in GAMEPLAY.md becomes an automatic check too.

> **Decision point 3.** Did a group ask to play again?

### 7. Ready for strangers

**Objective:** make it safe and dependable for people you don't know.

- **You'll see:** few new features, and fewer rough edges.
- **Done when:**
  - Privacy, health data and age rules have been reviewed.
  - People can delete their account and data.
  - It works with larger text, a screen reader and reduced motion.
  - The whole app works in Brazilian Portuguese as well as English. A fluent speaker has checked it, jokes and headlines included, and longer words fit every screen.
  - Poor signal and phone changes don't lose a game.
  - Security has been reviewed, and we can measure the numbers in PRODUCT.md.

### 8. External beta

**Objective:** find out whether people come back.

- **You'll see:** real groups playing for free, without limits.
- **Approach:** start with a few groups, fix what hurts, then widen.
- **Done when:** the five beta questions in PRODUCT.md have honest answers.

> **Decision point 4.** Launch, change or stop?

**Two store rules to plan for**

- **Google Play:** a new personal developer account needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465) before it can release publicly. Start finding Android testers during Milestone 6.
- **TestFlight:** [up to 10,000 external testers](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers), Apple reviews the first build, and builds expire after 90 days.

## Working rules

- Every milestone ends with something you can hold and play.
- New screens use the approved visual foundations from the start. Artwork and animation improve in every milestone, not at the end.
- The rules live in GAMEPLAY.md. If the game and the document disagree, we fix one of them the same day.
- Balance numbers are easy to change without rebuilding screens, and each way of playing has its own.
- Balance stays provisional until real people have played that way of playing.
- No payment code before the beta ends.
- Nothing is built for a feature we haven't reached.

## Biggest risks

| Risk | How we find out early |
|---|---|
| Bots feel mechanical | Milestone 3, then strangers at Milestone 4 |
| Five days with only bots drags | Milestone 5, measured separately from accelerated |
| Movement data arrives late or not at all. A plan only works if the phone reports your goal while the app is closed | Tested on both kinds of phone early in Milestone 5. If it isn't reliable, the optional reminder also asks you to open the app |
| A day asks for more than two minutes | Timed with players in Milestone 5, and again with groups in Milestone 6 |
| Lying to friends isn't as fun as we think | Milestone 6, or sooner with the optional WhatsApp game |
| Animation ambitions slow everything down | Milestone 4 polishes only the main moments |
| Groups lose people halfway | Milestone 6, then the beta |
