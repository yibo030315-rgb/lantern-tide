# Lantern Tide — a dawn fishing day

A complete, original fishing game that plays offline in a desktop browser from
static files. No build step, no network, no assets but code: every fish, lantern
and wave is drawn on canvas, every sound is synthesised with WebAudio.

## Play

Serve `game/` with any static server (`node serve.ts`, then
http://localhost:8080) and open `game/index.html`.

- **Cast** — hold SPACE or the mouse; the power bar fills. Release in the white
  "deep!" zone for rarer fish.
- **Bite** — watch the bobber; press the instant "!" flashes to hook.
- **Fight** — hold to reel, release to ease. Keep the tension meter out of the
  red: stop reeling while the fish runs, reel hard while it rests, and follow
  its dashes with A/D or the arrow keys.
- **The day** — 24 casts across six lights (dawn to lantern night) and three
  spots (Old Lantern Pier, Reedshadow Cove, Deep Lantern Reef). Every catch is
  counted and priced in the ledger that stays open beside the water; press S to
  sell the day's worth, B to buy rod / line / lure upgrades, L for the logbook,
  H for help, M for sound. One harbour quest a day pays a bonus.

Twelve original species (Ember Minnow to the Little Leviathan) each favour
certain spots and hours, fight differently, and are worth their weight in the
ledger. Better gear reels faster, holds more tension, and draws rarer fish.

## Layout

- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `game/index.html` + `game/src/{data,render,audio,main}.js` — the game.
- `screenshots/` — cover (dawn fight, ledger open), shop, dusk catch,
  lantern-night reef. `shots.json` lists the `?shot=` scenes that stage them.

MIT licensed; see `LICENSE`.
