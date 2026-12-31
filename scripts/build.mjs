import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modules = ['src/core.js', 'src/runtime.js', 'src/world.js', 'src/bootstrap.js'];
const mirroredModules = ['bosses.mjs', 'combat.mjs', 'input.mjs', 'player-actions.mjs', 'progression.mjs', 'render.mjs', 'upgrade-catalog.mjs', 'upgrade-system.mjs'];
for (const name of mirroredModules) {
  const source = await readFile(resolve(root, 'src', name), 'utf8');
  const target = resolve(root, name);
  if (process.argv.includes('--check')) {
    const current = await readFile(target, 'utf8');
    if (current !== source) throw new Error(name + ' is out of sync with src/' + name + '. Run: node scripts/build.mjs');
  } else {
    await writeFile(target, source);
  }
}
const coreSource = await readFile(resolve(root, 'src/core.js'), 'utf8');
if (!coreSource.includes("import('./storage.mjs')")) throw new Error('Core entry must import local storage module.');
if (!coreSource.includes("import('./math.mjs')")) throw new Error('Core entry must import local math module.');
if (!coreSource.includes("import('./catalogs.mjs')")) throw new Error('Core entry must import local catalogs module.');
if (!coreSource.includes("import('./input.mjs')")) throw new Error('Core entry must import local input module.');
if (!coreSource.includes("import('./render.mjs')")) throw new Error('Core entry must import local render module.');
if (!coreSource.includes("import('./bosses.mjs')")) throw new Error('Core entry must import local bosses module.');
if (!coreSource.includes("import('./combat.mjs')")) throw new Error('Core entry must import local combat module.');
if (!coreSource.includes("import('./upgrade-catalog.mjs')")) throw new Error('Core entry must import local upgrade-catalog module.');
if (!coreSource.includes("import('./upgrade-system.mjs')")) throw new Error('Core entry must import local upgrade-system module.');
if (!coreSource.includes("import('./player-actions.mjs')")) throw new Error('Core entry must import local player-actions module.');
if (!coreSource.includes("import('./progression.mjs')")) throw new Error('Core entry must import local progression module.');
const bundle = (await Promise.all(modules.map(path => readFile(resolve(root, path), 'utf8')))).join('\n');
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
