import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\\s\\S]*?)<\\/script>/i);
assert.ok(script, 'inline game script exists');
new Script(script[1]);
for (const id of ['game', 'menu', 'upgrade', 'pause-screen', 'over', 'start', 'again', 'pause', 'resume']) {
  assert.ok(html.includes('id="' + id + '"'), 'required UI element: ' + id);
}
for (const feature of ['spawnEnemy', 'showUpgrades', 'damagePlayer', 'localStorage', 'pointerdown', 'keydown']) {
  assert.ok(script[1].includes(feature), 'required gameplay feature: ' + feature);
}
console.log('Neon Rift smoke test passed.');
