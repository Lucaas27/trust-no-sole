# Trust No Sole: how to build it

*Architecture plan, 29 December 2026, updated 30 December. The public repository and the start of Milestone 1 were approved on 30 December 2026. The rest is recommended and follows the project rules. Milestone 1 is built, and its drawing and app switcher tests passed on a real iPhone. The rules, simple bots, quick game and clips for Milestone 2 are built too. It answers "For the architecture review" in [ROADMAP.md](../ROADMAP.md).*

## Summary

**One set of game rules, written once, runs in two places.** For solo it runs on the phone, with no server at all. For games with friends it runs on a small Cloudflare server, which keeps the secrets and sends each phone only what that player may see.

| The four questions | Answer |
|---|---|
| Same rules on phone and server? | **Yes.** Both run TypeScript. The rules become a separate package that knows nothing about screens, clocks or the internet |
| Can we keep the mole secret? | **Yes with friends:** other phones never receive it. **In solo, only from view:** with no server, the answer has to be stored on your phone. The app never shows or logs it, but an expert could dig it out of their own phone |
| Will movement arrive before the Headline? | **Usually, not always.** Neither Apple nor Google promises it while the app is closed. **Solo doesn't depend on it:** the app can look back at your steps when you open it. **Games with friends do** |
| Can the beta stay inside the free limits? | **Probably, if the server is lean.** Limits are counted per account, so the game should have a free Cloudflare account of its own. Solo uses no server, so unlimited solo costs nothing |

**Extra cost through Milestone 5: none,** beyond membership of the Apple Developer Program. The public repository, its builds and EAS Update cost nothing. Later costs are optional or need approval first: Google Play ($25 once), a web address (yearly), and Cloudflare's paid plan (from $5 a month) if the beta outgrows the free one.

### Decisions

"Approval" always means the project owner's.

| # | Decision | Where it stands | Needed by |
|---|---|---|---|
| 1 | Start Milestone 1 with this plan | **Approved** on 30 December 2026 | Done |
| 2 | Public or private repository | **Public,** decided on 30 December 2026. [The rules for it](#the-public-repository) | Done |
| 3 | Which Android phone to test on | **Open.** Any phone with Android 14 or newer, ideally not the fastest. Milestone 1 finishes without one | Before anyone gets an Android build, and by the movement test in Milestone 5 |
| 4 | In solo, count steps taken before the Headline even if the app is opened later | **Recommended:** yes. The current rule can be read either way | Milestone 5 |
| 5 | A free Cloudflare account for this game alone | **Recommended:** yes | Milestone 6 |
| 6 | A web address for invitation links | **Recommended:** yes | Milestone 6 |
| 7 | A licence for the code and artwork | **Approved 30 December 2026:** all rights reserved, in [LICENSE](../LICENSE). People can look, not reuse | First public commit |
| 8 | EAS Update: send small fixes without a new build | **Recommended** from the first TestFlight build. [How it works](#eas-update) | Milestone 4 |

**How sure is each claim?** **[C]** is confirmed in official documentation, read on 29 or 30 December 2026 and linked. **[A]** is assumed until tested. Anything unmarked is a recommendation.

---

# Detail for the builder

## 1. The four main questions

### 1a. The same rules on the phone and the server

```
packages/engine    the rules and bots: plain TypeScript, no other libraries
packages/art       shoes, places and clips as lists of shapes, no screens
app/               Expo app. Solo: engine + storage on the phone
server/            Cloudflare Worker (Milestone 6). Friends: engine + storage there
```

npm workspaces do this, and Expo supports them automatically [[C]](https://docs.expo.dev/guides/monorepos/).

The engine is built, in `packages/engine`. It has three main functions:

| Function | Job |
|---|---|
| `apply(trip, action, now)` | Takes the full truth and one action, returns the new truth. It settles anything due first, so nothing reaches a finished day |
| `settle(trip, now)` | Works out every Headline, morning and vote that is due. A quick game has no clock: each part is due once everyone is done. Running it twice changes nothing |
| `viewFor(trip, seat)` | Returns only what one player may know. **Screens and bots get nothing else** |

A quick game also has `quickGame`, which sets it up, and `play`, which takes one tap, lets the bots act and settles.

**The first game** is set up by `firstGame` and played with the same `play`. Its bots follow the script in `first-game.ts` instead of thinking. `Trip.parts` says which bot has which part. It's as secret as the mole, so `viewFor` gives only `firstGame: true`. Without `tutorial`, as in games saved before it, it has a set of balance numbers of its own, `balances.first`: no tricks in the bag, and `errandsBy` is 0, which means no errands. Its evening goes from the day straight to `night`, without `talk`, and nobody suspects anybody there. `certain` looks in the bag, so without tricks it takes every sighting as true.

In the app it's now a tutorial: `firstGame` gets `tutorial: true`, which adds your errand, Table Talk and the bots' Sole Suspects, so its pages and round table are those of any quick game. At its Table Talk `openTalk` speaks the script's lines instead of the bots' own, and their answers to you never get wrong what they saw. `app/src/ui/guide.tsx` lays the guides over a page: it finds the parts a screen marks with `Part`, darkens all but one, and `Game.guides` keeps those finished. The words are in `app/src/words/guides.ts`. A first game saved without errands has neither guides nor a round table. A phone that never started a game is marked `newcomer` in its save, and `app/src/app/tutorial.tsx` asks it after *Your shoe* whether to play the tutorial. A save without the mark has played.

**Table Talk** is a part of the evening in quick games and the tutorial: day, `talk`, then `night` for the suspects, or `vote` on the last night. `openTalk` gives the bots' first lines. `play` with a `say` action adds your line and up to two replies. `viewFor` lists everything said, how many things you can still say, and the one line you can answer, with its answers. The app keeps the game in `talk` while you're on Table Talk and on Sole Suspect, and ends the talk with your pick, so you can go back. A game saved before the screens existed has already left `talk`, and opens where it was. The engine gives meanings, such as "accuses Otto", and the app has the words. A face follows from the meaning, never from who is speaking.

A bot is four files: `suspicion.ts` (whom it suspects), `chat.ts` (what it would say), `bots.ts` (its day, suspect and vote) and `habits.ts` (how the characters differ). `node packages/engine/odds.mjs` plays thousands of games and shows how often each side wins, with and without talk.

Rules that keep both places identical:

- **No clock, no random numbers and no network inside.** They are passed in. The checks reject `Date.now` and `Math.random` in the engine.
- **Whole numbers only.** Count each level in thousandths of a goal, with 75 hundredths of it for anyone who stopped. With `T` as the group's total and `n` travellers, distance covered is `10 × floor((480T + 5,000n) / 10,000n)`, and what a sabotage destroys, unless it takes everything, is `10 × floor(75 × covered / 1,000)`. The two 75s are data, and a game saved without them has 50. These were run against all 15 days in GAMEPLAY.md's example games and every one matched.
- **Balance numbers are data,** one set for each way of playing. A trip keeps the set it started with. The set also says whether the vote of an innocent playing alone decides (`oneVote`). Every new game has it, whatever the role, and a game saved without it counts the most votes. The bots still vote, because they can't know whether it counts, and `viewFor` leaves their votes out of the ending.
- **Each bot has its own random sequence.** If they shared one, changing a hidden fact would shift every bot's luck and break the fairness test.

**Alternative:** write the server's rules separately. Rejected: two copies would drift apart.

### 1b. Keeping the mole secret

**With friends,** the server chooses the mole and stores the truth. `viewFor` builds each reply by listing what is allowed, never by removing what isn't.

| Where it could leak | What we do |
|---|---|
| Replies to other phones | Role, tricks, turns, suspicions, votes and errands appear only in their owner's view until the reveal. Someone who spies on a player gets one answer, "kept going" or "stopped", with nothing to show that a trick changed it. **Never sent to anyone else, even in the replay:** a missed goal or cancelled plan, movement levels, a rest day, and opting out of being the mole |
| Bot behaviour | Bots receive a seat's view, never the trip |
| The random seed | Never leaves the server. It would reveal everything |
| What a phone sends | Mole and innocent send the same message: turn, alibi, picks, and **which of the four rows** is chosen. The False Trail target is always there, empty if unused. An innocent's is always the first row, and only the server knows which row was sent |
| Size and timing of traffic | Same requests in the same order for every role. Private replies are padded to one size, with `no-transform` so Cloudflare doesn't compress the padding away [[C]](https://developers.cloudflare.com/speed/optimization/content/compression/). Movement reports are the same size whether or not the goal was reached |
| Notifications | Same words, sound and planned time for everyone. Never a role, a turn, "someone spied on you" or a missed goal |
| Background work | Reports movement and gets back only "received". A role is fetched only when the player opens the app. This matters if the role has to move to someone else |
| Error messages | Same code for everybody. "Not ready to start" never carries a count |
| Logs | Cloudflare's automatic request logs include addresses and headers, but not bodies [[C]](https://developers.cloudflare.com/workers/observability/logs/workers-logs/). Turn them off and log only a short approved list. No secrets in web addresses |
| Crash reports | No outside crash service. Apple's and Google's own reports are enough to start. **Never put game data in an error:** if the app fails to start, EAS Update sends the error's text to Expo [[C]](https://docs.expo.dev/eas-update/store-privacy-declarations/) |
| The phone's app switcher | Close covers when the app loses focus. `expo-screen-capture` can also hide the preview [[C]](https://docs.expo.dev/versions/latest/sdk/screen-capture/). Closing was fast enough [on a real iPhone](drawing-test.md). On a real Android phone it's still [A] |

**In solo,** the truth is in the phone's storage. Screens and bots still get only a seat's view, so nothing reaches a screen, a screen reader or a log. Encrypting it wouldn't help, because the key would be on the same phone. The only person who could cheat is the one playing.

**Whoever runs the server could look.** Cloudflare's dashboard can open a game's stored data [[C]](https://developers.cloudflare.com/durable-objects/observability/data-studio/). Nobody running the game opens a trip they are playing in.

**The test that protects this:** take a trip and change facts that a seat can't know, such as who the mole is before any sabotage. That seat's view must stay exactly the same, byte for byte. Run it for every seat and moment, over thousands of random trips. The bot fairness test is the same test with a bot on the end.

### 1c. Movement before the Headline

| | iPhone | Android |
|---|---|---|
| Where steps come from | Apple Health | Health Connect. Built into Android 14 and newer [[C]](https://developer.android.com/health-and-fitness/health-connect/availability) |
| How often a closed app can wake | At most once an hour for steps [[C]](https://developer.apple.com/documentation/healthkit/hkhealthstore/enablebackgrounddelivery(for:frequency:withcompletion:)) | At most every 15 minutes [[C]](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work), and later when the phone is idle [[C]](https://developer.android.com/training/monitoring-device-state/doze-standby) |
| Phone locked | Health data is encrypted, so a read can fail [[C]](https://developer.apple.com/documentation/healthkit/protecting-user-privacy). Reports mostly happen around unlocking [A] | No such lock found. Reading with the app closed needs its own permission [[C]](https://developer.android.com/health-and-fitness/health-connect/read-data) |
| Player force-closes the app | Reports probably stop [A] | "Force stop" blocks everything until reopened [[C]](https://developer.android.com/about/versions/15/behavior-changes-all) |
| Looking back later | Any past day still in Health [A] | From 30 days before permission was given [[C]](https://developer.android.com/health-and-fitness/health-connect/read-data) |
| Typed-in steps | Marked, can be left out [[C]](https://developer.apple.com/documentation/healthkit/hkmetadatakeywasuserentered) | Marked [[C]](https://developer.android.com/health-and-fitness/health-connect/metadata), but totals can't leave them out [[C]](https://developer.android.com/reference/androidx/health/connect/client/request/AggregateRequest). We must check the records ourselves without counting twice [A] |

**A goal reached by late afternoon should usually arrive. A walk ending at 8:40pm may not.** That is a judgement [A]. No source gives a percentage.

**What the game does**

1. **Report on every wake,** not at 9pm: the level so far, in tenths, up to goal or extra mile. If offline, keep it and try again.
2. **The optional reminder helps.** Tapping it opens the app, which reports at once. It has the same words and time for everybody.
3. **Solo works out the day when you open the app,** using the steps between the two Headlines. Nothing can arrive late (decision 4). Save each finished day once and never recalculate it.
4. **With friends, the approved rule stands:** movement counts if it arrives before the Headline. If it doesn't, the last level that did arrive is used, and with no goal the player counts as having kept going. On the next opening the phone looks back, sees that the goal was reached, and says so privately (gap 2). Nobody else learns why.
5. **If the test in section 5 fails,** a promise to "plan and forget" would be unfair. Propose a rule change then, not before.

**Other movement facts**

- iPhone won't tell us if permission was refused. It just shows no steps [[C]](https://developer.apple.com/documentation/healthkit/hkhealthstore/authorizationstatus(for:)). Say "We can't see any steps", never "You walked 0".
- Android starts counting steps itself only after some app has asked for them [[C]](https://developer.android.com/health-and-fitness/health-connect/features/steps). A new player may have no history. The approved choice of 2,500, 5,000 or 7,500 covers it.
- Wheelchair pushes and exercise minutes need an Apple Watch on iPhone, or a suitable app on Android. Without one they can't be measured. Someone who can't count steps either can't join a walking trip yet. Quick games work for everyone.
- On Android 13 and older, where Health Connect isn't built in, walking trips don't work yet. Quick games do.
- **Step counts stay on the phone.** Keep the goal numbers in the phone's secure storage, set not to move to another device. Apple forbids health information in iCloud [[C]](https://developer.apple.com/app-store/review/guidelines/), and ordinary app data goes into iCloud Backup [[C]](https://developer.apple.com/documentation/foundation/optimizing-your-app-s-data-for-icloud-backup).

**Alternatives:** the iPhone's pedometer keeps only 7 days [[C]](https://developer.apple.com/documentation/coremotion/cmpedometer/querypedometerdata(from:to:withhandler:)), too short for a 28-day usual day. Keep it as a fallback. Silent pushes to wake the app aren't guaranteed either [[C]](https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app).

### 1d. Staying inside Cloudflare's free limits

**The limit is per account.** The free plan allows 100,000 Worker requests a day for the whole account. Past that, Workers return an error until midnight UTC [[C]](https://developers.cloudflare.com/workers/platform/limits/#daily-requests). So the game should have an account of its own.

| Option | Effect | Cost |
|---|---|---|
| **A free account for this game alone (recommended)** | The whole free limit is for the game | Free |
| The paid plan | Far more room. Its spending limit "can interrupt every Worker on your account" [[C]](https://developers.cloudflare.com/workers/platform/pricing/) | $5 a month, then usage |

**How far does free go?** Roughly **600 to 1,500 people a day** in friends' games, or 100 to 250 six-player trips running at once [A]. **Durable Object requests run out first.** They have their own daily limit, and every call and every alarm counts [[C]](https://developers.cloudflare.com/durable-objects/platform/pricing/).

| Free limit each day | Lean: per person | Lean: people | Heavy: per person | Heavy: people |
|---|---|---|---|---|
| **100,000 Durable Object requests** | 65 | **about 1,500** | 169 | **about 600** |
| 100,000 Worker requests | 60 | about 1,650 | 84 | about 1,200 |
| 100,000 rows written | 25 | 4,000 | 80 | 1,250 |
| 5 million rows read | 650 | about 7,700 | 4,200 | about 1,200 |
| 13,000 GB-s of running time | 0.8 | about 15,000 | 11 | about 1,200 |

*The limits are [C]. Every per-person number is an assumption, [A]:*

- **An ordinary day is 60 app requests:** about 16 movement reports, 20 while Table Talk is open for ten minutes, and the rest for opening the app and acting.
- **Lean:** only the trip's object is called, plus the player's own on four openings and a share of the trip's alarms. Each call runs for 0.1 seconds.
- **Heavy:** every request calls both objects, everyone keeps Table Talk open for the whole last hour of day 5 (averaged over the five days), and each call runs for 0.5 seconds.

**So build it lean.** The trip's object checks the player's token itself. The player's object is called only when opening the app, joining, leaving or deleting. Measure it in Milestone 6. Set up a warning at half of any limit, to give time to react. Moving up to the paid plan needs approval.

**If the limit is ever hit,** trips aren't lost. The Headline is worked out late, from what had already arrived. But a report made during the outage would miss it: see [conflicts](#7-conflicts-and-gaps-found).

## 2. Every option

Prices are what this project would pay. "Free" means no fee and no paid tier needed. All the libraries below are MIT-licensed.

### App

| Area | Recommendation | Main alternative | Why |
|---|---|---|---|
| **Base** | Expo SDK 58, React Native 0.88 [[C]](https://docs.expo.dev/versions/latest/). Needs iOS 16.4 or Android 7. Free | SDK 59, still in beta | Use the newest stable version on the day the build starts |
| **Running it** | Development builds, made on a Mac [[C]](https://docs.expo.dev/guides/local-app-development/). Free | Expo Go | Expo says Expo Go isn't for production-grade projects [[C]](https://docs.expo.dev/develop/tools/) |
| **Navigation** | Expo Router [[C]](https://docs.expo.dev/router/introduction/). Free | React Navigation | Invitation links work without extra code |
| **Still pictures, shoes, small movements** | `react-native-svg` and Reanimated. Free | Skia for everything | The art is already SVG, and each part stays visible to screen readers |
| **The four clips** | **SVG or Skia, still open.** Both passed [the drawing test](drawing-test.md) on a real iPhone, and both stay until a real Android phone has run it. Skia is free. Adds about 4 to 6 MB [[C]](https://wcandillon.github.io/react-native-skia/v2/docs/getting-started/bundle-size/) | The same SVG parts, moved by Reanimated | Reanimated advises at most 100 moving parts on slower Androids [[C]](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance). Six shoes have about 125 parts (16 to 27 each) |
| **Sound** | `expo-audio` [[C]](https://docs.expo.dev/versions/latest/sdk/audio/). Free | `react-native-audio-api` | Six short files are all we need |
| **Vibration** | `expo-haptics` [[C]](https://docs.expo.dev/versions/latest/sdk/haptics/). Free | `react-native-pulsar`, free | It has the design's five styles. On Android its lengths are fixed and longer than the design's |
| **Saving a game** | `expo-sqlite` [[C]](https://docs.expo.dev/versions/latest/sdk/sqlite/), after every tap. Free | MMKV | One library holds games and settings |
| **Small secrets** | `expo-secure-store` [[C]](https://docs.expo.dev/versions/latest/sdk/securestore/). Free | None needed | The sign-in token and goal numbers only |
| **Steps, iPhone** | `@kingstinct/react-native-healthkit` 16.2 [[C]](https://github.com/kingstinct/react-native-healthkit). Free | `react-native-health` | The alternative has had no release for two years |
| **Steps, Android** | `react-native-health-connect` **5.2** [[C]](https://github.com/matinzd/react-native-health-connect) with `expo-background-task`. Free | Google's Recording API | Version 6 needs a newer React Native than SDK 58 has |

**Builder's notes**

- **Art as data.** `packages/art` returns shapes and numbers, not SVG text. Two thin drawing layers, SVG and Skia, use the same data, so a change of mind is cheap. Never re-read an SVG string on every frame.
- **Clips keep `draw(t)`:** one clock drives picture, sound and vibration. The cue player receives only the clip's name and, for the Headline and unmasking, the one public fact allowed. The unmasking's picture also needs the trip's own number for the light's order: picked by chance, and never from the mole or the game's seed. Text and buttons sit on top as ordinary views, because a screen reader sees a Skia drawing as one item.
- **Reduced motion:** Reanimated follows the phone's setting, but a clip on its own clock has to check it.
- **`expo-audio` has two wrong defaults for us.** Set `playsInSilentMode` to false and `enableBackgroundPlayback` to false. Use `mixWithOthers` to keep people's music playing.
- **Skia changed its name.** SDK 58 uses `@shopify/react-native-skia` 2.14. Later versions are called `react-native-skia`. Take the version Expo chooses, and expect a rename at the next upgrade.
- **Install with `npx expo install`,** never the newest version from npm: they don't always fit together.
- **Save the whole trip and its list of actions together,** with a version number. Opening the app must never replay old actions through new rules.

### Server, from Milestone 6 only

| Area | Recommendation | Main alternative | Why |
|---|---|---|---|
| **Code** | One Cloudflare Worker, plus one for testing | None needed | The preferred backend, and it runs our TypeScript |
| **Game storage** | **One Durable Object for each trip:** a tiny private server with its own storage and alarm. SQLite type, available on the free plan [[C]](https://developers.cloudflare.com/durable-objects/platform/pricing/) | D1 plus a timer | It handles one trip's requests in order, so two people can't collide at 8:59pm. Alarms are guaranteed to run at least once [[C]](https://developers.cloudflare.com/durable-objects/api/alarms/). D1 needs account-wide timers, limited to 5 on free |
| **Players** | A second kind of Durable Object, one per player: their trips and sign-in token | D1 | Leaving one trip for another, and deleting an account, need one place that knows |
| **D1** | Not now | - | Reconsider in Milestone 7, if measuring needs questions across all games |
| **R2 (files)** | Not needed | - | All artwork ships in the app, and postcards are drawn on the phone |
| **Sync** | Ordinary requests: on opening, after an action, and every 30 seconds while Table Talk is open | Live connections (WebSockets) | Nothing else is live. Add them only if the last hour of talk feels slow |
| **Sign-in** | **None to start.** The server gives each phone a random token when it first joins friends | Sign in with Apple, or Google | PRODUCT.md says no account until you'd lose something. Choose recovery in Milestone 7 |
| **Invitations** | A link, plus a short code to type | Firebase Dynamic Links | An iPhone can't pass a link through an install, so the code covers it. Firebase's closes on 11 January 2027 [[C]](https://firebase.google.com/support/dynamic-links-faq) |

**Builder's notes**

- **`settle` runs before every request,** as well as from the alarm. A late alarm then changes nothing, and an alarm that fires twice is harmless.
- **The server turns "9pm in the host's time zone" into exact moments** when the trip is created. Phones only display them. The JavaScript engine on phones has incomplete time zone support [[C]](https://github.com/facebook/hermes/blob/static_h/doc/Features.md). Solo uses the phone's own zone at the start and saves the exact moments too.
- **Keep trips in the EU** with the `eu` setting [[C]](https://developers.cloudflare.com/durable-objects/reference/data-location/).
- **The free plan gives each Worker request 10 milliseconds of computing** [[C]](https://developers.cloudflare.com/workers/platform/limits/). Do the thinking in the Durable Object, whose documented default is 30 seconds [[C]](https://developers.cloudflare.com/durable-objects/platform/limits/). That this also applies on the free plan is [A].
- **Let Durable Objects sleep.** Running time is charged while one is awake. One kept awake all day uses about 11,000 GB-s, most of the free allowance. No timers inside them, and if live connections are ever added, use the kind that lets them sleep.
- **Limit how often anyone can try a code,** and make codes stop working when the trip leaves.

### Notifications

**Schedule them on the phone.** The Headline, the morning message and the reminder all happen at known times with fixed words, so they need no server, no cost and nothing secret. Use `expo-notifications` [[C]](https://docs.expo.dev/versions/latest/sdk/notifications/). Plan only two days ahead and renew on every opening, so a paused trip goes quiet.

On Android, scheduled times can drift, because exact alarms are off by default [[C]](https://docs.expo.dev/versions/latest/sdk/notifications/).

**One message may need a real push,** in Milestone 6: "Your trip leaves tonight", when the host starts a trip and a player's app is closed.

| Route | Cost | For and against |
|---|---|---|
| **Expo's push service (likely choice)** | Free, 600 a second [[C]](https://docs.expo.dev/push-notifications/faq/). Needs free Expo and Firebase accounts | Simple. Messages pass through Expo, so the words must stay neutral |
| Straight to Apple and Google | Free | No middleman. Apple requires HTTP/2 [[C]](https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns), and it isn't confirmed that Cloudflare Workers can send it |

### Playing offline

- **Solo works fully offline,** always.
- **With friends:** your plan is saved on the phone and sent when there's signal. Until then the screen says it hasn't been sent, in the same words for every role. It counts only if the server gets it before the Headline.

### Building and releasing

| Area | Recommendation | Cost and free limits | Alternative |
|---|---|---|---|
| **iPhone builds** | **GitHub's Macs, with build-app's TestFlight release.** Only `main` can use the signing secrets, and the step that runs outside packages never sees them | Free. Standard machines cost nothing for public repositories [[C]](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | **Xcode on a Mac,** as the fallback. **EAS Build:** 15 iPhone and 15 Android builds a month free, then it stops until next month. $19 a month for the next plan [[C]](https://expo.dev/pricing) |
| **Android builds** | Android Studio on a Mac | Free | EAS Build, as above |
| **Automatic checks** | GitHub, on Linux, for every pull request. Tests on simulated phones stay on a Mac | Free, as above | Run them on the Mac |
| **iPhone testers** | TestFlight: 100 internal and 10,000 external [[C]](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/) | Covered by the Apple Developer Program | None needed |
| **Android testers** | Cable until Milestone 6, then Google Play | $25 once [[C]](https://support.google.com/googleplay/android-developer/answer/6112435) | Google's free limited account: up to 50 devices [[C]](https://developer.android.com/developer-verification/guides/limited-distribution) |
| **Updates without a new build** | **EAS Update, from the first TestFlight build in Milestone 4.** Published from a Mac. See below | Free for 1,000 updated installs a month and 100 GiB of downloads [[C]](https://expo.dev/pricing). The free plan never charges extra [[C]](https://docs.expo.dev/billing/faq/) | A new TestFlight build for every fix |

**Why GitHub and not a Mac for iPhone releases?** With a public repository it's free, no Mac has to be on and every build is made the same way. Signing secrets go in a GitHub environment that only `main` can use [[C]](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments). Copies of the project made by strangers don't receive them [[C]](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).

#### EAS Update

It sends a fix straight to phones that already have the app. It works without EAS Build [[C]](https://docs.expo.dev/eas-update/standalone-service/).

| | |
|---|---|
| **Can change** | Words, layout, pictures, sounds, and our own TypeScript, including the rules |
| **Can't change** | Phone features, permissions, native libraries or the Expo version. Those need a new TestFlight build [[C]](https://docs.expo.dev/eas-update/introduction/) |
| **Why Milestone 4** | Before that, the app reaches a test phone by cable, so there's nobody to update. `expo-updates` is itself a native library, so it must be inside a build before that build can be updated |
| **Worth knowing** | Milestones 5 and 6 add native libraries, so each still needs a new TestFlight build |

**Set up by hand at Milestone 4:** a free Expo account with no payment card, two-factor sign-in turned on [[C]](https://docs.expo.dev/accounts/two-factor/), and one `eas login` on the Mac that publishes. An update reaches every phone, so that account is guarded like a signing key. Expo's code signing needs a paid plan [[C]](https://docs.expo.dev/eas-update/code-signing/).

The builder does the rest: `expo-updates`, the project link, the runtime version, and two channels, `preview` and `production`. Without EAS Build, the channel is written into the app's settings by hand [[C]](https://docs.expo.dev/eas-update/standalone-service/). Expo's push service in Milestone 6 can use the same account.

**How a native change is kept from getting the wrong update**

- A build only accepts updates with the same **runtime version**. Use the `fingerprint` setting, which works it out from the native parts of the app. Expo says it makes a wrong update "extremely unlikely", in return for more builds [[C]](https://docs.expo.dev/eas-update/runtime-versions/). The simpler setting, the app's version number, fails if someone forgets to raise it.
- **One trap for us:** the TestFlight release sets the app's version on GitHub's machine, and the fingerprint can include that version [[C]](https://docs.expo.dev/versions/latest/sdk/fingerprint/). The channel written into the settings may count too [A]. An update from the Mac might then match no build. Leave both out of the fingerprint, and compare fingerprints before publishing. If they differ, the update reaches nobody, which is the safe way to fail.
- Publish to `preview` first and try it on a real phone, in a separate preview build with the same fingerprint. Publish to `production` only after approval.

**In the middle of a five-day trip**

- **Nothing changes while you're playing.** The app looks for an update when it starts, downloads it in the background, and uses it the next time it starts from closed [[C]](https://docs.expo.dev/eas-update/download-updates/). Keep that default and never restart the app ourselves. So a fix usually takes two openings, and solo still works with no signal.
- **A trip keeps the rules it started with:** its balance numbers and a rules version. Finished days are never recalculated. New rules apply to new trips. A paused solo trip can wait for months, so the app keeps old rules while a saved trip may need them.
- **New code must read old saves.** Test each update on a trip saved by the last version, on day 3. Keep a copy of the save before changing its format.
- **Going back can be unsafe.** An older update can be republished [[C]](https://docs.expo.dev/eas-update/rollbacks/), but Expo warns against it if the bad one changed saved data [[C]](https://docs.expo.dev/eas-update/error-recovery/). In that case, send a new fix instead.

**Between friends on different versions**

- **The server alone decides results,** so two phones can't disagree about a Headline. They may show different words or pictures for a while.
- **The server accepts old and new versions.** Change the server first and the app second. Add to messages, and never rename or remove a part that an older phone uses. A phone that meets something unknown shows neutral words.
- **If a version really must stop working,** everyone on it sees the same "Please update", whatever their role. Avoid this while trips are running.
- **An update never depends on the game.** Phones ask for it at start, with nothing about the trip or role.

**Two duties it brings.** Each check sends Expo a random installation number and, as with any request, the phone's internet address. Expo says both stores' privacy forms must declare the installation number and crash details [[C]](https://docs.expo.dev/eas-update/store-privacy-declarations/). And updates must follow the stores' rules: use them for fixes and small improvements, not for a different game. Apple bars downloaded code that changes an app's features [[C]](https://developer.apple.com/app-store/review/guidelines/), so bigger changes go through a normal build.

### Tests

| Test | Tool, all free | From |
|---|---|---|
| **The three example games:** exact distances, counts, votes and stamps | Node's own test runner, using GAMEPLAY.md's section 16 as data | Milestone 2 |
| **The autopilot example** | The same | Milestone 6 |
| The same example games inside the app on both phones, on a hidden developer page | The app itself | Milestone 2 |
| Secrets and bot fairness, over thousands of random trips | Node's own test runner, with games made from seeds. No extra library | Milestone 2 |
| Whole screens, and playing through a quick game | React Native Testing Library, Maestro on the Mac | Milestone 2 |
| Clips: same picture at the same `t`, same cues whatever the secret | Node's own test runner | Milestone 2 |
| Server: alarms, limits, two phones at once | Cloudflare's Vitest tools [[C]](https://developers.cloudflare.com/workers/testing/vitest-integration/) | Milestone 6 |

### What would start a charge

| Service | Free limit | What happens after |
|---|---|---|
| Cloudflare free plan: Workers | 100,000 requests a day | **It stops until midnight UTC. It never charges.** Paying means choosing the $5 a month plan |
| Cloudflare free plan: Durable Objects | Each day: 100,000 requests, 100,000 rows written, 5 million rows read, 13,000 GB-s of running time. In total: 5 GB stored [[C]](https://developers.cloudflare.com/durable-objects/platform/pricing/) | The same: calls can fail until midnight UTC, or until something is deleted if storage is full. Never a charge |
| Cloudflare paid plan, only if chosen: Workers | $5 a month includes 10 million requests and 30 million milliseconds of computing | $0.30 for each extra million requests, $0.02 for each extra million milliseconds [[C]](https://developers.cloudflare.com/workers/platform/pricing/) |
| Cloudflare paid plan: Durable Objects | Each month: 1 million requests, 400,000 GB-s, 50 million rows written, 25 billion rows read, 5 GB stored | For each extra million: $0.15 requests, $12.50 GB-s, $1 rows written, $0.001 rows read. $0.20 for each extra GB a month [[C]](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| GitHub, public | Standard machines are free | Only "larger" machines are charged for. We never choose those |
| EAS Update, free plan | 1,000 updated installs a month, 100 GiB of downloads | **Never a charge** [[C]](https://docs.expo.dev/billing/faq/). Further installs probably wait until next month [A]. They keep working on the version they have. Installing the app again counts twice |
| Expo push, Firebase messages | Free | - |
| Web address | None | A yearly fee, which needs approval |

## 3. What each milestone needs

| Milestone | Decide and add | Leave until later |
|---|---|---|
| **1. Foundation** | Licence, public repository, App Store record, Expo, Router, `react-native-svg`, Reanimated, fonts, checks. The clip test on an iPhone. **Skia or not** waits for a real Android phone | Everything about a server |
| **2. First complete game** | Engine, saving, vibration, the example-game tests, simple clips | Sound, clever bots |
| **3. Bots** | Nothing new. Bots live in the engine | - |
| **4. Ready to share** | Sound. GitHub's TestFlight release, EAS Update and its Expo account. First TestFlight build | Any crash or statistics service |
| **5. Real movement** | Health libraries, background reports, scheduled notifications, decision 4 | Push |
| **6. Friends** | Cloudflare account, Worker, Durable Objects, tokens, invitations, web address, push route, Google Play | Account recovery, D1 |
| **7. Strangers** | Recovery and phone changes, deletion, measuring, privacy review, security review | - |
| **8. Beta** | Cloudflare paid plan, only if usage asks for it | - |

build-app suggests installing every native library at the start. This project adds each one when a screen needs it, as already agreed.

## 4. Costs in one line each

- **Milestones 1 to 5:** nothing extra, including GitHub's machines and EAS Update.
- **Milestone 6:** $25 once for a new Google Play account. A web address, yearly, if approved.
- **Milestone 8:** from $5 a month for Cloudflare, only if the beta outgrows the free plan.
- **Throughout:** membership of the Apple Developer Program.

## 5. Biggest risks, and the smallest test for each

| Risk | Smallest real-phone test | Pass | When |
|---|---|---|---|
| **Drawings or clips stutter** | On an iPhone, then on an Android phone: Rufus walking, his six faces, and one full unmasking drawn both ways, SVG and Skia | No visible stutter, and at least 55 frames a second, with no wait over 100 ms. If SVG passes on both, leave Skia out | iPhone: passed, 30 December 2026. Android: before anyone gets an Android build. **Open risk:** on an emulator, 5 of 6 Android runs were too slow |
| **A cover shows in the app switcher** | Open a role panel, then leave the app: by swipe, by a call, by locking | The secret never appears, 20 tries on each phone | iPhone: passed on the sample screens, 30 December 2026. Android: before anyone gets an Android build |
| **Rules differ on a phone** | Play the three example games on the hidden page | Same results on both phones | Milestone 2 |
| **Sound and vibration feel wrong or late** | The four clips with silent switch on and off, and music playing | No delay can be felt. Silent stays silent. Music carries on | Vibration in 2, sound in 4 |
| **An update reaches the wrong build, or breaks a saved trip** | On the preview build, on day 3 of a solo trip: send a word change. Then add a native library and send another | The first arrives by the second opening and the trip is unchanged. The second never arrives | Milestone 4 |
| **Movement doesn't arrive** | A small test screen on one iPhone and one Android for 7 days. Three normal days, then one each: never opened, low power, force-closed, locked from 7pm. Two 8:30pm walks. Try typed-in steps and refused permission | On the first four days, goals reached by 7pm are reported by 9pm, with one miss allowed. Looking back is right every day. No typed steps count. No step number leaves the phone | Milestone 5, first |
| **A phone receives a secret** | Record everything two phones receive in a full test trip, and compare mole with innocent | Same requests, sizes and notifications. No role except your own | Milestone 6 |
| **The free limit is smaller than estimated** | In the first five-day game with friends, count everything Cloudflare limits, for each person, averaged over the five days | Room for 1,000 people a day on every limit. Per person: at most 100 Worker requests, 100 Durable Object requests, 100 rows written, 5,000 rows read and 13 GB-s | Milestone 6 |
| **Apple or Google rejects a game that reads health data** | The first external TestFlight review, and Google's health declaration | Approved | Milestone 5 or 6 |

The movement test logs on the phone itself. In Milestone 5 there is no server, so "reported" means the app woke and read the right level before 9pm. Sending it is tested in Milestone 6.

**About the stores:** Google lists "health-integrated games" as an allowed use [[C]](https://support.google.com/googleplay/android-developer/answer/12991134). Apple requires HealthKit to serve health or fitness and to be named in the app's description [[C]](https://developer.apple.com/app-store/review/guidelines/). So the store page names HealthKit and describes the walking. Both need a privacy policy.

## 6. Decisions explained

### The public repository

**Decided: public.** What that means:

| | |
|---|---|
| **Good** | Checks and iPhone builds are free. Signing secrets can be limited to `main` |
| **Visible to everyone** | Rules, how bots think, every surprise, the artwork, and the logs and files of each build |
| **Can't be undone** | Making it private later doesn't recall copies. Cleaning a file later doesn't clean its history |
| **Secrets in a game** | Unaffected. They never depended on hiding the code |

**Rules for every commit**

1. **No secret in any file.** A scan runs before the first commit. GitHub's push protection is on, which blocks many kinds of key before they arrive [[C]](https://docs.github.com/en/code-security/concepts/secret-security/push-protection).
2. **No personal details:** names, private links, account details or business plans. Documents say "approved" and the date.
3. **Files that must never be added are blocked:** keys, signing files, `.env` files and `.DS_Store`.
4. **Commits use GitHub's no-reply address** [[C]](https://docs.github.com/en/account-and-profile/reference/email-addresses-reference). Every commit shows its author's email.
5. **The fonts' licence texts are included,** in `licences/` and in the app.
6. **Files are added by name,** never the whole folder.

**Licence.** Approved on 30 December 2026: all rights reserved, in a short notice: nobody may reuse the code, the artwork, the name or the characters. With no licence file normal copyright would apply anyway [[C]](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository), but people might wonder. GitHub's terms still let its users view the repository and make their own copy of it on GitHub. It can be opened later. An open licence can't be taken back.

### The others

- **Android phone (3):** the clip test means little on a very fast phone.
- **Late steps in solo (4):** GAMEPLAY.md says movement counts "if your phone reports it before the Headline". In solo the phone is also the referee, and it already had those steps. Counting them removes the biggest risk from Milestone 5. Otherwise solo has the same problem as games with friends.
- **Cloudflare account (5):** created at the start of Milestone 6. After that, everything uses the command line.
- **Web address (6):** a free Cloudflare address should also work [A], but Cloudflare means those for hobby projects [[C]](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), and changing later breaks old invitations.
- **EAS Update (8):** creating the Expo account waits until Milestone 4.

## 7. Conflicts and gaps found

No rule or screen was changed. These need an answer at the milestone shown.

| # | Found | Suggested answer | When |
|---|---|---|---|
| 1 | "Plan and forget" can't be guaranteed on either phone | Keep the rule, run the test, then decide | 5 |
| 2 | If you walked enough but the phone didn't report, "you missed your goal" would be untrue | Add one private sentence: "Your phone didn't report in time" | 6 |
| 3 | If our server is down before a Headline, people lose a day through no fault of theirs | Let that Headline wait until the server is back | 6 |
| 4 | The rules promise the reminder at the same moment for everyone. Android can be some minutes late | Accept it. The delay has nothing to do with your turn, so it reveals nothing | 5 |
| 5 | The design's Android vibration lengths (8 to 40 ms) are shorter than `expo-haptics` gives (about 43 to 61 ms [[C]](https://github.com/expo/expo/blob/sdk-58/packages/expo-haptics/android/src/main/java/expo/modules/haptics/arguments/HapticsTypes.kt)) | Try the library's first. Change only if it feels heavy | 2 |
| 6 | Stopping implies you reached your goal, and the reveal shows it. That comes from health data, and both stores limit sharing it | Ask for clear consent when someone joins friends, in plain words. Check it in the privacy review | 6 and 7 |
| 7 | Solo sends nothing about your game, but the beta has to count finished solo games | A small anonymous count, with no game details, explained to players. Design it in Milestone 7 | 7 |
| 8 | No approved screen shows "saved, but not sent yet", "can't reach the trip" or "please update" | A small design before Milestone 6 | 6 |

## 8. Still unproven

Everything marked [A], and: speed and feel on real Android phones, how often movement arrives, whether the stores approve, whether the free plan really covers 600 to 1,500 people a day, whether the bots' thinking fits Cloudflare's free computing time, and whether an update made on the Mac matches a build made on GitHub.

**Checked against the permanent rules:** no Rive. No paid service is chosen, and EAS Update stays on its free plan. Every possible cost is listed and waits for approval. No image tools are involved.
