# Tidal Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/72-Tupac/tidal-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/72-Tupac/tidal-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Three days on Tidal Lake. A fishing game about reading the water: the hour,
the tide, and the tension in your line decide what bites and whether it
stays on.

![cover](screenshots/1-cover.jpg)

## How to play

- **Cast** — hold `SPACE` or the mouse to charge power, release to throw.
  Where the bobber lands matters: shallows hold small dawn fish, deep water
  holds old carp and catfish.
- **Strike** — when the bobber plunges and the **!** appears, press fast.
- **Fight** — hold to reel, but watch the tension meter. Fish surge in
  bursts; reeling through a surge snaps the line, and letting it go slack
  lets the fish slip the hook. Reel in the calm, give line in the storm.
- **Market** — press `B` (or the Market button) to sell the basket and buy
  better rods, stronger line, and bait that draws rarer fish.
- The day runs 06:00–20:00. At the market bell you sell, upgrade, and sleep.
  Three days, then the final tally.

## The lake keeps a schedule

- **Dawn shallows** — crucian carp on earthworms.
- **Midday deep water** — old carp, especially on sweet corn and a falling tide.
- **Dusk flood tide** — the glowing Moonlight Eel rides in; a glow lure helps.
- Somewhere out there is a **Golden Koi**. It is worth a day's wages.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Structure

- `game/src/world.js` — the clock, tide, cast/bite/fight rules, market logic
- `game/src/species.js` — fish, tackle, and which fish takes which bait
- `game/src/render.js` — canvas painting: sky, water, angler, HUD, market
- `game/src/audio.js` — synthesized WebAudio sound, no audio files
- `game/src/shots.js` — staged scenes for the entry screenshots
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

Built for make.fun's "Make the best fishing game" bounty. MIT licensed.
