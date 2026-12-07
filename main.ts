/* Harbor Cup Soccer — entry program (make.fun program/v1).
 *
 * Copies game/ and screenshots/ from this repository into the output
 * directory and writes output/dossier.json with buildDossier from
 * vendor/makefun-game.ts. Node 22, standard library only.
 *
 * Every path is resolved relative to this script file, never the
 * working directory, and the output directory is only ever created
 * and written into — never deleted (it is a mount point in the grader).
 */
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

function copyDir(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outputDir, name);
  if (!existsSync(src)) throw new Error('missing in repository: ' + name);
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true, dereference: true });
}

/* Count the regular files copied under a directory, for the run log. */
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) n += countFiles(p);
    else n++;
  }
  return n;
}

mkdirSync(outputDir, { recursive: true });
copyDir('game');
copyDir('screenshots');

const dossier = buildDossier(outputDir, caps);
if (dossier.length === 0) throw new Error('buildDossier wrote an empty dossier');
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
console.log('copied ' + countFiles(join(outputDir, 'game')) + ' game files and ' +
  countFiles(join(outputDir, 'screenshots')) + ' screenshots');
console.log('wrote ' + dossierPath + ' (' + dossier.length + ' bytes)');
