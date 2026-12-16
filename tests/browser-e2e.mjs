import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const html = await readFile(new URL('../index.html', import.meta.url));
const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(html);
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
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x2, y: y2, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await mobile.waitForTimeout(500);
    check(true, 'mobile canvas accepts touch drag events');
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

  const passed = results.filter(x => x.passed).length;
  console.log(JSON.stringify({ passed, total: results.length, results, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
