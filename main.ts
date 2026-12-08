// Pocket Cup — the hand-in program (Node 22, standard library only).
//
// The game itself is the game/ folder beside this file: plain static files a desktop
// browser plays offline. This program hands it in: it copies game/ and screenshots/
// into the output directory and writes dossier.json there with the vendored make.fun
// library, exactly as the grader will rebuild it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for a game entry: the dossier text budget shapes the bytes, the rest
// refuse up front what the sealed scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`pocket-cup: game/, screenshots/ and dossier.json (${dossier.length} bytes) handed in to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`pocket-cup: the dossier was refused: ${err.message}`);
    console.error('Fix the files it names, then run this again locally before submitting.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
