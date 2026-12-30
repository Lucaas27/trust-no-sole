# Trust No Sole

*Trust nobody. Keep moving.*

A social deduction game for iPhone and Android, played through everyday movement. Four to eight travellers, people and bots, walk to Rome together over five days. One of them is secretly the mole. Every night a Headline says how many slipped away and how many lied, but never who.

**Where it stands:** the rules and the design are approved. The app has finished its first milestone: four sample screens and a drawing test, with nothing to install yet. Progress is in [docs/build-app.md](docs/build-app.md).

**Spoilers ahead.** Everything is in here, including how the bots think and how the mole is unmasked.

| Read | For |
|---|---|
| [PRODUCT.md](PRODUCT.md) | What it is and who it's for |
| [GAMEPLAY.md](GAMEPLAY.md) | Every rule, with three complete example games |
| [ROADMAP.md](ROADMAP.md) | The milestones, in order |
| [DESIGN-APPROACH.md](DESIGN-APPROACH.md) | The design's reasons and rules |
| [design/handoff/README.md](design/handoff/README.md) | How to build each screen |
| [docs/architecture.md](docs/architecture.md) | How the app is built |

To see the design working, download the repository and open `design/stage-4.html` in a browser. It needs no server. The fonts load from Google Fonts.

## Run it

On a Mac with Xcode, and the Node version in `.nvmrc`:

```bash
npm ci
```

```bash
npm run ios -w app
```

For Android, with Android Studio: `npm run android -w app`.

## Licence

All rights reserved. You're welcome to look, but not to reuse the code, artwork, name or characters. See [LICENSE](LICENSE). The two fonts have their own open licence, in [licences/](licences/).
