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
for (const feature of ['spawnEnemy', 'spawnBoss', 'bossVolley', 'hostileBullets', 'bossKind', 'attackClock', 'drones', 'droneClock', 'damageScale', 'shields', 'spread', 'explosive', 'FAN ARRAY', 'NOVA ROUNDS', 'chain', 'ARC CONDUCTOR', 'ORBITAL DRONE', 'AEGIS SHIELD', 'showUpgrades', 'damagePlayer', 'localStorage', 'pointerdown', 'keydown']) {
  assert.ok(source.includes(feature), 'required gameplay feature: ' + feature);
}
assert.ok(source.includes("wave%15===0?'colossus'"), 'Colossus boss pattern exists');
assert.ok(source.includes("wave%10===0?'warden'"), 'Prism Warden boss pattern exists');
assert.ok(source.includes("Math.hypot(b.x-player.x,b.y-player.y)<b.r+player.r"), 'hostile projectiles can hit the player');
assert.ok(source.includes("if(absorbed)upgrades.shields--;else hp-=amount"), 'shield charge absorbs a hit');
assert.ok(source.includes("Math.min(3,upgrades.drones+1)"), 'drone count is capped');
assert.ok(source.includes("Math.min(3,upgrades.shields+1)"), 'shield charges are capped');
assert.ok(source.includes("count=upgrades.spread>=2?5:upgrades.spread===1?3:1"), 'spread upgrade fires 3 or 5 projectiles');
assert.ok(source.includes('const radius=34+b.explosive*13'), 'explosive rounds have scalable area damage');
assert.ok(source.includes('Math.min(2,upgrades.spread+1)'), 'spread upgrade is capped at two levels');
assert.ok(source.includes('Math.min(3,upgrades.explosive+1)'), 'explosive upgrade is capped at three levels');
assert.ok(source.includes('upgrades.chain=Math.min(3,upgrades.chain+1)'), 'chain lightning upgrade has three levels');
assert.ok(source.includes('const hit=new Set([e])'), 'chain lightning tracks already-hit enemies');
assert.ok(source.includes('125+upgrades.chain*35'), 'chain lightning reach scales with upgrade level');
assert.ok(source.includes("burst(next.x,next.y,'#78f7ff',7,65)"), 'chain lightning has a visible arc impact effect');
console.log('Neon Rift smoke test passed.');
