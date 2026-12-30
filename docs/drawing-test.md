# Drawing test

**Question:** do the drawings and clips run smoothly on real phones with SVG alone, or is Skia needed? This settles it before more is built. A simulator uses the computer's speed, so its numbers don't count.

**Pass:** no stutter you can see, and at least 55 frames a second with no wait longer than 100 ms, on a real phone.

**On a 120 Hz screen,** such as an iPhone 13 Pro Max, the app asks for 120 frames a second, and the phone decides. When drawing takes too long, the animation library asks for 60, 30 or 24 instead. So a plain average could hide slow spells: half a clip at 120 and half at 30 averages 75. The pass mark is still 55, but it's counted out of 60, and faster frames earn nothing extra. A steady 60 on such a screen is a pass. The results also show the rate the screen really ran at. "Late" means over 25 ms, on every screen. ([Apple's guide](https://developer.apple.com/documentation/quartzcore/optimizing-iphone-and-ipad-apps-to-support-promotion-displays))

**Which phones:** a real iPhone is enough to finish Milestone 1. Android stays supported, but only an emulator has run it so far. It must pass this page on a real phone before anyone gets an Android build.

## How SVG or Skia gets chosen

Both stay in the app until a real iPhone and a real Android phone have run the test. An iPhone pass doesn't settle Android, whose phones are often slower.

| Result | Choice |
|---|---|
| SVG passes everything on both phones | Remove Skia. That saves about 4 to 6 MB |
| SVG fails a clip on either phone, and Skia passes it on both | Skia draws that clip on both. SVG draws the rest |
| Neither passes a clip on one of the phones | Simplify the drawing, then test again |

After the iPhone test and before the Android one, iPhone screens use SVG wherever it passed, and Skia stays installed.

## Do this on each phone

1. Install a release build. A development build is slower, and the test says so.
2. Turn off Low Power Mode, and on an iPhone **Limit Frame Rate** too (Settings, Accessibility, Motion). Close other apps. Let a hot phone cool down.
3. Open **Drawing test** and tap **Start the test**. It takes about a minute. Keep the phone awake and watch for stutter.
4. Take a screenshot of the results. Run it twice more.
5. Write down anything that jerked, even if the numbers passed. The numbers count when the phone was asked for each picture, and a picture can still arrive late.

| Clip | What it shows |
|---|---|
| Rufus walking | One shoe that never stops moving |
| His six faces | A new face each second, landing with a pop |
| The unmasking | The heaviest clip: a moving landscape, six runners, the gliding light, the burst and the mole. The light's order is fixed here, so every run draws the same thing |

## App switcher test

On **Your role**, hold the shoe so the sole shows. Leave the app while still holding: 10 times by swiping up, 5 by locking, 5 by a call or the notification shade. Look at the app switcher each time. **Pass:** the sole never appears, in 20 tries on the phone. Do the same with **Only for you** on The Headline.

## Results

| Phone | SVG | Skia | App switcher |
|---|---|---|---|
| iPhone 13 Pro Max | Passes every clip, all 3 runs | Passes every clip, all 3 runs | Passes, reported by hand |
| Android | Not tested on a phone | Not tested on a phone | Not tested on a phone |

### iPhone 13 Pro Max, run 1 of 3

30 December 2026: iOS 27.3.1, release build of `8456ea6`, Low Power Mode off, phone charging. The screen ran at 120 a second throughout, and nothing jerked. Frames are out of 60. Runs 2 and 3 use a later build, with the gliding light.

| Clip | SVG | Skia |
|---|---|---|
| Rufus walking | 60.0, 0 late, slowest 8 ms | 60.0, 0 late, slowest 8 ms |
| His six faces | 59.9, 1 late, slowest 25 ms | 60.0, 0 late, slowest 16 ms |
| The unmasking | 60.0, 0 late, slowest 17 ms | 60.0, 0 late, slowest 20 ms |

### iPhone 13 Pro Max, the gliding light

30 December 2026: the unmasking's light glides now, where run 1 had it jump. Measured twice on the trial build, `21e9fbe`, with the same phone and settings. The screen ran at 120 a second. These aren't runs 2 and 3.

| The unmasking | SVG | Skia |
|---|---|---|
| First | 60.0, 1 late, slowest 25 ms | 60.0, 0 late, slowest 20 ms |
| Second | 60.0, 0 late, slowest 17 ms | 60.0, 0 late, slowest 21 ms |

On that build the role screen was confirmed fixed too: the whole shoe shows while it turns over.

### iPhone 13 Pro Max, runs 2 and 3 of 3

30 December 2026: iOS 27.3.1, release build of `c378f51`, Low Power Mode off, phone charging. The screen ran at 120 a second. Every line passed at 60.0 out of 60.

| Clip | Run 2, SVG | Run 2, Skia | Run 3, SVG | Run 3, Skia |
|---|---|---|---|---|
| Rufus walking | 0 late, slowest 17 ms | 0 late, slowest 8 ms | 0 late, slowest 8 ms | 0 late, slowest 17 ms |
| His six faces | 0 late, slowest 8 ms | 0 late, slowest 19 ms | 0 late, slowest 8 ms | 0 late, slowest 20 ms |
| The unmasking | 0 late, slowest 17 ms | 0 late, slowest 17 ms | 0 late, slowest 8 ms | 1 late, slowest 25 ms |

**An extra run,** just before these, had Low Power Mode on, so the screen ran at 60 a second. It isn't one of the three. Both ways passed every clip: 0 late, slowest 17 ms. "Nothing jerked" was reported after this run. For runs 2 and 3 there are only the numbers.

### iPhone 13 Pro Max, opening splash

30 December 2026, build `c378f51`: the lilac shows straight away. The black before it was only on the simulator.

### iPhone 13 Pro Max, app switcher

30 December 2026: iOS 27.3.1, build `21e9fbe`. The steps were 20 tries each on **Your role** and **Only for you**, by swiping up, locking and pulling down the notifications. The secret never showed. This was reported by hand, and nobody counted the tries separately.

### Simulated only

These don't count as a pass or a fail, because they show the computer's speed. The Android numbers are a warning all the same: the unmasking is the clip to watch.

| Frames a second | Rufus walking | His six faces | The unmasking |
|---|---|---|---|
| Android emulator, SVG | 35.5 | 56.3 | 15.9 |
| Android emulator, Skia | 43.3 | 39.7 | 17.9 |
| iPhone simulator, SVG | 60 | 60 | 60 |
| iPhone simulator, Skia | 60 | 60 | 55.7, with one wait of 980 ms. Cause not found |
