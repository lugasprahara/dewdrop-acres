// Dewdrop Acres — hand-in program (Node 22, standard library only).
//
// The game itself lives in game/ as plain static files (game/index.html plus
// its ES modules) that a desktop browser plays offline. This program hands
// the entry in: it copies game/ and screenshots/ from beside this file into
// the output directory and writes dossier.json there with buildDossier from
// the vendored make.fun library, so the judge reads exactly the files and
// screenshots that ship in this repository.
//
// In the grader the output directory is /output; outside it, set
// MAKEFUN_OUTPUT_DIR to a folder of your choice:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program writes the same bytes on every run.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the sealed gate applies to a game entry: dossier source text is
// capped, screenshots are at most 4 files of at most 256 KiB each, and game/
// holds at most 993 entries, 48 MiB in all, with no path over 1,000 bytes.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, gateCaps));
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // The gate would refuse this entry; say why in plain words and fail, so a
    // local run shows the problem before anything is submitted.
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
