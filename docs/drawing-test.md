# Drawing test

**Question:** do the drawings and clips run smoothly on real phones with SVG alone, or is Skia needed? This settles it before more is built. A simulator uses the computer's speed, so its numbers don't count.

**Pass:** no stutter you can see, and at least 55 frames a second with no wait longer than 100 ms, on an iPhone and on an Android phone. If SVG passes everything on both, Skia is removed. That saves about 4 to 6 MB.

## Do this on each phone

1. Install a release build. A development build is slower, and the test says so.
2. Turn off low power mode. Close other apps.
3. Open **Drawing test** and tap **Start the test**. It takes about a minute. Keep the phone awake and watch for stutter.
4. Take a screenshot of the results. Run it twice more.
5. Write down anything that jerked, even if the numbers passed. The numbers count when the phone was asked for each picture, and a picture can still arrive late.

| Clip | What it shows |
|---|---|
| Rufus walking | One shoe that never stops moving |
| His six faces | A new face each second, landing with a pop |
| The unmasking | The heaviest clip: a moving landscape, six runners, the burst and the mole |

## App switcher test

On **Your role**, hold the shoe so the sole shows. Leave the app while still holding: 10 times by swiping up, 5 by locking, 5 by a call or the notification shade. Look at the app switcher each time. **Pass:** the sole never appears, in 20 tries on each phone. Do the same with **Only for you** on The Headline.

## Results

| Phone | SVG | Skia | App switcher |
|---|---|---|---|
| iPhone | Not tested on a phone | Not tested on a phone | Not tested on a phone |
| Android | Not tested on a phone | Not tested on a phone | Not tested on a phone |
