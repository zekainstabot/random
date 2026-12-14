import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('<script>');
const end = html.indexOf('</script>', start);
assert.ok(start >= 0 && end > start, 'inline game script exists');
const source = html.slice(start + 8, end);
new Script(source);
for (const id of ['game', 'menu', 'upgrade', 'pause-screen', 'over', 'start', 'again', 'pause', 'resume']) {
  assert.ok(html.includes('id="' + id + '"'), 'required UI element: ' + id);
}
for (const feature of ['spawnEnemy', 'spawnBoss', 'showUpgrades', 'damagePlayer', 'localStorage', 'pointerdown', 'keydown']) {
  assert.ok(source.includes(feature), 'required gameplay feature: ' + feature);
}
console.log('Neon Rift smoke test passed.');
