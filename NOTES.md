# Dusk Derby — Stick-Figure Soccer 5v5 — build notes

A 5v5 browser soccer game for the make.fun "best soccer game" bounty, built
in two passes. The first pass made a solid night-league game; the second pass
rebuilt its look from three approved style frames, replaced the circle
tokens with animated stick figures, and made the background a live canvas
rendering instead of a static picture. The match simulation itself was kept
exactly as it was — same physics, same timings, same balance.

## What was built

Two teams, five players a side, on a 1280×720 canvas:

- **TIDE** (deep indigo `#2f2a72`), controlled by the player.
- **SUN** (vermilion coral `#e8533f`), controlled by the AI.

A match lasts 3 minutes: two 90-second halves, a half-time panel, and a
full-time screen that lists who scored. The scoreboard and clock are always
visible, and a goal triggers a celebration banner and arms-up players.

Every player is a stick figure drawn from the match state: a round dark-ink
head, a team-coloured capsule torso carrying the shirt number, and thin
ink limbs. The poses are driven by what the player is actually doing —
running with alternating strides and a forward lean, dribbling with short
quick steps over the ball, winding up and following through on a shot,
lunging low into a tackle, going horizontal with white gloves for a
goalkeeper dive, and jumping with arms raised after a goal.

## The three themes

All three themes are always in the build and can be switched at any moment,
on the title screen, with keys `1` / `2` / `3` or `T`, or with
`?theme=dusk|ink|arcade`. The choice is saved and restored on the next visit.
Switching a theme only repaints the scene; the simulation does not restart
and the balance does not change.

- **A · Dusk Derby (default).** A seaside sunset: a pulsing sun, a band of
  sea with four drifting wave arcs, a lighthouse whose beam sweeps the
  stands, swaying bunting and glowing paper lanterns, and a terracotta sand
  pitch. The scoreboard looks like a cream ticket stub, and goals burst
  into lantern glow and bunting confetti.
- **B · Ink Derby.** Sumi-e on rice paper: a cream ground with seeded paper
  grain, layered indigo waves drifting along the left edge, a vermilion sun
  with rotating rays, a distant mountain, drifting ink splatters, and a
  vermilion seal stamp. Goals arrive as a vermilion ink splash with brush
  petals.
- **C · Retro Arcade.** A teal pitch with scrolling mustard diagonal
  stripes, a pulsing halftone dot grid, bobbing Memphis triangles and
  starbursts, and a bold hot-pink frame. Goals fire a big starburst banner.

## Dynamic background

Nothing in the scenery is a picture file. Every theme draws its background
fresh each frame from the elapsed time: waves drift, the lighthouse beam
sweeps, lanterns sway, ink splatters float, stripes scroll and the halftone
grid pulses. Two frames taken seconds apart are visibly different, which is
how this was checked — the background moves even when nobody touches the
controls.

## Controls and modes

- Move with arrow keys or WASD; hold `Space` to charge a shot and release
  to shoot; `X` passes; `P` pauses; `R` restarts; click to kick off and
  to aim.
- `?demo=1` plays a full match by itself, which is how the balance numbers
  below were produced. `?seed=N` replays the same match from a fixed seed,
  and `?shot=name` stages a pose for screenshots.
- Sound is WebAudio (kick, whistle, crowd swell) and can be muted.
- Desktop keyboard and mouse only.

## Files

- `main.ts` — bounty entrypoint. It stages `game/` and `screenshots/` into
  `/output` (or `MAKEFUN_OUTPUT_DIR` locally) and calls `buildDossier` from
  `vendor/makefun-game.ts` with the gate caps to write a deterministic
  `makefun/dossier/v1` `dossier.json`.
- `game/index.html` — the page: a 1280×720 canvas and a screen-reader-only
  status line (announcements never show as a caption bar in screenshots).
- `game/src/main.js` — the 60 Hz loop, screens (title, play, paused,
  half-time, full-time), theme switching, demo mode and staged shots.
- `game/src/world.js` — the match simulation: kickoff, passing, shooting,
  goalkeeper saves, goals, halves and full time. Untouched since the first
  pass, so the balance is identical.
- `game/src/render.js` — stick-figure drawing, scoreboard, banners and the
  per-theme chrome around the pitch.
- `game/src/themes.js` — the three looks: palette, pitch, live background
  and goal burst for each theme.
- `game/src/config.js` — teams, pitch, timings and physics constants.
- `game/src/input.js`, `game/src/audio.js`, `game/src/random.js`,
  `game/src/shots.js` — input mapping, sound engine, seeded random, and
  staged screenshot poses.
- `vendor/makefun-game.ts` — the bounty kit file, unchanged.
- `screenshots/` — four real frames: kickoff (Dusk, 0–0), open play (Ink,
  2–0), a goal (Arcade, 1–0, starburst and scorer shown), and full time
  (Dusk, 2–3, scorers listed).

## Verification

- Ten seeded demo matches finished 3–2, 1–2, 3–1, 1–3, 1–0, 1–0, 2–3, 2–0,
  0–0 and 0–1: home 1.4 goals a match, away 1.2, 2.6 goals a match overall.
  The same seeds give the same finals in every theme.
- Four screenshots at 1280×800 with zero console errors and zero external
  requests; keyboard play, theme keys, pause/restart, the demo clock and the
  half-time panel were all exercised live.
- `node --check` passes on all nine game modules, and `main.ts` runs twice
  into `MAKEFUN_OUTPUT_DIR` producing byte-identical dossiers.
- `vendor/makefun-game.ts` is byte-identical to the kit, and `game/` makes
  no network calls and uses no `fetch`, `eval`, workers or cookies.

## Honest caveats

- The Ink pitch is deliberately pale and quiet in stills; the stick figures
  read small at 1280×800 and show best in goal and celebration frames.
- The goalkeeper dive is implemented but no screenshot caught it — it only
  fires on fast close-range shots.
- Audio was checked by reading the code only; headless runs are silent.
- The largest screenshot (the Arcade goal frame) is 231 KB, inside the
  256 KiB cap, but only just — do not re-encode it at a higher quality.
