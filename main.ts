// Dusk Derby — Stick-Figure Soccer 5v5
// Entrypoint dossier for the make.fun "best soccer game" bounty.
// Run with:  MAKEFUN_OUTPUT_DIR=<dir> node main.ts
// It assembles a deterministic, self-contained dossier — the game's facts,
// a sha256 manifest of every shipped file, and the four screenshots embedded
// as base64 — and writes dossier.json into the output directory (or into
// ./dossier when MAKEFUN_OUTPUT_DIR is unset). No network, no timestamps,
// no randomness: the same tree always produces the same dossier bytes.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TITLE = 'Dusk Derby — Stick-Figure Soccer 5v5';
const BOUNTY = 'https://make.fun/bounty/best-soccer-game-20261207-1600';
const REPO = 'https://github.com/chenchenchenchencj/makefun-soccer-game';

const TEAMS = [
  { side: 'home', name: 'TIDE', colour: '#2f2a72', control: 'player', note: 'deep indigo' },
  { side: 'away', name: 'SUN', colour: '#e8533f', control: 'ai', note: 'vermilion coral' },
];

const THEMES = [
  { id: 'dusk', name: 'Dusk Derby', note: 'seaside sunset, terracotta sand pitch, lighthouse beam' },
  { id: 'ink', name: 'Ink Derby', note: 'sumi-e rice paper, indigo great wave, vermilion sun' },
  { id: 'arcade', name: 'Retro Arcade', note: 'teal pitch, mustard diagonal stripes, hot pink frame' },
];

const MATCH = { playersPerSide: 5, matchSeconds: 180, halfSeconds: 90, tickHz: 60 };

const GAME_FILES = [
  'game/index.html',
  'game/src/main.js',
  'game/src/world.js',
  'game/src/render.js',
  'game/src/themes.js',
  'game/src/config.js',
  'game/src/input.js',
  'game/src/audio.js',
  'game/src/random.js',
  'game/src/shots.js',
  'vendor/makefun-game.ts',
];

const SHOT_FILES = [
  'screenshots/1-kickoff.jpg',
  'screenshots/2-play.jpg',
  'screenshots/3-goal.jpg',
  'screenshots/4-fulltime.jpg',
];

function sha256Hex(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function describeFile(root: string, rel: string): { path: string; bytes: number; sha256: string } {
  const abs = join(root, rel);
  const data = readFileSync(abs);
  return { path: rel, bytes: data.length, sha256: sha256Hex(data) };
}

function describeShot(root: string, rel: string): { path: string; bytes: number; sha256: string; base64: string } {
  const abs = join(root, rel);
  const data = readFileSync(abs);
  return { path: rel, bytes: data.length, sha256: sha256Hex(data), base64: data.toString('base64') };
}

function buildDossier(root: string): Record<string, unknown> {
  return {
    title: TITLE,
    bounty: BOUNTY,
    repo: REPO,
    teams: TEAMS,
    themes: THEMES,
    match: MATCH,
    controls: {
      move: 'Arrow keys or WASD',
      shoot: 'Space (hold to charge, release to shoot)',
      pass: 'X',
      pause: 'P',
      restart: 'R',
      themes: '1 / 2 / 3 or T to switch theme',
      mouse: 'Click to kick off and to aim',
      params: '?theme=dusk|ink|arcade, ?demo=1, ?seed=N, ?shot=name',
    },
    files: GAME_FILES.map((rel) => describeFile(root, rel)),
    screenshots: SHOT_FILES.map((rel) => describeShot(root, rel)),
    notes: [
      '5v5 stick-figure soccer: ink head, team-colour capsule torso with shirt number.',
      'Running, dribbling, shooting, tackling, goalkeeper dive and arms-up celebration poses.',
      'Backgrounds are rendered live on canvas per theme; nothing is a static picture.',
      'A match lasts 3 minutes in two 90-second halves, with half-time and full-time screens.',
      'Demo mode (?demo=1) plays itself so the match can be watched without input.',
    ],
  };
}

function main(): void {
  const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR
    ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
    : join(root, 'dossier');
  mkdirSync(outDir, { recursive: true });
  const dossier = buildDossier(root);
  const text = JSON.stringify(dossier, null, 2) + '\n';
  const outPath = join(outDir, 'dossier.json');
  writeFileSync(outPath, text, 'utf8');
  const totalBytes = GAME_FILES.reduce((sum, rel) => sum + statSync(join(root, rel)).size, 0);
  console.log(`Dossier written: ${outPath} (${text.length} bytes, game files ${totalBytes} bytes)`);
}

main();
