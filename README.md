# Duskwharf Angler

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/DigitalDreams-Px/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/DigitalDreams-Px/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entered in the make.fun bounty **Make the best fishing game**:
https://make.fun/bounty/best-fishing-game-20261213-1200

One five-minute day on the lantern wharf, dawn to dusk. Three spots (Reed Shallows,
Lantern Wharf, Ember Channel), twelve original species, and Old Lanternjaw waiting
for the lamps to be lit.

## How it plays

- **Aim and cast** — hold SPACE or the mouse to charge, ← → sets the arc, release to
  throw. Wind drifts a long cast; a longer cast reaches deeper, heavier water.
- **Read the bite** — nibbles dip the bobber, a real bite plunges it inside a strike
  ring. Strike inside the gold window for a perfect hook-set.
- **Play the tension** — hold to reel, ease off when the fish telegraphs a surge, and
  never leave the line slack. The rod's bend and the gauge tell the same story.
- **The day** — weather fronts, a dawn-to-dusk clock that changes what bites, wharf
  quests, a tackle shop (rod, line, lure, lantern) and a twelve-species catch log.
- **Sound** — every splash, reel click and jingle is synthesised with WebAudio.

Keyboard and mouse. `1/2/3` change spot, `B` shop, `L` log, `H` help, `P` pause,
`M` mute. No network requests, no external assets: everything is drawn and sounded
from the files under `game/`.

## Run it

Serve `game/` with any static server, or from this directory:

```
node serve.ts        # then open http://localhost:8080
```

Hand-in (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `game/src/main.js` — game state, casting, bite and fight logic, rendering
- `game/src/species.js` — spots and the twelve-species catalogue
- `game/src/scenery.js` — day-cycle sky, hills, water, wharf and weather
- `game/src/fish-art.js` — procedural fish portraits per species
- `game/src/angler.js` — Wren and her bending rod
- `game/src/tackle-shop.js` — gear tiers and the quest board
- `game/src/ui.js` — HUD, title, shop, log, catch card and results panels
- `game/src/audio.js` — WebAudio synthesis, no audio files
- `game/src/random.js` — seeded RNG and easing helpers
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed; see `LICENSE`.
