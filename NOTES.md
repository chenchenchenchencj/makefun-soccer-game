# Dusk Derby — Stick-Figure Soccer 5v5 — build notes (agy-v2)

Built from the previous winner pack (`submission/`, "Neon Tide Soccer — Night
League") by Antigravity (agy 1.5.25, Gemini 4 Neon High), then play-tested and
bug-fixed by hand. `submission/` was copied here first and never modified.
NOT submitted, no repo created, no payment made.

## What was built

Original 5v5 browser soccer game, "Dusk Derby — Stick-Figure Soccer 5v5":
TIDE (deep indigo #2f2a72, you) vs SUN (vermilion coral #e8533f, AI), with
THREE switchable animated visual themes and stick-figure players in all of
them. Default theme is A · Dusk Derby.

- `game/src/themes.js` (925 lines, NEW): `THEMES`, `THEME_ORDER`,
  `DEFAULT_THEME = 'dusk'`, `resolveTheme`, `drawThemeBackground`,
  `drawThemePitch`, `drawThemeGoalBurst`. All time-driven (`t = elapsed`):
  - A · Dusk Derby: sunset sky + pulsing sun, sea band with 4 drifting wave
    arcs, lighthouse with sweeping beam, swaying bunting + glowing paper
    lanterns, terracotta sand pitch with drifting dune wave arcs, cream
    ticket-stub scoreboard, lantern glow + bunting confetti on goals.
  - B · Ink Derby: rice-paper cream, seeded paper grain, layered indigo
    Great Wave drifting along the left edge, vermilion sun with rotating
    rays, Mount Fuji, drifting ink splatters, vermilion hanko seal,
    brush-frame scoreboard, vermilion ink-splash GOAL! + brush petals.
  - C · Retro Arcade: cream surround, scrolling diagonal mustard stripes,
    pulsing halftone dot grid, bobbing Memphis triangles/starbursts, bold
    hot-pink frame, teal pitch with scrolling mustard stripes, chunky
    teal/pink/mustard scoreboard, starburst GOAL! banner.
- `game/src/render.js` (937 lines, rebuilt player drawing + themed chrome):
  stick figures everywhere — round dark-ink head, team-coloured capsule
  torso with white shirt number, thin dark-ink limbs. Poses driven purely
  from existing `world.js` fields + renderer-local timers: running (legs
  mid-stride, alternating via stride phase, lean + bounce), dribbling
  (quicker short steps, leaning over the ball, foot tapping at the ball),
  shooting (wind-up while charging, kick follow-through), tackling (low
  lunge), GK dive (body horizontal along dive velocity, white gloves),
  celebration (arms-up jumps after a goal), idle (gentle bob). Controlled
  player keeps ring + arrow. Per-theme scoreboard, GOAL! banner, title /
  pause / half-time / full-time screens, and per-theme goal celebration.
- `game/src/config.js`: ONLY team names/colours changed (TIDE #2f2a72 /
  SUN #e8533f) + `THEME_KEY` / `DEFAULT_THEME_ID` added. All physics,
  geometry, timers untouched.
- `game/src/main.js`: `?theme=dusk|ink|arcade` param (invalid falls back to
  dusk), keys 1/2/3 switch theme anywhere, T cycles, title-screen theme
  picker (clickable), ~1.6 s theme toast, localStorage persistence under
  `dusk-derby.theme` (try/catch guarded), `window.__theme` exposed.
  `?shot=`, `?demo=1`, `?seed=`, `window.__shotReady`, `window.__match`
  all kept. 180 s match (2 × 90 s halves), clock, scoreboard, WebAudio
  sounds (unchanged `audio.js`).
- `game/src/world.js`: BYTE-IDENTICAL to `submission/` (verified by diff).
  Balance is therefore preserved exactly, not re-tuned.
- `README.md` updated (name, teams, themes, controls). `NOTES.md` (this
  file) written by hand after testing. `main.ts`, `vendor/`, `.makefun/`,
  `LICENSE` untouched.

## Files

| File | Lines | Bytes |
| --- | --- | --- |
| game/index.html | 64 | 1,842 |
| game/src/audio.js | 251 | 7,539 |
| game/src/config.js | 159 | 4,069 |
| game/src/input.js | 216 | 4,945 |
| game/src/main.js | 437 | 12,154 |
| game/src/random.js | 23 | 656 |
| game/src/render.js | 937 | 41,244 |
| game/src/shots.js | 101 | 3,035 |
| game/src/themes.js | 925 | 35,907 |
| game/src/world.js | 1,259 | 43,159 |
| **Total game/** | **4,372** | **154,550** |

Screenshots (1280×800 JPEG, under the 256 KiB cap): `1-kickoff.jpg`
149,145 B (dusk title/kickoff, theme picker), `2-play.jpg` 111,846 B (ink,
2-0 at 02:33), `3-goal.jpg` 231,434 B (arcade, GOAL! starburst, #9
K. VANCE, ball in net, celebrations), `4-fulltime.jpg` 135,273 B (dusk,
FULL TIME 2-3 with scorers, shots 34-10, saves 1-2).

## Balance measurements (Node sim, world.js untouched)

10-seed AI-vs-AI demo finals — IDENTICAL to the previous winner's numbers:
3-2, 1-2, 3-1, 1-3, 1-0, 1-0, 2-3, 2-0, 0-0, 0-1 (home 1.4 – away 1.2;
26 goals in 10 matches, 2.6/match). Shots typically 23-35 vs 7-15,
saves 0-7, passes 56-118 per side. Human-holds-Right from kickoff:
first goal 17.8 s / 27.4 s / none in 30 s (seeds 7 / 3 / 11) — the
kickoff insta-goal fix from the previous round still holds.

## Fixes after testing (measured, not assumed)

1. **Arcade pitch dark-hourglass bug (critical, fixed).** First screenshot
   run showed the arcade pitch covered by a huge dark hourglass/bowtie
   (sampled pitch pixels (11,55,61) instead of bright teal (13,148,141)).
   Bisected with offscreen-canvas probes: the culprit was the halftone
   corner-dot loop in `drawThemePitch` (arcade branch) — four `ctx.arc()`
   calls in ONE path followed by a single `ctx.fill()`. Canvas joins
   consecutive arcs in a path with straight lines, so the fill painted
   the bowtie between the four corner dots (accumulating over 21 loop
   iterations to near-opaque dark). Fixed by giving every dot its own
   `beginPath()`/`arc()`/`fill()`. Same latent pattern fixed in two more
   places: the three pitch centre/penalty spots in `drawPitchLines`
   (`render.js`, collinear so harmless, fixed anyway) and the two ink
   blobs behind the ink GOAL! banner (`render.js`, would have painted a
   diagonal band across the banner). After the fix, offscreen probes show
   only bright teal (13,148,141) + mustard (238,186,36) on the arcade
   pitch, and all arcade screenshots are clean.
2. **"Slow clock after resume" — not a bug.** Two early measurements
   showed the clock advancing only ~0.2-0.6 s per 3 s after unpausing.
   A 500 ms time series proved the game runs at full real time (elapsed
   +0.5 s per 0.5 s wall time); the slow windows were goal celebrations
   (phase `goal`, clock correctly frozen for ~2.4 s) overlapping the
   measurement window while the unattended match scored. Pause itself
   verified frozen (delta 0.0 over 1 s) and resume verified.

## Measured test results

All measured on 2026-12-08 from the actual files (Node v24.22.1, Muse
Browser 158 headless via CDP; `file://` URLs used because Chrome 158
blocks `http://localhost` navigations from `about:blank` with
ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS — the game itself makes no
network requests at all).

- `node --check`: all 9 `game/src/*.js` modules pass.
- `diff` world.js vs `submission/`: byte-identical. `diff` config.js vs
  `submission/`: only team names/colours + theme constants. `diff`
  vendor/makefun-game.ts vs kit: identical.
- No `http(s)://`, `fetch(`, `Worker`, `serviceWorker`,
  `document.cookie`, `eval` anywhere in `game/` (grep, 0 hits).
- Screenshots (4 staged, `?shot=` + `seed=7`, 1280×800, `window.__shotReady`
  true for all): kickoff dusk 0-0 03:00 title + theme picker; play ink
  2-0 02:33; goal arcade 1-0 02:49 GOAL! banner + scorer; fulltime dusk
  2-3 00:00 FULL TIME + scorers. Zero console errors, zero external
  requests across all four shots plus live, demo, halftime and pause runs.
- Live keyboard test: title → Space starts match; clock ticks in real
  time (time series verified); holding ArrowRight moves the ball
  (ball [628,166] after ~3 s); keys 1/2/3 and T switch themes
  (`window.__theme` dusk → ink → arcade, title re-skins, toast shows);
  P pauses (PAUSED overlay, clock frozen), P/Space resumes; R restarts
  (clock back to 180, phase kickoff).
- Demo mode: clock 180 → 175 over 5 s; two demo frames 3 s apart differ
  (background animates: stripes scroll, halftone pulses). Note: staged
  `?shot=` scenes are frozen snapshots by design — animation is verified
  in live/demo mode, not in shot scenes.
- Half-time: non-demo panel verified (HALF TIME, TIDE 0-0 SUN, shots /
  saves / passes, "PRESS SPACE OR CLICK FOR 2ND HALF"); Space starts
  2nd half (phase play, clock 89.65). Demo half-time shows HALF TIME on
  the scoreboard and auto-continues.
- Goal banners verified in all three themes (dusk ticket, ink brush,
  arcade starburst) with scorer line, ball in net, celebrating
  arms-up stick figures.
- `main.ts`: `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0, writes
  `out/dossier.json` (997,292 bytes, under the 1.5 MiB cap). Two runs
  produce byte-identical output trees (`diff -r` clean).

## Environment quirks (for the next session)

- agy in print mode needs `--dangerously-skip-permissions` or it dies
  immediately ("a tool required the read_file permission that headless
  mode cannot prompt for"). Invocation used:
  `agy -p "$(cat /tmp/agy-v2-prompt.txt)" --model gemini-4-neon-high --dangerously-skip-permissions --print-timeout 0s`
  (build took ~13 min; prompt at `/tmp/agy-v2-prompt.txt`).
- Headless Chrome 158 blocks `http://localhost` page loads from a CDP
  `Page.navigate` issued from `about:blank` (Local Network Access
  check); `--disable-web-security` did NOT lift it. `file://` URLs with
  `--allow-file-access-from-files` work for the ES-module game.
- The VM is small (1.5 shared CPUs): several concurrent headless
  Chromes push load average above 3 and slow everything; test with one
  Chrome instance at a time and kill stale ones afterwards.
- Theme choice persists in localStorage (`dusk-derby.theme`): a reused
  Chrome profile opens on the last-used theme, not dusk. Fresh profiles
  (and the grader) get dusk by default; `?theme=` always overrides.

## Caveats / open points

- The ink pitch is deliberately pale/empty (rice paper with faint brush
  washes); it reads quieter than the dusk and arcade themes in stills,
  though the wave, sun, Fuji and seal carry it.
- `3-goal.jpg` is 231,434 bytes — under the 256 KiB cap but the largest
  of the four; if the cap were lower it would be the first to re-encode.
- Stick figures are small at 1280×800 (same scale as the previous
  winner's players); numbers are legible and poses read clearly in the
  goal/celebration frames, less so at a glance mid-play.
- Goal celebrations show the scoring team's players with arms up; the
  GK dive pose is implemented (horizontal body + white gloves on
  `diveTimer`) but was not captured in a screenshot — it triggers only
  on fast close-range shots.
