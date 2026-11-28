// Giblet's Great Escape — hand-in program for turkey-run-game-01.
// Copies game/ and screenshots/ from this repository to the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Node 22, standard library only.
// Runs twice; both runs write identical bytes.
//
// Sandbox safety (proven twice this week on other entries): NEVER delete
// the output directory itself. In the grader sandbox it is grader-owned
// and removing it throws EPERM, killing the grade run. Only mkdir it
// (recursive) and overwrite its contents in place; write exactly one
// file, the dossier, to the grader-provided path — no bare CWD writes.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

// The scorer's caps for this bounty (RULES.txt, "The gate").
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTreeInto(srcDir: string, destDir: string): void {
  if (!existsSync(srcDir)) {
    throw new Error(`Giblet hand-in: missing directory ${srcDir}`);
  }
  mkdirSync(destDir, { recursive: true });
  cpSync(srcDir, destDir, { recursive: true });
}

function main(): void {
  const shotsDir = join(REPO_ROOT, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((f) => !f.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`Giblet hand-in: expected 3 or 4 screenshots, found ${shots.length}`);
  }

  // Never delete the output directory itself: in the grader sandbox it is
  // grader-owned and removing it throws EPERM. Just create it if missing
  // and overwrite its contents in place; both runs write identical bytes.
  mkdirSync(OUTPUT_DIR, { recursive: true });

  copyTreeInto(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  copyTreeInto(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`Giblet hand-in: dossier ${dossier.length} bytes`);
}

main();
