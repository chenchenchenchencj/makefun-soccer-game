[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/chenchenchenchencj/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/chenchenchenchencj/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Dusk Derby — Stick-Figure Soccer 5v5

An original 5v5 browser stick-figure soccer game for the make.fun bounty
“Make the best soccer game” (`best-soccer-game-20261207-1600`).
**TIDE** (deep indigo, you) vs **SUN** (vermilion coral, AI) with **three
switchable animated visual themes**:

- **A · Dusk Derby** (`1` / `?theme=dusk`, default) — seaside sunset,
  terracotta sand pitch with drifting wave arcs, rotating lighthouse beam,
  swaying paper lanterns & bunting, ticket-stub scoreboard.
- **B · Ink Derby** (`2` / `?theme=ink`) — sumi-e rice-paper pitch,
  layered indigo Great Wave, vermilion sun with rotating rays, Mount Fuji
  silhouette, hand-brushed indigo borders, vermilion ink-splash goal banner.
- **C · Retro Arcade** (`3` / `?theme=arcade`) — teal pitch with scrolling
  diagonal mustard stripes, pulsing halftone dots, hot-pink comic border,
  chunky arcade scoreboard, starburst GOAL! banner.

Plain static files, no build step, no network requests, no external
libraries — Canvas 2D + synthesised WebAudio only.

## Play

Serve `game/` with any static server and open `game/index.html`
in desktop Chrome, or just open the file directly:

```sh
cd game && python3 -m http.server 8129
# open http://localhost:8129/index.html
```

- **WASD / Arrow keys** — move (auto-switches to the outfield player
  nearest the ball)
- **Space (hold, release)** — charged shot (hold to charge; without the
  ball it tackles)
- **X or click a teammate** — pass; **click the pitch** — move there
- **Shift** — sprint (drains stamina), **P** — pause, **R** — restart,
  **M** — mute, **1 / 2 / 3** — switch theme (Dusk / Ink / Arcade),
  **T** — cycle theme, **Enter/Space** — confirm on menus

A match is 3 minutes (2 × 90-second halves) with a live scoreboard and
clock, half-time and full-time screens, goal celebrations, and
“press R to play again”. `?demo=1` runs an AI-vs-AI attract mode.

## Screenshot scenes (deterministic, seeded)

`?shot=kickoff | play | goal | fulltime` (add `&theme=dusk|ink|arcade` and `&seed=N`) stages that
scene from the real rules and sets `window.__shotReady` when painted.
The four screenshots in `screenshots/` were taken this way in headless
Chrome at 1280×800: `1-kickoff.jpg` (title/kickoff), `2-play.jpg`
(mid-match 2–0), `3-goal.jpg` (GOAL! banner), `4-fulltime.jpg`
(full-time 2–3 with scorers).

## Files

| Path | What it does |
| --- | --- |
| `main.ts` | Node 22 hand-in: copies `game/` + `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts` |
| `vendor/makefun-game.ts` | Kit library, unchanged |
| `game/index.html` | Page shell, canvas, inline CSS, loads `./src/main.js` |
| `game/src/config.js` | Field, teams (TIDE vs SUN), rosters, physics constants, theme keys |
| `game/src/themes.js` | Three switchable animated themes (Dusk Derby, Ink Derby, Retro Arcade) |
| `game/src/random.js` | Seeded RNG (mulberry32) |
| `game/src/world.js` | Pure rules: physics, goals, tackles, stamina, shots, passes, GK dives, AI, auto-switch, demo mode |
| `game/src/input.js` | Keyboard + mouse input, shot-charge handling |
| `game/src/audio.js` | Synthesised WebAudio: kicks, passes, whistle, goal cheer, crowd |
| `game/src/render.js` | Canvas drawing: stick-figure players with poses, themed pitches, rippling nets, scoreboards, overlays |
| `game/src/shots.js` | Deterministic `?shot=` scene staging via real simulation |
| `game/src/main.js` | Boot + fixed 60 Hz loop, theme switching/persistence, screens, `window.__shotReady` / `window.__match` / `window.__theme` |
| `screenshots/` | 4 real renders (JPEG, 1280×800) |
| `LICENSE` | MIT, Copyright 2026 Chen Liangyu |
| `NOTES.md` | What was built, measured test results, known limitations |

## Test

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
node --check game/src/*.js 2>/dev/null; node /tmp/sim.mjs  # (see NOTES.md)
```

Run it twice and compare `out/dossier.json` — the two runs must be
byte-identical.
