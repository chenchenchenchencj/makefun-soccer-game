// Dusk Derby — Stick-Figure Soccer 5v5
// Entrypoint for the make.fun "best soccer game" bounty (best-soccer-game-20261207-1600).
//
// Stages this entry's static browser game (`game/`) and renders (`screenshots/`)
// into the output directory (`/output` inside the grader container, or
// `MAKEFUN_OUTPUT_DIR` when testing locally) and writes `dossier.json` using the
// unchanged bounty kit library (`vendor/makefun-game.ts`).
//
// Local run:
//   MAKEFUN_OUTPUT_DIR=/tmp/dusk-derby-out node main.ts
//
// No network requests, no timestamps, no randomness: identical inputs always
// yield byte-identical `makefun/dossier/v1` output matching the bounty scorer.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  readGameTree,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Exact caps enforced by the bounty's gate.json.
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageDirectory(src: string, dest: string): void {
  if (!existsSync(src)) {
    throw new Error(`Required entry directory is missing: ${src}`);
  }
  if (resolve(src) === resolve(dest)) {
    return;
  }
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
}

function main(): void {
  const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

  mkdirSync(outDir, { recursive: true });
  stageDirectory(join(root, 'game'), join(outDir, 'game'));
  stageDirectory(join(root, 'screenshots'), join(outDir, 'screenshots'));

  const dossierBytes = buildDossier(outDir, GATE_CAPS);
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);

  const tree = readGameTree(join(outDir, 'game'), GATE_CAPS);
  console.log(
    `Dossier written: ${dossierPath} (${dossierBytes.byteLength} bytes, ` +
    `${tree.files.length} game files, ${tree.totalBytes} bytes)`,
  );
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    const limitNote = err.limit ? ` [limit: ${err.limit}]` : '';
    console.error(`main.ts: buildDossier rejected this entry${limitNote}: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
