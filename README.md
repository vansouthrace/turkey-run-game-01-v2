[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/vansouthrace/turkey-run-game-01-v2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/vansouthrace/turkey-run-game-01-v2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Feathered Fugitive — The Great Thanksgiving Escape

A complete, original turkey escape game for the [make.fun bounty "Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01). Thanksgiving is coming, the oven is hot, the carving knife is sharp, and Farmer Gus is right behind you. Run through **6 stages** — Farmyard, Barn, Cornfield, Orchard, Farmhouse Kitchen, Forest Freedom — dodge ovens, fences, hay bales and flying carving knives, outrun the guard dog, and escape into the forest before Gus catches you.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No network requests, no build step — all art is drawn on canvas and all sound is synthesized live with WebAudio.

| Control | Action |
|---|---|
| `Space` / `↑` / `W` / click | Jump (press again mid-air for a double jump) |
| `↓` / `S` | Duck under flying carving knives |
| `Shift` / `X` / right-click | Dash burst — smash through ground hazards, gain ground on Gus |
| `P` / `Esc` | Pause |
| `M` | Mute |
| `R` | Restart from an end screen |

On-screen Jump / Duck / Dash buttons work with mouse and touch too.

## The chase

Farmer Gus never stops. Every stumble lets him close in — watch the **FARMER danger meter** in the HUD. Grab **corn** to pull ahead, a **golden feather** for 2× score and speed, an **apron shield** to block one hit, or a **straw decoy** to send Gus chasing a fake turkey. You have 3 lives; lose them all (or let Gus grab you with none left) and it's dinner time. Clear all 6 stages to escape.

## Features

- 6 stages with rising speed, denser hazards and new enemies (guard dog from stage 3, ovens everywhere in the kitchen)
- 5 hazard types: fences, hay bales, hot ovens, flying carving knives, guard dog — plus the ever-closing farmer
- 4 power-ups: corn, golden feather, apron shield, straw decoy
- Delta-time game loop, double jump, dash with cooldown, ducking, screen shake, feather/dust particles, floating score text, squash-and-stretch turkey animation
- Synthesized WebAudio sound: gobbles, barks, knife whooshes, pickups, fanfares and a bouncy background music loop — no audio files
- Title screen, live HUD (score, distance, lives, stage progress, danger meter, active power-ups), caught/escaped end screens with stats and restart
- Parallax scenery per stage (farmyard, barn, cornfield, orchard, kitchen, forest)

## Screenshots

The four images in `screenshots/` are real renders of this game's own code in headless Chrome (cover first: gameplay with HUD, then title, escaped, and caught). The game supports `?shot=title|play|end|caught` URL parameters that pose it into those states for capture; normal play never uses them.

## Run it locally

```sh
# Play in a browser (any static server works):
cd game && python3 -m http.server 8123
# then open http://localhost:8123/

# Build the submission output:
MAKEFUN_OUTPUT_DIR=/tmp/ff-out node main.ts
```

## Files

- `game/index.html` — the game page
- `game/style.css` — HUD, overlays and buttons
- `game/src/config.js` — stages, tuning, power-up and hazard catalogues
- `game/src/audio.js` — WebAudio synth (SFX + music loop)
- `game/src/input.js` — keyboard, mouse and touch input
- `game/src/world.js` — simulation: turkey, farmer, dog, spawning, collisions, stages
- `game/src/render.js` — canvas drawing: scenery, actors, hazards, particles
- `game/src/shots.js` — `?shot=title|play|end|caught` posing for screenshots
- `game/src/main.js` — game loop, screens, HUD
- `main.ts` — copies `game/` + `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (title, gameplay, escaped, caught)

## License

MIT — see [LICENSE](LICENSE).
