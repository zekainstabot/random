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
if (!coreSource.includes("const metaStore=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/storage.mjs');")) throw new Error('Core entry must import the native storage module.');
if (!coreSource.includes("const {rand,clamp,dist,fmt}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/math.mjs');")) throw new Error('Core entry must import the standalone math module.');
if (!coreSource.includes("const {missionPool,cosmeticCatalog,createAchievementCatalog}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/catalogs.mjs');")) throw new Error('Core entry must import static progression catalogs.');
if (!coreSource.includes("const {bindInput}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/input.mjs');")) throw new Error('Core entry must import the independent input module.');
if (!coreSource.includes("const {createRenderer}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/render.mjs');")) throw new Error('Core entry must import the independent renderer module.');
if (!coreSource.includes("const {createBossSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/bosses.mjs');")) throw new Error('Core entry must import the independent boss module.');
if (!coreSource.includes("const {createCombatSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/combat.mjs');")) throw new Error('Core entry must import the independent combat module.');
if (!coreSource.includes("const {createUpgradeCatalog}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/upgrade-catalog.mjs');")) throw new Error('Core entry must import the upgrade catalog module.');
if (!coreSource.includes("const {createUpgradeSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/upgrade-system.mjs');")) throw new Error('Core entry must import the upgrade system module.');
if (!coreSource.includes("const {createPlayerActions}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/player-actions.mjs');")) throw new Error('Core entry must import the player actions module.');
if (!coreSource.includes("const {createProgressionSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/progression.mjs');")) throw new Error('Core entry must import the progression module.');
if (!coreSource.includes("const {createPlayerActions}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/player-actions.mjs');")) throw new Error('Core entry must import the player actions module.');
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
