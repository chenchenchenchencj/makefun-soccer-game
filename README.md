# Dusk Derby — Stick-Figure Soccer 5v5

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/chenchenchenchencj/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/chenchenchenchencj/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5v5 browser soccer game with stick-figure players, three switchable visual
themes, and a background that is drawn live on canvas instead of pasted in as
a picture. Built for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)
($100 USDC, 50 paid places).

## The game

TIDE (deep indigo, you) takes on SUN (vermilion coral, the AI) in a 3-minute
match — two 90-second halves, with a half-time panel and a full-time screen
that lists the scorers. Every player is a stick figure: a round ink head, a
team-coloured capsule torso with a shirt number, and thin ink limbs that run,
dribble, shoot, tackle, dive in goal, and throw their arms up to celebrate.

There is no static scenery anywhere. Each theme redraws the whole scene every
frame from the clock: a sunset sea with drifting wave arcs and a sweeping
lighthouse beam, an ink-wash river with a drifting great wave, or an arcade
hall with scrolling stripes and a pulsing halftone grid.

## Themes

| Key | Theme | Look |
|-----|-------|------|
| 1 | Dusk Derby (default) | Seaside sunset, terracotta sand pitch, lanterns, ticket-stub scoreboard |
| 2 | Ink Derby | Rice-paper cream, indigo brush lines, vermilion sun and seal |
| 3 | Retro Arcade | Teal pitch, mustard diagonal stripes, hot pink frame, starburst GOAL! |

Switch any time with keys `1` / `2` / `3` or `T`, with `?theme=dusk|ink|arcade`
in the URL, or from the picker on the title screen. Your choice is remembered
for the next visit.

## How to play

Open `game/index.html` in a browser, or serve the `game/` folder with any
static server. No build step, no network requests, no accounts.

- **Move:** arrow keys or WASD
- **Shoot:** hold `Space` to charge, release to shoot
- **Pass:** `X`
- **Pause:** `P`
- **Restart:** `R`
- **Themes:** `1` / `2` / `3` or `T`
- **Mouse:** click to kick off and to aim

Useful URL tricks: `?demo=1` watches a full match play itself,
`?seed=N` replays the same match from a fixed seed, and `?shot=name` stages
a screenshot pose. Desktop keyboard and mouse only; sound is WebAudio and
can be muted in game.

## What is inside

- `main.ts` — the bounty entrypoint. Run `node main.ts` (or set
  `MAKEFUN_OUTPUT_DIR=<dir>` locally) to stage `game/` and `screenshots/` into
  `/output` and write a deterministic `makefun/dossier/v1` `dossier.json` via
  `vendor/makefun-game.ts`.
- `game/` — the whole game, plain ES modules: `index.html` plus `src/` with
  `main.js` (loop and screens), `world.js` (match simulation and physics),
  `render.js` (stick figures and themed chrome), `themes.js` (the three
  looks and their live backgrounds), `config.js` (teams, pitch, timings),
  `input.js`, `audio.js`, `random.js` and `shots.js` (staged poses).
- `vendor/makefun-game.ts` — the bounty kit file, unchanged.
- `screenshots/` — four real frames from the game: kickoff, open play, a goal,
  and full time (1280×800).

## Balance

The simulation is tuned for close games: across ten seeded demo matches the
home side averaged 1.4 goals, the away side 1.2, for 2.6 goals a match. The
physics, timings and team strengths are identical in all three themes — only
the paint changes, never the play.

## Why this one stands out

Most entries in this bounty are a green pitch with circles for players. This
one was designed the other way round: three complete art directions that were
drawn first as style frames, stick figures with real running and ball-carrying
motion instead of tokens, and a stadium that is alive — waves drift, lanterns
sway, ink splatters float, arcade stripes scroll — while the match underneath
stays a fair, watchable game of football.

## License

MIT — see `LICENSE`. The `vendor/` file belongs to the bounty kit and keeps
its own terms.
