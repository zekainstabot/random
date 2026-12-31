import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const html = await readFile(new URL('../index.html', import.meta.url));
const gameSource = await readFile(new URL('../game.js', import.meta.url), 'utf8');
const storageSource = await readFile(new URL('../storage.mjs', import.meta.url), 'utf8');
const mathSource = await readFile(new URL('../math.mjs', import.meta.url), 'utf8');
const catalogsSource = await readFile(new URL('../catalogs.mjs', import.meta.url), 'utf8');
const inputSource = await readFile(new URL('../src/input.mjs', import.meta.url), 'utf8');
const renderSource = await readFile(new URL('../src/render.mjs', import.meta.url), 'utf8');
const bossesSource = await readFile(new URL('../src/bosses.mjs', import.meta.url), 'utf8');
const combatSource = await readFile(new URL('../src/combat.mjs', import.meta.url), 'utf8');
const upgradeCatalogSource = await readFile(new URL('../src/upgrade-catalog.mjs', import.meta.url), 'utf8');
const upgradeSystemSource = await readFile(new URL('../src/upgrade-system.mjs', import.meta.url), 'utf8');
const playerActionsSource = await readFile(new URL('../src/player-actions.mjs', import.meta.url), 'utf8');
const progressionSource = await readFile(new URL('../src/progression.mjs', import.meta.url), 'utf8');
const localGameSource = gameSource
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/storage.mjs', './storage.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/math.mjs', './math.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/catalogs.mjs', './catalogs.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/input.mjs', './input.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/render.mjs', './render.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/bosses.mjs', './bosses.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/combat.mjs', './combat.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/upgrade-catalog.mjs', './upgrade-catalog.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/upgrade-system.mjs', './upgrade-system.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/player-actions.mjs', './player-actions.mjs')
  .replace('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/progression.mjs', './progression.mjs')
  .replace('function loop(now){', 'function loop(now){window.__testGameFrames=(window.__testGameFrames||0)+1;');
const inlineHtml = html.toString()
  .replace('<script src="https://cdn.jsdelivr.net/gh/zekainstabot/random@main/game.js"></script>', '<script>\n' + localGameSource + '</script>');
if (inlineHtml === html.toString()) throw new Error('External game script could not be embedded in the E2E fixture');
// Accelerate only the wave clock in this isolated test fixture so the real boss
// spawn/combat code can be exercised without a two-minute CI wait.
const testHtml = inlineHtml
  .replace('const waveNow=1+Math.floor(time/24)', 'const waveNow=1+Math.floor(time/3)')
  .replace('24-(time%24)', '3-(time%3)')
  .replace('})();\n</script>', "window.__testDash=()=>({vx:dashVX,vy:dashVY});window.__testPlayer=()=>({x:player?.x??0,y:player?.y??0,w:W,h:H});window.__testCombatDamageBoss=ratio=>{const boss=foes.find(e=>e.type==='boss');let hits=0;while(boss&&foes.includes(boss)&&boss.hp/boss.max>ratio&&hits<2000){bullets.push({x:boss.x,y:boss.y,vx:0,vy:0,r:4,life:1,pierce:0,damageScale:1,explosive:0,evolvedNovaFan:false,ricochets:0,lastTarget:null});update(.001);hits++}if(boss&&foes.includes(boss)){update(.001);updateHud()}return {phase:boss?.phase||0,ratio:boss?boss.hp/boss.max:0,hits,alive:!!boss&&foes.includes(boss)}};window.__testBossAttack=()=>{const boss=foes.find(e=>e.type==='boss');if(!boss)return 0;const before=hostileBullets.length;bossVolley(boss);return hostileBullets.length-before};window.__testSpawnBossAtWave=n=>{foes=foes.filter(e=>e.type!=='boss');wave=n;spawnBoss();updateHud();const boss=foes.find(e=>e.type==='boss');return boss?{kind:boss.bossKind,name:boss.name,phase:boss.phase,hp:boss.hp,max:boss.max}:null};window.__testQueueLevels=n=>{gain(n);return {level,mode,xp,need}};window.__testProgress=()=>({level,mode,xp,need});window.__testRuntimeMetrics=()=>({foes:foes.length,bullets:bullets.length,hostileBullets:hostileBullets.length,particles:particles.length,rings:impactRings.length,maxFoes:Math.min(34,18+Math.floor(wave*1.2)),finite:[...foes,...bullets,...hostileBullets,...particles,...orbs].every(o=>Number.isFinite(o.x)&&Number.isFinite(o.y))});window.__testMeta=()=>({hasCosmetics:!!metaData.cosmetics&&Array.isArray(metaData.cosmetics.owned),hasSettings:!!metaData.settings,completedRuns:metaData.completedRuns||0});window.__testEnd=()=>end();window.__testUpgradeIds=()=>upgradePool.map(u=>u.id);window.__testUpgradeAvailable=id=>{const u=upgradePool.find(x=>x.id===id);return !!u&&upgradeAvailable(u)};window.__testApplyUpgrade=id=>{const u=upgradePool.find(x=>x.id===id);if(!u||!upgradeAvailable(u))return false;u.apply();return true};window.__testEvolutionEligible=id=>{const u=evolutionPool.find(x=>x.id===id);return !!u&&u.eligible()};window.__testApplyEvolution=id=>{const u=evolutionPool.find(x=>x.id===id);if(!u||!u.eligible())return false;u.apply();return true};window.__testUpgradeState=()=>({drones:upgrades.drones,shields:upgrades.shields,explosive:upgrades.explosive,bombardDrones:upgrades.evolved.bombardDrones,hp,mode,bulletCount:bullets.length});window.__testSetUpgradeState=(patch)=>{for(const [k,v] of Object.entries(patch)){if(k==='bombardDrones')upgrades.evolved.bombardDrones=!!v;else if(Object.prototype.hasOwnProperty.call(upgrades,k))upgrades[k]=v}return window.__testUpgradeState()};window.__testShieldHit=()=>{mode='playing';hp=100;invuln=0;damagePlayer(20);return {hp,shields:upgrades.shields}};window.__testDroneProjectile=bombard=>{mode='playing';foes=[{type:'grunt',x:player.x+180,y:player.y,r:12,hp:100,max:100,speed:0,phase:0,impactCooldown:0,contactLock:0,warningClock:0,slowTimer:0,burnTimer:0,venomTimer:0}];bullets=[];hostileBullets=[];spawnClock=100;fireClock=100;hazardClock=100;droneClock=0;upgrades.drones=1;upgrades.explosive=2;upgrades.evolved.bombardDrones=!!bombard;update(.001);return bullets.map(b=>({explosive:b.explosive,damageScale:b.damageScale,life:b.life}))};})();\n</script>")
if (testHtml === html.toString() || !testHtml.includes('window.__testDash=') || !testHtml.includes('window.__testCombatDamageBoss=')) throw new Error('Test fixture hooks were not applied');
const server = createServer((req, res) => {
  if (req.url === '/storage.mjs' || req.url === '/math.mjs' || req.url === '/catalogs.mjs' || req.url === '/input.mjs' || req.url === '/render.mjs' || req.url === '/bosses.mjs' || req.url === '/combat.mjs' || req.url === '/upgrade-catalog.mjs' || req.url === '/upgrade-system.mjs' || req.url === '/player-actions.mjs' || req.url === '/progression.mjs') {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
    res.end(req.url === '/storage.mjs' ? storageSource : req.url === '/math.mjs' ? mathSource : req.url === '/catalogs.mjs' ? catalogsSource : req.url === '/input.mjs' ? inputSource : req.url === '/render.mjs' ? renderSource : req.url === '/bosses.mjs' ? bossesSource : req.url === '/combat.mjs' ? combatSource : req.url === '/upgrade-catalog.mjs' ? upgradeCatalogSource : req.url === '/upgrade-system.mjs' ? upgradeSystemSource : req.url === '/player-actions.mjs' ? playerActionsSource : progressionSource);
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(testHtml);
});
await new Promise(resolve => server.listen(4173, '127.0.0.1', resolve));

const browser = await chromium.launch({ headless: true });
const failures = [];
const results = [];
const check = (condition, label, detail='') => {
  results.push({ label, passed: !!condition, detail });
  if (!condition) failures.push(label + (detail ? ': ' + detail : ''));
};

try {
  // Desktop browser: first-run onboarding, live game loop, keyboard, dash, pause/resume.
  const desktop = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  let desktopClosing = false;
  desktop.on('pageerror', e => failures.push('desktop pageerror: ' + (e.stack || e.message)));
  desktop.on('console', m => { if (m.type() === 'error') failures.push('desktop console: ' + m.text()); });
  desktop.on('crash', () => failures.push('desktop renderer crashed'));
  desktop.on('close', () => { if (!desktopClosing) failures.push('desktop page closed unexpectedly'); });
  await desktop.goto('http://127.0.0.1:4173/?debug=1', { waitUntil: 'load' });
  check(await desktop.locator('#runtime-diagnostic').isVisible(), 'debug panel is visible before gameplay starts');
  check(await desktop.locator('#menu').isVisible(), 'desktop main menu visible');
  await desktop.locator('#start').click();
  check(await desktop.locator('#tutorial').isVisible(), 'first-run tutorial opens');
  await desktop.locator('#tutorial-continue').click();
  await desktop.waitForTimeout(1800);
  check(await desktop.locator('#menu').isHidden(), 'tutorial launches the game');
  check(await desktop.locator('#tutorial').isHidden(), 'tutorial closes after launch');
  const initialWave = await desktop.locator('#wave').innerText();
  await desktop.keyboard.down('ArrowUp');
  await desktop.keyboard.down('ArrowRight');
  await desktop.waitForTimeout(850);
  await desktop.keyboard.up('ArrowUp');
  await desktop.keyboard.up('ArrowRight');
  await desktop.keyboard.press('Shift');
  await desktop.waitForTimeout(250);
  const dashIntent = await desktop.evaluate(() => window.__testDash());
  check(dashIntent.vx > 0 && dashIntent.vy < 0, 'dash follows the last diagonal movement input', JSON.stringify(dashIntent));
  check(await desktop.locator('#wave').innerText() === initialWave, 'live game HUD remains responsive during movement');
  await desktop.keyboard.press('p');
  check(await desktop.locator('#pause-screen').isVisible(), 'keyboard pause opens pause overlay');
  await desktop.locator('#resume').click();
  check(await desktop.locator('#pause-screen').isHidden(), 'resume returns to live gameplay');
  await desktop.locator('#mission-toggle').click();
  check(await desktop.locator('#mission-toggle').getAttribute('aria-expanded') === 'true', 'mission panel opens and updates accessibility state');
  await desktop.locator('#mission-toggle').click();
  await desktop.locator('#pause').click();
  check(await desktop.locator('#pause-screen').isVisible(), 'pause button opens pause overlay');
  await desktop.locator('#pause-menu').click();
  check(await desktop.locator('#menu').isVisible(), 'pause menu returns to hangar');

  // Exercise every top-level menu overlay and its close/claim action.
  const overlays = [
    ['#store-open', '#store', '#store-close', 'ship hangar'],
    ['#progress-open', '#progress', '#progress-close', 'pilot records'],
    ['#settings-open', '#settings', '#settings-close', 'settings'],
    ['#daily-claim', '#daily-panel', '#daily-close', 'daily supply']
  ];
  for (const [open, panel, close, label] of overlays) {
    await desktop.locator(open).click();
    check(await desktop.locator(panel).isVisible(), label + ' overlay opens');
    await desktop.locator(close).click();
    check(await desktop.locator(panel).isHidden(), label + ' overlay closes');
  }

  // Training's skip button intentionally launches a run rather than closing a passive dialog.
  await desktop.locator('#tutorial-open').click();
  check(await desktop.locator('#tutorial').isVisible(), 'pilot training overlay opens');
  await desktop.locator('#tutorial-skip').click();
  check(await desktop.locator('#menu').isHidden(), 'training skip launches gameplay');
  await desktop.locator('#pause').click();
  await desktop.locator('#pause-menu').click();

  // Verify sustained live combat rendering without making the browser test depend on long idle runs.
  await desktop.locator('#start').click();
  const canvasBefore = await desktop.locator('#game').evaluate(el => el.toDataURL());
  await desktop.waitForTimeout(9000);
  check(!desktop.isClosed(), 'desktop browser tab survives sustained combat');
  if (!desktop.isClosed()) {
    const canvasAfter = await desktop.locator('#game').evaluate(el => el.toDataURL());
    check(canvasAfter.length > 1000 && canvasAfter !== canvasBefore, 'canvas continuously renders changing combat frames');
    check((await desktop.locator('#hp').innerText()).includes('%'), 'hull HUD remains populated during combat');
    check(Number(await desktop.locator('#wave').innerText()) >= 1, 'wave HUD remains valid during combat');
    const metrics = await desktop.evaluate(() => window.__testRuntimeMetrics());
    check(metrics.finite, 'sustained combat keeps every live entity coordinate finite', JSON.stringify(metrics));
    check(metrics.foes <= metrics.maxFoes && metrics.bullets <= 180 && metrics.hostileBullets <= 72 && metrics.particles <= 220 && metrics.rings <= 18, 'combat entity and effect counts stay within hard caps', JSON.stringify(metrics));
  }
  // Accelerated-clock boss encounter: five real gameplay waves in ~12 seconds.
  const bossPage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  bossPage.on('pageerror', e => failures.push('boss pageerror: ' + (e.stack || e.message)));
  bossPage.on('console', m => { if (m.type() === 'error') failures.push('boss console: ' + m.text()); });
  await bossPage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await bossPage.locator('#start').click();
  await bossPage.locator('#tutorial-continue').click();
  // Keep the pilot moving through the arena while automatic weapons engage.
  const moveKeys = ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
  for (const key of moveKeys) {
    await bossPage.keyboard.down(key);
    await bossPage.waitForTimeout(700);
    await bossPage.keyboard.up(key);
    if (await bossPage.locator('#boss-hud').isVisible()) break;
  }
  await bossPage.locator('#boss-hud').waitFor({ state: 'visible', timeout: 12000 });
  check((await bossPage.locator('#boss-name').innerText()).includes('RIFT GUARDIAN · PHASE 1'), 'wave-five HUD identifies the Guardian and its opening phase');
  check(await bossPage.locator('#boss-health').evaluate(el => parseFloat(el.style.width) >= 0), 'boss health bar is rendered');
  const phaseOneShots = await bossPage.evaluate(() => window.__testBossAttack());
  check(phaseOneShots === 1, 'Guardian phase one emits its single aimed projectile', String(phaseOneShots));
  const phaseTwo = await bossPage.evaluate(() => window.__testCombatDamageBoss(.64));
  check(phaseTwo.phase === 2 && phaseTwo.ratio <= .66 && phaseTwo.ratio > .33, 'real projectile collisions push Guardian into phase two', JSON.stringify(phaseTwo));
  check((await bossPage.locator('#boss-name').innerText()).includes('PHASE 2'), 'boss HUD reflects combat-earned phase two');
  const phaseTwoShots = await bossPage.evaluate(() => window.__testBossAttack());
  check(phaseTwoShots === 3, 'Guardian phase two emits a three-shot fan', String(phaseTwoShots));
  const phaseThree = await bossPage.evaluate(() => window.__testCombatDamageBoss(.32));
  check(phaseThree.phase === 3 && phaseThree.ratio <= .33 && phaseThree.ratio > 0, 'real projectile collisions push Guardian into final phase', JSON.stringify(phaseThree));
  check((await bossPage.locator('#boss-name').innerText()).includes('PHASE 3'), 'boss HUD reflects combat-earned final phase');
  const phaseThreeShots = await bossPage.evaluate(() => window.__testBossAttack());
  check(phaseThreeShots >= 5, 'Guardian final phase emits its expanded multi-shot fan', String(phaseThreeShots));
  const warden = await bossPage.evaluate(() => window.__testSpawnBossAtWave(10));
  check(warden?.kind === 'warden' && warden.name === 'PRISM WARDEN' && warden.phase === 1, 'wave ten spawns the Prism Warden');
  const wardenShots = await bossPage.evaluate(() => window.__testBossAttack());
  check(wardenShots >= 5, 'Prism Warden uses its distinct multi-projectile attack', String(wardenShots));
  const colossus = await bossPage.evaluate(() => window.__testSpawnBossAtWave(15));
  check(colossus?.kind === 'colossus' && colossus.name === 'VOID COLOSSUS' && colossus.phase === 1, 'wave fifteen spawns the Void Colossus');
  const colossusShots = await bossPage.evaluate(() => window.__testBossAttack());
  check(colossusShots >= 10, 'Void Colossus uses its distinct radial attack pattern', String(colossusShots));
  check(Number(await bossPage.locator('#wave').innerText()) >= 5, 'accelerated stress run reaches the first boss wave');
  const fps = await bossPage.evaluate(async () => {
    const stamps=[]; let start=0;
    await new Promise(resolve => {
      const sample=t=>{ if(!start)start=t; stamps.push(t); if(t-start<2500)requestAnimationFrame(sample); else resolve(); };
      requestAnimationFrame(sample);
    });
    const gaps=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b);
    return { frames:stamps.length, averageFps:stamps.length/2.5, p95FrameMs:gaps[Math.min(gaps.length-1,Math.floor(gaps.length*.95))]||0 };
  });
  check(fps.averageFps >= 20, 'boss-combat rendering maintains at least 20 average FPS', JSON.stringify(fps));
  check(fps.p95FrameMs < 80, 'boss-combat frame-time p95 stays below 80ms', JSON.stringify(fps));
  await bossPage.close();

  // Regression: ORBITAL DRONE and AEGIS SHIELD must be selectable and functional.
  const upgradePage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const upgradeErrors = [];
  upgradePage.on('pageerror', e => upgradeErrors.push(e.message));
  upgradePage.on('console', m => { if (m.type() === 'error') upgradeErrors.push(m.text()); });
  await upgradePage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await upgradePage.locator('#start').click();
  if (!(await upgradePage.locator('#tutorial-continue').isVisible())) await upgradePage.locator('#tutorial-open').click();
  await upgradePage.locator('#tutorial-continue').click();
  check((await upgradePage.evaluate(() => window.__testUpgradeIds())).includes('drones'), 'ORBITAL DRONE is registered under the plural drones ID');
  check((await upgradePage.evaluate(() => window.__testUpgradeIds())).includes('shields'), 'AEGIS SHIELD is registered under the plural shields ID');
  check(await upgradePage.evaluate(() => window.__testUpgradeAvailable('drones')), 'ORBITAL DRONE is available at level zero');
  check(await upgradePage.evaluate(() => window.__testUpgradeAvailable('shields')), 'AEGIS SHIELD is available at level zero');
  check(await upgradePage.evaluate(() => window.__testApplyUpgrade('drones')), 'ORBITAL DRONE upgrade applies through its real upgrade handler');
  check((await upgradePage.evaluate(() => window.__testUpgradeState())).drones === 1, 'ORBITAL DRONE increments the active drone count');
  await upgradePage.evaluate(() => window.__testSetUpgradeState({shields:0}));
  check(await upgradePage.evaluate(() => window.__testApplyUpgrade('shields')), 'AEGIS SHIELD upgrade applies through its real upgrade handler');
  const shieldHit = await upgradePage.evaluate(() => window.__testShieldHit());
  check(shieldHit.shields === 0 && shieldHit.hp === 100, 'AEGIS SHIELD consumes one charge and absorbs a hit without hull damage', JSON.stringify(shieldHit));
  await upgradePage.evaluate(() => window.__testSetUpgradeState({drones:0,explosive:0,bombardDrones:false}));
  check(!await upgradePage.evaluate(() => window.__testEvolutionEligible('bombardDrones')), 'BOMBARD DRONES stays locked without three drones and three explosive levels');
  await upgradePage.evaluate(() => window.__testSetUpgradeState({drones:3,explosive:3}));
  check(await upgradePage.evaluate(() => window.__testEvolutionEligible('bombardDrones')), 'BOMBARD DRONES unlocks when both three-level prerequisites are met');
  check(await upgradePage.evaluate(() => window.__testApplyEvolution('bombardDrones')), 'BOMBARD DRONES evolution applies through its real evolution handler');
  check((await upgradePage.evaluate(() => window.__testUpgradeState())).bombardDrones, 'BOMBARD DRONES evolution flag becomes active');
  const normalDroneShot = await upgradePage.evaluate(() => window.__testDroneProjectile(false));
  const bombardDroneShot = await upgradePage.evaluate(() => window.__testDroneProjectile(true));
  check(normalDroneShot.length === 1 && normalDroneShot[0].explosive === 0, 'standard orbital drone fires its normal projectile', JSON.stringify(normalDroneShot));
  check(bombardDroneShot.length === 1 && bombardDroneShot[0].explosive >= 1, 'BOMBARD DRONES changes the real drone projectile to explosive', JSON.stringify(bombardDroneShot));
  check(upgradeErrors.length === 0, 'upgrade regression flow produces no browser errors', upgradeErrors.join('; '));
  await upgradePage.close();

  // Verify overflow XP is not stranded behind a single upgrade screen.
  const progressionPage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  progressionPage.on('pageerror', e => failures.push('progression pageerror: ' + (e.stack || e.message)));
  await progressionPage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await progressionPage.locator('#start').click();
  await progressionPage.locator('#tutorial-continue').click();
  const queued = await progressionPage.evaluate(() => window.__testQueueLevels(60));
  check(queued.level === 2 && queued.mode === 'upgrade', 'XP overflow opens the first earned upgrade', JSON.stringify(queued));
  await progressionPage.locator('#upgrade-list button').first().click();
  let progression = await progressionPage.evaluate(() => window.__testProgress());
  check(progression.level === 3 && progression.mode === 'upgrade', 'first upgrade immediately opens the next queued level', JSON.stringify(progression));
  await progressionPage.locator('#upgrade-list button').first().click();
  progression = await progressionPage.evaluate(() => window.__testProgress());
  check(progression.level === 4 && progression.mode === 'upgrade', 'second queued upgrade is presented without dropping XP', JSON.stringify(progression));
  await progressionPage.locator('#upgrade-list button').first().click();
  progression = await progressionPage.evaluate(() => window.__testProgress());
  check(progression.level === 4 && progression.mode === 'playing' && progression.xp < progression.need, 'combat resumes only after the earned upgrade queue is exhausted', JSON.stringify(progression));
  await progressionPage.close();

  // Fifty real-time movement steps: bounds, responsiveness and no control lock.
  const controlStressPage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  controlStressPage.on('pageerror', e => failures.push('control stress pageerror: ' + e.message));
  await controlStressPage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await controlStressPage.locator('#start').click();
  await controlStressPage.locator('#tutorial-continue').click();
  const stressKeys = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
  let movedSteps = 0;
  for (let step=0; step<50; step++) {
    const before = await controlStressPage.evaluate(() => window.__testPlayer());
    const key = stressKeys[step % stressKeys.length];
    await controlStressPage.keyboard.down(key);
    await controlStressPage.waitForTimeout(75);
    await controlStressPage.keyboard.up(key);
    await controlStressPage.waitForTimeout(25);
    const after = await controlStressPage.evaluate(() => window.__testPlayer());
    const inBounds = after.x >= 18 && after.x <= after.w-18 && after.y >= 58 && after.y <= after.h-28;
    check(inBounds, 'movement stress step '+(step+1)+' stays inside the arena', JSON.stringify(after));
    if (Math.hypot(after.x-before.x,after.y-before.y)>0.5) movedSteps++;
  }
  check(movedSteps >= 45, 'at least 45 of 50 movement inputs produce responsive movement', movedSteps+'/50');
  await controlStressPage.close();

  desktopClosing = true;
  await desktop.close();

  // Mobile browser: touch viewport, touch drag on the game canvas, and touch controls.
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  mobile.on('pageerror', e => failures.push('mobile pageerror: ' + e.message));
  mobile.on('console', m => { if (m.type() === 'error') failures.push('mobile console: ' + m.text()); });
  await mobile.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await mobile.locator('#start').click();
  await mobile.locator('#tutorial-continue').click();
  await mobile.waitForTimeout(700);
  const canvas = mobile.locator('#game');
  const box = await canvas.boundingBox();
  check(!!box && box.width > 300 && box.height > 500, 'mobile game canvas fits portrait viewport', JSON.stringify(box));
  if (box) {
    const cdp = await mobile.context().newCDPSession(mobile);
    const x1 = Math.round(box.x + box.width * .5), y1 = Math.round(box.y + box.height * .55);
    const x2 = Math.round(box.x + box.width * .72), y2 = Math.round(box.y + box.height * .45);
    const touchBefore = await mobile.evaluate(() => window.__testPlayer());
    const targetX = x2 - box.x, targetY = y2 - box.y;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x2, y: y2, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await mobile.waitForTimeout(500);
    const touchAfter = await mobile.evaluate(() => window.__testPlayer());
    const beforeTargetDistance = Math.hypot(touchBefore.x-targetX,touchBefore.y-targetY);
    const afterTargetDistance = Math.hypot(touchAfter.x-targetX,touchAfter.y-targetY);
    check(Math.hypot(touchAfter.x-touchBefore.x,touchAfter.y-touchBefore.y)>2 && afterTargetDistance<beforeTargetDistance, 'mobile touch drag moves the player toward the touch target', JSON.stringify({touchBefore,touchAfter,beforeTargetDistance,afterTargetDistance}));

    // Regression: keep the touch held and steer continuously for 2.4 seconds.
    // The previous test ended the touch after a single move and could not catch
    // the reported freeze after roughly one second of gameplay.
    const loopBefore = await mobile.evaluate(() => window.__testGameFrames || 0);
    const heldX = Math.round(box.x + box.width * .5), heldY = Math.round(box.y + box.height * .55);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: heldX, y: heldY, id: 2 }] });
    const longBefore = await mobile.evaluate(() => window.__testPlayer());
    for (let step = 0; step < 36; step++) {
      const angle = step * Math.PI / 9;
      const tx = Math.round(box.x + box.width * (.5 + .24 * Math.cos(angle)));
      const ty = Math.round(box.y + box.height * (.55 + .18 * Math.sin(angle)));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx, y: ty, id: 2 }] });
      await mobile.waitForTimeout(65);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const longAfter = await mobile.evaluate(() => window.__testPlayer());
    const loopAfter = await mobile.evaluate(() => window.__testGameFrames || 0);
    check(loopAfter-loopBefore>45, 'mobile game loop continues for the full 2.4-second touch test', JSON.stringify({loopBefore,loopAfter,frames:loopAfter-loopBefore}));
    check(Math.hypot(longAfter.x-longBefore.x,longAfter.y-longBefore.y)>35, 'mobile continuous touch movement remains responsive for 2.4 seconds', JSON.stringify({longBefore,longAfter}));
    check(longAfter.x>0 && longAfter.y>0, 'mobile game state remains alive after sustained movement');
  }
  await mobile.locator('#dash-button').tap();
  await mobile.waitForTimeout(150);
  check(await mobile.locator('#dash-button').isVisible(), 'mobile dash control is visible and tappable');
  await mobile.locator('#pause').tap();
  check(await mobile.locator('#pause-screen').isVisible(), 'mobile pause control opens pause overlay');
  await mobile.locator('#resume').tap();
  check(await mobile.locator('#pause-screen').isHidden(), 'mobile resume control restores gameplay');
  const mobileOverflow = await mobile.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth
  }));
  check(mobileOverflow.width <= mobileOverflow.viewport + 1, 'mobile layout has no horizontal page overflow', JSON.stringify(mobileOverflow));
  // Extreme viewport and live-resize stress: portrait, narrow phone, then landscape.
  const resizeStress = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const resizeErrors = [];
  resizeStress.on('pageerror', e => resizeErrors.push(e.message));
  resizeStress.on('console', m => { if (m.type() === 'error') resizeErrors.push(m.text()); });
  await resizeStress.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await resizeStress.locator('#start').click();
  await resizeStress.locator('#tutorial-continue').click();
  for (const viewport of [{width:320,height:568},{width:360,height:640},{width:844,height:390},{width:1280,height:720},{width:390,height:844}]) {
    await resizeStress.setViewportSize(viewport);
    await resizeStress.waitForTimeout(120);
    const dimensions = await resizeStress.evaluate(() => ({cw:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,ch:document.documentElement.clientHeight,sh:document.documentElement.scrollHeight,canvas:!!document.querySelector('#game')}));
    check(dimensions.canvas && dimensions.sw <= dimensions.cw+1, 'live resize has no horizontal overflow at '+viewport.width+'x'+viewport.height, JSON.stringify(dimensions));
  }
  check(resizeErrors.length===0, 'extreme viewport changes produce no browser errors', resizeErrors.join('; '));
  await resizeStress.close();

  await mobile.close();

  // Storage failures must not break startup, gameplay, or end-of-run handling.
  const blockedStorage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const blockedErrors = [];
  blockedStorage.on('pageerror', e => blockedErrors.push(e.message));
  await blockedStorage.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Storage blocked', 'SecurityError'); } });
  });
  await blockedStorage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await blockedStorage.waitForFunction(() => typeof window.__testMeta === 'function');
  check(await blockedStorage.locator('#menu').isVisible(), 'game starts when localStorage access is blocked');
  const fallbackMeta = await blockedStorage.evaluate(() => window.__testMeta());
  check(fallbackMeta.hasCosmetics && fallbackMeta.hasSettings, 'storage fallback preserves complete default metadata', JSON.stringify(fallbackMeta));
  await blockedStorage.locator('#start').click();
  await blockedStorage.locator('#tutorial-continue').click();
  await blockedStorage.evaluate(() => window.__testEnd());
  check(blockedErrors.length === 0, 'blocked storage does not crash game-over flow', blockedErrors.join('; '));
  await blockedStorage.close();

  const corruptStorage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const corruptErrors = [];
  corruptStorage.on('pageerror', e => corruptErrors.push(e.message));
  await corruptStorage.addInitScript(() => localStorage.setItem('neonRiftMetaV1', '{broken-json'));
  await corruptStorage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
  await corruptStorage.waitForFunction(() => typeof window.__testMeta === 'function');
  const corruptMeta = await corruptStorage.evaluate(() => window.__testMeta());
  check(await corruptStorage.locator('#menu').isVisible() && corruptMeta.hasCosmetics && corruptMeta.hasSettings, 'corrupt save recovers to complete defaults', JSON.stringify(corruptMeta));
  check(corruptErrors.length === 0, 'corrupt save produces no startup exception', corruptErrors.join('; '));
  await corruptStorage.close();

  const passed = results.filter(x => x.passed).length;
  console.log(JSON.stringify({ passed, total: results.length, results, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
