import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modules = ['src/core.js', 'src/progression.js', 'src/runtime.js', 'src/bosses.js', 'src/combat.js', 'src/upgrades.js', 'src/world.js', 'src/render.js', 'src/input.js'];
const bundle = (await Promise.all(modules.map(path => readFile(resolve(root, path), 'utf8')))).join('\\n');
const outputPath = resolve(root, 'game.js');
if (process.argv.includes('--check')) {
  const current = await readFile(outputPath, 'utf8');
  if (current !== bundle) {
    console.error('game.js is out of date. Run: node scripts/build.mjs');
    process.exitCode = 1;
  } else {
    console.log('Game bundle matches all source modules.');
  }
} else {
  await writeFile(outputPath, bundle);
  console.log('Built game.js from ' + modules.length + ' source modules.');
}
