import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const html = await readFile(new URL('../index.html', import.meta.url));
// Accelerate only the wave clock in this isolated test fixture so the real boss
// spawn/combat code can be exercised without a two-minute CI wait.
const testHtml = html.toString()
  .replace('const waveNow=1+Math.floor(time/24)', 'const waveNow=1+Math.floor(time/3)')
  .replace('24-(time%24)', '3-(time%3)')
  .replace('window.__testDash=()=>({x:lastMoveX,y:lastMoveY,vx:dashVX,vy:dashVY});window.__testQueueLevels=(amount)=>{xp=amount;mode='playing';gain(0);return {level,xp,need,mode}};window.__testProgress=()=>({level,xp,need,mode});window.__testBossPhase=(ratio)=>{const e=foes.find(x=>x.type==='boss');if(!e)return null;e.hp=e.max*ratio;bossPhaseUpdate(e,0);updateHud();return e.phase};window.__testPlayer=()=>({x:player?.x||0,y:player?.y||0,w:W,h:H});window.__testMeta=()=>({hasCosmetics:!!metaData.cosmetics&&Array.isArray(metaData.cosmetics.owned),hasSettings:!!metaData.settings,completedRuns:metaData.completedRuns||0});window.__testEnd=()=>end();function activateDash(){if(mode', "window.__testDash=()=>({x:lastMoveX,y:lastMoveY,vx:dashVX,vy:dashVY});window.__testQueueLevels=(amount)=>{xp=amount;mode='playing';gain(0);return {level,xp,need,mode}};window.__testProgress=()=>({level,xp,need,mode});window.__testBossPhase=(ratio)=>{const e=foes.find(x=>x.type==='boss');if(!e)return null;e.hp=e.max*ratio;bossPhaseUpdate(e,0);updateHud();return e.phase};window.__testPlayer=()=>({x:player?.x||0,y:player?.y||0,w:W,h:H});function activateDash(){if(mode");
if (testHtml === html.toString()) throw new Error('Test acceleration hooks were not applied');
const server = createServer((req, res) => {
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
  await desktop.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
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
  const phaseTwo = await bossPage.evaluate(() => window.__testBossPhase(.5));
  check(phaseTwo === 2 && (await bossPage.locator('#boss-name').innerText()).includes('PHASE 2'), 'boss HUD updates when the encounter enters phase two');
  const phaseThree = await bossPage.evaluate(() => window.__testBossPhase(.2));
  check(phaseThree === 3 && (await bossPage.locator('#boss-name').innerText()).includes('PHASE 3'), 'boss HUD updates when the encounter enters its final phase');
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
  await mobile.close();

  // Storage failures must not break startup, gameplay, or end-of-run handling.
  const blockedStorage = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const blockedErrors = [];
  blockedStorage.on('pageerror', e => blockedErrors.push(e.message));
  await blockedStorage.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Storage blocked', 'SecurityError'); } });
  });
  await blockedStorage.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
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
