// SUNSPIRE DRIFT — make.fun entry hand-in (Node 22+, stdlib only).
// Packages static game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output)
// and writes deterministic dossier.json via the vendored makefun-game library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageSunspireEntry(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  const targetShots = join(outDir, 'screenshots');
  mkdirSync(targetShots, { recursive: true });
  const sourceShots = join(repoRoot, 'screenshots');
  if (existsSync(sourceShots)) {
    cpSync(sourceShots, targetShots, { recursive: true });
  }
  const dossierBytes = buildDossier(outDir, DOSSIER_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
}

try {
  packageSunspireEntry();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`SUNSPIRE DRIFT dossier refusal (${err.limit ?? 'rule'}): ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
