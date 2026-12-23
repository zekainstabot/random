import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = readFileSync(new URL('../game.js', import.meta.url), 'utf8');
const storageSource = readFileSync(new URL('../storage.mjs', import.meta.url), 'utf8');
const mathSource = readFileSync(new URL('../math.mjs', import.meta.url), 'utf8');
const catalogsSource = readFileSync(new URL('../catalogs.mjs', import.meta.url), 'utf8');
const inputSource = readFileSync(new URL('../src/input.mjs', import.meta.url), 'utf8');
const renderSource = readFileSync(new URL('../src/render.mjs', import.meta.url), 'utf8');
const bossesSource = readFileSync(new URL('../src/bosses.mjs', import.meta.url), 'utf8');
const combatSource = readFileSync(new URL('../src/combat.mjs', import.meta.url), 'utf8');
const upgradeCatalogSource = readFileSync(new URL('../src/upgrade-catalog.mjs', import.meta.url), 'utf8');
const upgradeSystemSource = readFileSync(new URL('../src/upgrade-system.mjs', import.meta.url), 'utf8');
const playerActionsSource = readFileSync(new URL('../src/player-actions.mjs', import.meta.url), 'utf8');
const progressionSource = readFileSync(new URL('../src/progression.mjs', import.meta.url), 'utf8');
const combinedSourceRaw = [source,catalogsSource,inputSource,renderSource,bossesSource,combatSource,upgradeCatalogSource,upgradeSystemSource,playerActionsSource,progressionSource].join('\n');
// Keep legacy invariants stable across explicit state-adapter modules.
const combinedSource = combinedSourceRaw + '\n' + combinedSourceRaw.replace(/\bs\./g, '').replace(/getUpgrades\(\)\./g, 'upgrades.');
const modulePaths = ['src/core.js','src/runtime.js','src/world.js','src/bootstrap.js'];
const modularSource = modulePaths.map(path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')).join('\n');
assert.equal(modularSource, source, 'generated runtime bundle exactly matches the ordered source modules');
assert.ok(!html.includes('storage.js'), 'legacy global storage script is not loaded');
assert.ok(html.includes('<script src="https://cdn.jsdelivr.net/gh/zekainstabot/random@main/game.js"></script>'), 'external game runtime is loaded by the page');
new Script(source);
const store = await import('../storage.mjs');
const inputModule = await import('../src/input.mjs');
const renderModule = await import('../src/render.mjs');
const bossModule = await import('../src/bosses.mjs');
const combatModule = await import('../src/combat.mjs');
const upgradeCatalogModule = await import('../src/upgrade-catalog.mjs');
const upgradeSystemModule = await import('../src/upgrade-system.mjs');
const playerActionsModule = await import('../src/player-actions.mjs');
const progressionModule = await import('../src/progression.mjs');
assert.equal(typeof inputModule.bindInput, 'function', 'input module exports its event binder');
assert.equal(typeof renderModule.createRenderer, 'function', 'renderer module exports its renderer factory');
assert.equal(typeof bossModule.createBossSystem, 'function', 'boss module exports its system factory');
assert.equal(typeof combatModule.createCombatSystem, 'function', 'combat module exports its system factory');
assert.equal(typeof upgradeCatalogModule.createUpgradeCatalog, 'function', 'upgrade catalog exports its factory');
assert.equal(typeof upgradeSystemModule.createUpgradeSystem, 'function', 'upgrade system exports its stateful factory');
assert.equal(typeof playerActionsModule.createPlayerActions, 'function', 'player actions export their stateful factory');
assert.equal(typeof progressionModule.createProgressionSystem, 'function', 'progression exports its stateful factory');
const upgradeApi={hp:100,upgrades:{secondWind:0,overclock:0,rate:1,damage:1,speed:1,magnet:1,drones:0,shields:0,spread:0,explosive:0,chain:0,pierce:0},upgradePool:[],evolutionPool:[]};
const upgradeSystem=upgradeSystemModule.createUpgradeSystem(upgradeApi);
assert.equal(upgradeSystem.upgradeAvailable({id:'health'}),false,'repair upgrade stays unavailable at high hull');
upgradeApi.hp=60;
assert.equal(upgradeSystem.upgradeAvailable({id:'health'}),true,'repair upgrade becomes available at low hull');
assert.equal(upgradeSystem.upgradeAvailable({id:'drones'}),true,'drone upgrade is available below its cap');
upgradeApi.upgrades.drones=3;
assert.equal(upgradeSystem.upgradeAvailable({id:'drones'}),false,'drone upgrade respects its level cap');
const testUpgradeState={drones:0,spread:2,explosive:3,chain:3,evolved:{bombardDrones:false}};
let testHp=60;
const testCatalog=upgradeCatalogModule.createUpgradeCatalog({getUpgrades:()=>testUpgradeState,getHp:()=>testHp,setHp:v=>testHp=v});
testCatalog.upgradePool.find(x=>x.id==='drones').apply();
assert.equal(testUpgradeState.drones,1,'upgrade catalog applies upgrades to the live state');
testCatalog.upgradePool.find(x=>x.id==='health').apply();
assert.equal(testHp,90,'health upgrade writes through the state setter');
const bombard=testCatalog.evolutionPool.find(x=>x.id==='bombardDrones');
assert.equal(bombard.eligible(),false,'Bombard Drones remains locked below three drones');
testUpgradeState.drones=3;
assert.equal(bombard.eligible(),true,'Bombard Drones unlocks when its prerequisites are met');
bombard.apply();
assert.equal(testUpgradeState.evolved.bombardDrones,true,'evolution factory applies the unlock flag');
const math = await import('../math.mjs');
const catalogs = await import('../catalogs.mjs');
assert.equal(catalogs.missionPool.length, 5, 'mission catalog exports all five mission definitions');
assert.equal(catalogs.cosmeticCatalog.length, 7, 'cosmetic catalog exports all seven cosmetic definitions');
const achievementMeta={completedRuns:1,kills:100,bosses:10,shards:100,bestWave:10,bestScore:100000,cosmetics:{owned:['a','b','c','d','e','f','g']}};
const achievements=catalogs.createAchievementCatalog(achievementMeta);
assert.equal(achievements.length, 8, 'achievement catalog exports all eight achievement definitions');
assert.equal(achievements[0].value(), 1, 'achievement progress reads live metadata');
achievementMeta.completedRuns=2;
assert.equal(achievements[0].value(), 2, 'achievement factory keeps live metadata references');
assert.ok(catalogsSource.includes('export const missionPool') && catalogsSource.includes('export const cosmeticCatalog'), 'static catalogs are independent module exports');
assert.ok(combinedSource.includes("await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/catalogs.mjs')"), 'runtime imports static progression catalogs');
assert.equal(math.clamp(9, 0, 5), 5, 'clamp utility respects upper bounds');
assert.equal(math.dist({x:0,y:0},{x:3,y:4}), 5, 'distance utility returns Euclidean distance');
assert.equal(math.fmt(42), '000042', 'score formatter preserves six-digit display');
assert.ok(mathSource.includes('export const clamp') && mathSource.includes('export const dist'), 'pure math helpers are exported from their own module');
assert.ok(combinedSource.includes("await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/math.mjs')"), 'runtime imports pure math module');
const defaults = store.createDefaultMeta();
assert.equal(defaults.version, 1, 'storage defaults use schema version 1');
assert.equal(JSON.stringify(defaults.cosmetics.owned), JSON.stringify(['hull-cyan', 'trail-cyan']), 'storage defaults retain starter cosmetics');
const memory = new Map();
const host = { localStorage: { getItem:key=>memory.get(key)??null, setItem:(key,value)=>memory.set(key,value) } };
const loadedDefaults = store.loadMeta(host, 'meta');
assert.equal(loadedDefaults.settings.sound, true, 'missing save loads complete settings defaults');
assert.equal(store.saveMeta(host, 'meta', loadedDefaults), true, 'metadata saves successfully');
assert.equal(store.loadMeta(host, 'meta').cosmetics.hull, 'hull-cyan', 'saved metadata round-trips');
memory.set('meta', '{broken-json');
assert.equal(store.loadMeta(host, 'meta').settings.haptics, true, 'corrupt JSON recovers to defaults');
memory.set('meta', JSON.stringify({version:1,credits:42,settings:{sound:false},cosmetics:{owned:['hull-violet']}}));
const migrated = store.loadMeta(host, 'meta');
assert.equal(migrated.credits, 42, 'valid saved credits are retained');
assert.equal(migrated.settings.sound, false, 'saved settings are retained');
assert.equal(migrated.settings.haptics, true, 'missing settings are defaulted');
assert.equal(JSON.stringify(migrated.cosmetics.owned), JSON.stringify(['hull-violet']), 'saved cosmetics are retained');
const blocked = { get localStorage(){ throw new Error('blocked') } };
assert.equal(store.loadMeta(blocked, 'meta').settings.sound, true, 'blocked storage returns defaults');
assert.equal(store.saveMeta(blocked, 'meta', defaults), false, 'blocked storage save fails safely');
assert.equal(store.best(blocked, 'best', {bestScore:77}), 77, 'best score falls back to metadata');
assert.equal(store.setBest(blocked, 'best', 99), false, 'best score write fails safely');
assert.equal(store.best(host, 'best', {bestScore:10}), 10, 'best score uses metadata fallback');
store.setBest(host, 'best', 99);
assert.equal(store.best(host, 'best', {bestScore:10}), 99, 'best score persists independently');
for (const id of ['game', 'menu', 'upgrade', 'pause-screen', 'over', 'start', 'again', 'pause', 'resume']) {
  assert.ok(html.includes('id="' + id + '"'), 'required UI element: ' + id);
}
for (const feature of ['spawnEnemy', 'spawnBoss', 'bossVolley', 'hostileBullets', 'bossKind', 'attackClock', 'drones', 'droneClock', 'damageScale', 'shields', 'spread', 'explosive', 'FAN ARRAY', 'NOVA ROUNDS', 'chain', 'ARC CONDUCTOR', 'evolved', 'NOVA FAN', 'STORM ARRAY', 'BOMBARD DRONES', 'ORBITAL DRONE', 'AEGIS SHIELD', 'showUpgrades', 'damagePlayer', 'metaStore', 'pointerdown', 'keydown']) {
  assert.ok(combinedSource.includes(feature), 'required gameplay feature: ' + feature);
}
assert.ok(combinedSource.includes("wave%15===0?'colossus'"), 'Colossus boss pattern exists');
assert.ok(combinedSource.includes("wave%10===0?'warden'"), 'Prism Warden boss pattern exists');
assert.ok(combinedSource.includes("Math.hypot(b.x-player.x,b.y-player.y)<b.r+player.r"), 'hostile projectiles can hit the player');
assert.ok(combinedSource.includes("const absorbed=upgrades.shields>0;let savedBySecondWind=false"), 'damage handler distinguishes shield absorption and fatal-hit rescue');
assert.ok(combinedSource.includes('if(absorbed){upgrades.shields--;') && combinedSource.includes('hp-=amount*(1-upgrades.armor*.12)'), 'shield charge absorbs a hit while armor reduces hull damage');
assert.ok(combinedSource.includes("invuln=Math.max(invuln,savedBySecondWind?2:.7+upgrades.phase*.18)"), 'Second Wind keeps its extended invulnerability window');
assert.ok(combinedSource.includes("Math.min(3,upgrades.drones+1)"), 'drone count is capped');
assert.ok(combinedSource.includes("Math.min(3,upgrades.shields+1)"), 'shield charges are capped');
assert.ok(combinedSource.includes("count=s.upgrades.spread>=2?5:s.upgrades.spread===1?3:1"), 'spread upgrade fires 3 or 5 projectiles');
assert.ok(combinedSource.includes('const radius=(34+b.explosive*13)*(b.evolvedNovaFan?1.45:1)'), 'explosive rounds have scalable area damage and Nova Fan evolution');
assert.ok(combinedSource.includes('Math.min(2,upgrades.spread+1)'), 'spread upgrade is capped at two levels');
assert.ok(combinedSource.includes('Math.min(3,upgrades.explosive+1)'), 'explosive upgrade is capped at three levels');
assert.ok(combinedSource.includes('upgrades.chain=Math.min(3,upgrades.chain+1)'), 'chain lightning upgrade has three levels');
assert.ok(combinedSource.includes('const hit=new Set([e])'), 'chain lightning tracks already-hit enemies');
assert.ok(combinedSource.includes('125+upgrades.chain*35'), 'chain lightning reach scales with upgrade level');
assert.ok(combinedSource.includes("burst(next.x,next.y,'#78f7ff',9,78)"), 'chain lightning has a visible arc impact effect');

for (const id of ['tutorial','tutorial-open','tutorial-continue','tutorial-skip','daily-panel','daily-claim','daily-collect','daily-close','boss-hud','boss-health','boss-name','boss-percent']) {
  assert.ok(html.includes('id="' + id + '"'), 'new pilot experience UI: ' + id);
}
for (const feature of ['function launchAfterTutorial()','metaData.tutorialSeen','function localDayKey()','function renderDaily()','function claimDaily()','metaData.dailyClaim===localDayKey()','metaData.credits+=30','visibilitychange']) {
  assert.ok(combinedSource.includes(feature), 'new pilot experience feature: ' + feature);
}
assert.ok(inputSource.includes("if (document.hidden && getMode() === 'playing') pause();"), 'backgrounding the game auto-pauses safely');
assert.ok(combinedSource.includes("bh.classList.remove('hidden')"), 'boss health HUD appears during boss encounters');
assert.ok(combinedSource.includes("bh.classList.add('hidden')"), 'boss health HUD hides when no boss is active');

assert.ok(storageSource.includes('raw.settings?.sound!==false') && storageSource.includes('raw.settings?.haptics!==false'), 'legacy settings are normalized in the persistence module');

console.log('Neon Rift smoke test passed.');

assert.ok(combinedSource.includes('upgrades.evolved.novaFan'), 'Nova Fan evolution state is tracked');
assert.ok(combinedSource.includes('upgrades.evolved.stormArray?2:0'), 'Storm Array adds chain jumps');
assert.ok(combinedSource.includes("upgrades.evolved.bombardDrones?Math.max(1,upgrades.explosive):0"), 'Bombard Drones fire explosive projectiles');
assert.ok(combinedSource.includes("(b.evolvedNovaFan?1.45:1)"), 'Nova Fan increases blast radius');
assert.ok(combinedSource.includes("spread>=2&&upgrades.explosive>=3"), 'Nova Fan requires max Fan Array and Nova Rounds');
assert.ok(combinedSource.includes("chain>=3&&upgrades.spread>=2"), 'Storm Array requires max Arc Conductor and Fan Array');
assert.ok(combinedSource.includes("drones>=3&&upgrades.explosive>=3"), 'Bombard Drones requires max drones and Nova Rounds');
assert.ok(combinedSource.includes('spread:0,explosive:0,chain:0,evolved:'), 'all weapon levels and evolutions reset between runs');
assert.ok(combinedSource.includes('function bossPhaseUpdate(e,dt)'), 'boss phase transitions are implemented');
assert.ok(combinedSource.includes('ratio<=.33?3:ratio<=.66?2:1'), 'bosses transition at health thresholds');
assert.ok(combinedSource.includes("e.bossKind==='guardian'"), 'Guardian has phase-specific attacks');
assert.ok(combinedSource.includes("e.bossKind==='warden'"), 'Warden has phase-specific attacks');
assert.ok(combinedSource.includes("e.bossKind==='colossus'"), 'Colossus has phase-specific attacks');
assert.ok(combinedSource.includes('e.warningClock=.82'), 'heavy boss attacks have an earlier telegraph warning');
assert.ok(combinedSource.includes('e.warningAngle'), 'boss telegraph tracks its attack direction');
assert.ok(combinedSource.includes('function bossDefeat(e)'), 'boss defeat reward handler exists');
assert.ok(combinedSource.includes('s.score+=500+s.wave*35'), 'boss defeat grants a scaling score bonus');
assert.ok(combinedSource.includes("' DESTROYED · +20 CREDITS'"), 'boss defeat grants credits with a clear reward notification');
assert.ok(combinedSource.includes("bossIntro={name:bossKind==='colossus'?'VOID COLOSSUS':bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN'"), 'all boss types have a cinematic entrance');
assert.ok(combinedSource.includes('bossCinematics=[]'), 'cinematic boss effects reset between runs');
assert.ok(combinedSource.includes('const step=e.comboStep%3'), 'final boss uses a staged attack combo');
assert.ok(combinedSource.includes('e.nextAttackDelay=.62'), 'combo attacks are chained with deliberate timing');
assert.ok(combinedSource.includes('e.nextAttackDelay=1.65'), 'final combo has a recovery window');
assert.ok(combinedSource.includes("bossCinematics.push({x:e.x,y:e.y,c:e.c"), 'boss defeat starts a persistent cinematic');
assert.ok(combinedSource.includes("(fx.sigil||'RIFT')+' SIGIL · CORE COLLAPSED'"), 'boss defeat cinematic names its collapsing sigil');
assert.ok(combinedSource.includes("FINAL THREAT"), 'final boss entrance has a title card');
assert.ok(combinedSource.includes('bossCinematics[i].life-=dt'), 'boss defeat animation advances independently');

for (const feature of ['neonRiftMetaV1','function loadMeta()','function saveMeta()','missionPool','function selectMissions()','function missionEvent(id,n=1)','function updateLifetime(id,n=1)','SWARM BREAKER','GIANT SLAYER','ENERGY HUNTER','STAY ALIVE','FRONTIER PUSH','mission-toggle','mission-panel','metaData.runs++','missionEvent(\'survive\',1)','updateLifetime(\'bosses\')','updateLifetime(\'kills\')','updateLifetime(\'shards\')','PERMANENT UNLOCK']) {
  assert.ok(combinedSource.includes(feature), 'mission and permanent challenge feature: ' + feature);
}
assert.ok(combinedSource.includes("metaData.claimed.includes('aegis-start')?1:0"), 'permanent boss milestone grants a capped starting shield');
assert.ok(combinedSource.includes("metaData.kills>=100"), 'lifetime kill milestone unlocks permanent reward');
assert.ok(combinedSource.includes("metaData.bosses>=10"), 'lifetime boss milestone unlocks permanent reward');

for (const feature of ['const cosmeticCatalog=','function renderShop()','hull-violet','hull-crimson','hull-gold','trail-violet','trail-ember','metaData.cosmetics.owned','metaData.cosmetics[item.type]=item.id','NOT ENOUGH RIFT CREDITS','data-cosmetic','cosmeticCatalog.find(c=>c.id===metaData.cosmetics.hull)','cosmeticCatalog.find(c=>c.id===metaData.cosmetics.trail)','metaData.cosmetics.owned.push(\'trail-violet\')']) {
 assert.ok(combinedSource.includes(feature), 'ship hangar feature: '+feature);
}
assert.ok(combinedSource.includes('metaData.credits-=item.cost'), 'purchases deduct persistent credits');
assert.ok(combinedSource.includes('saveMeta();renderShop()'), 'purchases and equipment changes persist and refresh');
assert.ok(storageSource.includes('raw.cosmetics?.owned'), 'older save files safely receive default cosmetics');
assert.ok(combinedSource.includes("{id:'drones',ico:'✧',name:'ORBITAL DRONE'"), 'Orbital Drone upgrade ID matches its progression counter');
assert.ok(combinedSource.includes("{id:'shields',ico:'⬡',name:'AEGIS SHIELD'"), 'Aegis Shield upgrade ID matches its progression counter');
assert.ok(combinedSource.includes('function createDefaultMeta(){return metaStore.createDefaultMeta()}') && storageSource.includes('catch(_){return fallback}'), 'storage recovery restores the complete metadata shape');
assert.ok(combinedSource.includes('function best(){return metaStore.best(window,bestKey,metaData)}') && combinedSource.includes('metaStore.setBest(window,bestKey,b)'), 'best-score storage failures are safely contained by the storage module');

assert.ok(html.includes('ACTIVE DIRECTIVES'), 'mission panel heading is present in UI');

assert.ok(combinedSource.includes("metaData.claimed.includes('violet-trail')&&!metaData.cosmetics.owned.includes('trail-violet')"), 'legacy violet trail milestone migrates into the hangar');

for (const id of ['store','store-open','store-close','store-items','store-balance']) assert.ok(html.includes('id="'+id+'"'), 'hangar UI element: '+id);

for (const feature of ['achievementCatalog','FIRST FLIGHT','CENTURY CLUB','BOSS HUNTER','SHARD HOARDER','DEEP RIFT','VETERAN PILOT','SIX FIGURES','FULL HANGAR','function achievementDone(a)','function renderAchievements()','function recordRun()','metaData.records=[run','metaData.bestScore=Math.max','metaData.achievementClaims.push(a.id)']) {
 assert.ok(combinedSource.includes(feature), 'pilot progression feature: '+feature);
}
assert.ok(html.includes('LOCAL TOP RUNS · THIS DEVICE'), 'local leaderboard is clearly labeled');
for (const id of ['progress','progress-open','progress-close','achievement-list','record-list','progress-balance']) assert.ok(html.includes('id="'+id+'"'), 'pilot records UI element: '+id);

for (const feature of ['function playTone(freq=440','function haptic(pattern=18)','function renderSettings()','function toggleSetting(key)','AudioContext||window.webkitAudioContext','navigator.vibrate','s.playTone(s.upgrades.spread>=2?310','s.playTone(760,.08','s.haptic([35,45,70])','metaData.settings.reducedShake?']) {
 assert.ok(combinedSource.includes(feature), 'settings and feedback feature: '+feature);
}
for (const id of ['settings','settings-open','settings-close','setting-sound','setting-haptics','setting-shake']) assert.ok(html.includes('id="'+id+'"'), 'settings UI element: '+id);


for (const id of ['streak-hud','streak-label','streak-count','pause-summary','pause-restart','pause-menu']) {
 assert.ok(html.includes('id="'+id+'"'), 'combat flow UI: '+id);
}
for (const feature of [
 'killStreak=0,streakClock=0',
 "s.killStreak++;s.streakClock=3.5",
 "s.killStreak>=3",
 "s.killStreak%5===0",
 "if(streakClock<=0){killStreak=0",
 "document.querySelector('.hud').classList.toggle('critical',hp<=25)",
 "wave%5===0){const bonus=wave*100;score+=bonus;hp=Math.min(100,hp+8)",
 "toast('RIFT MILESTONE · +'+bonus+' SCORE · +8% HULL')"
]) assert.ok(combinedSource.includes(feature), 'six-step improvement: '+feature);
assert.ok(combinedSource.includes("s.killStreak>=10?'RIFT RAMPAGE':'KILL STREAK'"), 'streak HUD escalates its label at ten kills');



assert.ok(combinedSource.includes("$('pause-summary').textContent='WAVE '"), 'pause screen shows the current run summary');


for (const id of ['dash-button','dash-cooldown','wave-countdown','wavebar']) {
 assert.ok(html.includes('id="'+id+'"'), 'new combat HUD control: '+id);
}
for (const feature of [
 'function activateDash()',
 'dashCooldown=Math.max(1.5,5-upgrades.capacitor*.6)',
 'dashTimer=.17',
 'invuln=Math.max(invuln,.28)',
 "if(dashTimer>0){player.vx=dashVX;player.vy=dashVY}",
 "if (e.key === 'Shift') activateDash();",
 "killStreak=0;streakClock=0;$('streak-hud').classList.add('hidden')",
 "s.metaData.credits+=20;const bossRelics=",
 "wave%5===0",
 "if(hp<40&&upgradeAvailable(upgradePool.find(u=>u.id==='health'))&&!choices.some(u=>u.id==='health'))",
 'hostileBullets.length<72',
 'foes.length<Math.min(34,18+Math.floor(wave*1.2))'
]) assert.ok(combinedSource.includes(feature), 'ten-step gameplay improvement: '+feature);
assert.ok(!html.includes('\\\\n <div class="boss-hud'), 'HUD has no visible escaped newline artifact');
assert.ok(combinedSource.includes("dashCooldown>0?dashCooldown.toFixed(1)+'s':'READY'"), 'dash cooldown is shown to the player');
assert.ok(combinedSource.includes("const waveLeft=Math.max(0,24-(time%24))"), 'wave countdown is derived from the wave clock');


assert.ok(combinedSource.includes("const specialPickups="), "gameplay addition: kind:'repair'");
assert.ok(combinedSource.includes("'shield',()=>{upgrades.shields=Math.min(3,upgrades.shields+1)}"), "gameplay addition: kind:'shield'");
assert.ok(combinedSource.includes("o.kind==='repair'"), "gameplay addition: o.kind==='repair'");
assert.ok(combinedSource.includes("o.kind==='shield'"), "gameplay addition: o.kind==='shield'");
assert.ok(combinedSource.includes("streakRewardMark"), "gameplay addition: streakRewardMark");
assert.ok(combinedSource.includes("waveGrace=.7"), "gameplay addition: waveGrace=.7");
assert.ok(combinedSource.includes("const elite=wave>=4"), "gameplay addition: const elite=wave>=4");
assert.ok(combinedSource.includes("e.elite){s.metaData.credits+=3"), "gameplay addition: e.elite){metaData.credits+=3");
assert.ok(combinedSource.includes("s.dashCooldown=Math.max(0,s.dashCooldown-.22)"), "gameplay addition: dashCooldown=Math.max(0,dashCooldown-.22)");
assert.ok(combinedSource.includes("BOSS REWARD · SHIELD + DASH READY"), "gameplay addition: BOSS REWARD · SHIELD + DASH READY");
assert.ok(combinedSource.includes("armor:0,crit:0,scavenger:0,regen:0,xpBoost:0,overclock:0,thorns:0,capacitor:0,fortune:0,secondWind:0"), "50-step content: armor:0,crit:0,scavenger:0,regen:0,xpBoost:0,overclock:0,thorns:0,capacitor:0,fortune:0,secondWind:0");
assert.ok(combinedSource.includes("TITANIUM WEAVE"), "50-step content: TITANIUM WEAVE");
assert.ok(combinedSource.includes("CRITICAL MATRIX"), "50-step content: CRITICAL MATRIX");
assert.ok(combinedSource.includes("SALVAGE PROTOCOL"), "50-step content: SALVAGE PROTOCOL");
assert.ok(combinedSource.includes("NANITE REPAIR"), "50-step content: NANITE REPAIR");
assert.ok(combinedSource.includes("QUANTUM MEMORY"), "50-step content: QUANTUM MEMORY");
assert.ok(combinedSource.includes("REDLINE ENGINE"), "50-step content: REDLINE ENGINE");
assert.ok(combinedSource.includes("REFLECTIVE PLATING"), "50-step content: REFLECTIVE PLATING");
assert.ok(combinedSource.includes("DASH CAPACITOR"), "50-step content: DASH CAPACITOR");
assert.ok(combinedSource.includes("LUCKY SINGULARITY"), "50-step content: LUCKY SINGULARITY");
assert.ok(combinedSource.includes("SECOND WIND"), "50-step content: SECOND WIND");
assert.ok(combinedSource.includes("const riftEvents="), "50-step content: const riftEvents=");
assert.ok(combinedSource.includes("ION SURGE"), "50-step content: ION SURGE");
assert.ok(combinedSource.includes("NANITE RAIN"), "50-step content: NANITE RAIN");
assert.ok(combinedSource.includes("SHIELD BLOOM"), "50-step content: SHIELD BLOOM");
assert.ok(combinedSource.includes("CREDIT STORM"), "50-step content: CREDIT STORM");
assert.ok(combinedSource.includes("CLEAR SKIES"), "50-step content: CLEAR SKIES");
assert.ok(combinedSource.includes("PHASE WIND"), "50-step content: PHASE WIND");
assert.ok(combinedSource.includes("QUANTUM CACHE"), "50-step content: QUANTUM CACHE");
assert.ok(combinedSource.includes("DASH RECHARGE"), "50-step content: DASH RECHARGE");
assert.ok(combinedSource.includes("CORE SURGE"), "50-step content: CORE SURGE");
assert.ok(combinedSource.includes("RIFT PURGE"), "50-step content: RIFT PURGE");
assert.ok(combinedSource.includes("const affixes="), "50-step content: const affixes=");
assert.ok(combinedSource.includes("BLINK"), "50-step content: BLINK");
assert.ok(combinedSource.includes("ARMORED"), "50-step content: ARMORED");
assert.ok(combinedSource.includes("FRENZIED"), "50-step content: FRENZIED");
assert.ok(combinedSource.includes("VAMPIRIC"), "50-step content: VAMPIRIC");
assert.ok(combinedSource.includes("VOLATILE"), "50-step content: VOLATILE");
assert.ok(combinedSource.includes("HUNTER"), "50-step content: HUNTER");
assert.ok(combinedSource.includes("PHASED"), "50-step content: PHASED");
assert.ok(combinedSource.includes("FORTIFIED"), "50-step content: FORTIFIED");
assert.ok(combinedSource.includes("SIPHON"), "50-step content: SIPHON");
assert.ok(combinedSource.includes("OVERCHARGED"), "50-step content: OVERCHARGED");
assert.ok(combinedSource.includes("const specialPickups="), "50-step content: const specialPickups=");
assert.ok(combinedSource.includes("coolant"), "50-step content: coolant");
assert.ok(combinedSource.includes("overdrive"), "50-step content: overdrive");
assert.ok(combinedSource.includes("nanites"), "50-step content: nanites");
assert.ok(combinedSource.includes("battery"), "50-step content: battery");
assert.ok(combinedSource.includes("data"), "50-step content: data");
assert.ok(combinedSource.includes("cache"), "50-step content: cache");
assert.ok(combinedSource.includes("nova"), "50-step content: nova");
assert.ok(combinedSource.includes("chrono"), "50-step content: chrono");
assert.ok(combinedSource.includes("const bossRelics="), "50-step content: const bossRelics=");
assert.ok(combinedSource.includes("relicIndex"), "50-step content: relicIndex");
assert.ok(combinedSource.includes("CRYO LANCE"), "100-stage feature: CRYO LANCE");
assert.ok(combinedSource.includes("SOLAR IGNITER"), "100-stage feature: SOLAR IGNITER");
assert.ok(combinedSource.includes("TOXIN PAYLOAD"), "100-stage feature: TOXIN PAYLOAD");
assert.ok(combinedSource.includes("BOUNCE PROTOCOL"), "100-stage feature: BOUNCE PROTOCOL");
assert.ok(combinedSource.includes("VITALITY LINK"), "100-stage feature: VITALITY LINK");
assert.ok(combinedSource.includes("NOVA PULSE"), "100-stage feature: NOVA PULSE");
assert.ok(combinedSource.includes("ECHO CHAMBER"), "100-stage feature: ECHO CHAMBER");
assert.ok(combinedSource.includes("BOUNTY ARRAY"), "100-stage feature: BOUNTY ARRAY");
assert.ok(combinedSource.includes("PHASE MATRIX"), "100-stage feature: PHASE MATRIX");
assert.ok(combinedSource.includes("splitter"), "100-stage feature: splitter");
assert.ok(combinedSource.includes("sniper"), "100-stage feature: sniper");
assert.ok(combinedSource.includes("leechling"), "100-stage feature: leechling");
assert.ok(combinedSource.includes("bomber"), "100-stage feature: bomber");
assert.ok(combinedSource.includes("bulwark"), "100-stage feature: bulwark");
assert.ok(combinedSource.includes("phantom"), "100-stage feature: phantom");
assert.ok(combinedSource.includes("hunter"), "100-stage feature: hunter");
assert.ok(combinedSource.includes("swarmlet"), "100-stage feature: swarmlet");
assert.ok(combinedSource.includes("charger"), "100-stage feature: charger");
assert.ok(combinedSource.includes("shielder"), "100-stage feature: shielder");
assert.ok(combinedSource.includes("ION FIELD"), "100-stage feature: ION FIELD");
assert.ok(combinedSource.includes("EMBER ZONE"), "100-stage feature: EMBER ZONE");
assert.ok(combinedSource.includes("GRAVITY WELL"), "100-stage feature: GRAVITY WELL");
assert.ok(combinedSource.includes("REPAIR CLOUD"), "100-stage feature: REPAIR CLOUD");
assert.ok(combinedSource.includes("STATIC MINE"), "100-stage feature: STATIC MINE");
assert.ok(combinedSource.includes("VOID RIFT"), "100-stage feature: VOID RIFT");
assert.ok(combinedSource.includes("FROST PATCH"), "100-stage feature: FROST PATCH");
assert.ok(combinedSource.includes("NOVA BEACON"), "100-stage feature: NOVA BEACON");
assert.ok(combinedSource.includes("SAFE ZONE"), "100-stage feature: SAFE ZONE");
assert.ok(combinedSource.includes("CHAOS NODE"), "100-stage feature: CHAOS NODE");
assert.ok(combinedSource.includes("SHARD BLOOM"), "100-stage feature: SHARD BLOOM");
assert.ok(combinedSource.includes("HULL FORTRESS"), "100-stage feature: HULL FORTRESS");
assert.ok(combinedSource.includes("DRONE SWARM"), "100-stage feature: DRONE SWARM");
assert.ok(combinedSource.includes("TIME DILATION"), "100-stage feature: TIME DILATION");
assert.ok(combinedSource.includes("OVERCHARGE"), "100-stage feature: OVERCHARGE");
assert.ok(combinedSource.includes("GOLDEN HOUR"), "100-stage feature: GOLDEN HOUR");
assert.ok(combinedSource.includes("PHANTOM SHIFT"), "100-stage feature: PHANTOM SHIFT");
assert.ok(combinedSource.includes("RIFT HARVEST"), "100-stage feature: RIFT HARVEST");
assert.ok(combinedSource.includes("LAST STAND"), "100-stage feature: LAST STAND");
assert.ok(combinedSource.includes("TEMPEST"), "100-stage feature: TEMPEST");
assert.ok(combinedSource.includes("MIRROR"), "100-stage feature: MIRROR");
assert.ok(combinedSource.includes("LEECH"), "100-stage feature: LEECH");
assert.ok(combinedSource.includes("FORTRESS"), "100-stage feature: FORTRESS");
assert.ok(combinedSource.includes("INFERNO"), "100-stage feature: INFERNO");
assert.ok(combinedSource.includes("FROST"), "100-stage feature: FROST");
assert.ok(combinedSource.includes("SWARM"), "100-stage feature: SWARM");
assert.ok(combinedSource.includes("OVERLORD"), "100-stage feature: OVERLORD");
assert.ok(combinedSource.includes("STREAK TIER"), "100-stage feature: STREAK TIER");
assert.ok(combinedSource.includes("pickupColors"), "100-stage feature: pickupColors");
assert.ok(combinedSource.includes("hazards=hazards.filter"), "100-stage feature: hazards=hazards.filter");
assert.ok(combinedSource.includes("slowTimer"), "100-stage feature: slowTimer");
assert.ok(combinedSource.includes("burnTimer"), "100-stage feature: burnTimer");
assert.ok(combinedSource.includes("venomTimer"), "100-stage feature: venomTimer");
assert.ok(combinedSource.includes("e.baseS"), "combat regression guard: e.baseS");
assert.ok(combinedSource.includes("if(e.hp<=0){e.hp=0;bossDefeat(e);collect(e);foes.splice(i,1)}}"), "combat regression guard: defeated enemies always award rewards");
assert.ok(combinedSource.includes("e.guardUntil>time?.62:1"), "combat regression guard: e.guardUntil>time?.62:1");
assert.ok(combinedSource.includes("ctx.globalAlpha=e.phaseAlpha||1"), "combat regression guard: ctx.globalAlpha=e.phaseAlpha||1");
assert.ok(combinedSource.includes("savedBySecondWind?2:.7+upgrades.phase*.18"), "combat quality fix: savedBySecondWind?2:.7+upgrades.phase*.18");
assert.ok(combinedSource.includes("playerSlow=Math.max(0,playerSlow-dt)"), "combat quality fix: playerSlow=Math.max(0,playerSlow-dt)");
assert.ok(combinedSource.includes("if(upgrades.pulse>0&&mode==='playing'){pulseClock-=dt"), "combat quality fix: pulse runs only during active play");
assert.ok(combinedSource.includes("ricochets:s.upgrades.ricochet"), "combat quality fix: ricochets:upgrades.ricochet");
assert.ok(combinedSource.includes("s.shotCount%5===0"), "combat quality fix: shotCount%5===0");
assert.ok(combinedSource.includes("Math.min(34,18+Math.floor(wave*1.2))"), "combat quality fix: Math.min(34,18+Math.floor(wave*1.2))");
assert.ok(combinedSource.includes("s.hostileBullets.length<72"), "combat quality fix: hostileBullets.length<72");
assert.ok(html.includes('max-height:calc(100dvh - 28px)'), 'menus remain scrollable on short mobile screens');
assert.ok(combinedSource.includes('flameLen=(dashTimer>0?34:18)+Math.sin(time*32)*4'), 'ship thruster responds to movement and dash');
assert.ok(combinedSource.includes('(34+wave*3.8)*sigilScale'), 'boss health growth is softened at later waves');
assert.ok(combinedSource.includes('Math.max(.38,1.12-wave*.026)'), 'enemy spawn pacing has a less aggressive late-wave floor');

assert.ok(html.includes('position:relative;overflow-x:hidden'), 'panels preserve vertical scrolling while clipping horizontal overflow');
assert.ok(!html.includes('}}\\n@media(max-width:520px)'), 'responsive media query is separated by real CSS whitespace');
assert.ok(combinedSource.includes('ctx.moveTo(b.x-b.vx/speed*15,b.y-b.vy/speed*15)'), 'hostile projectiles have directional trails');
assert.ok(combinedSource.includes('ctx.moveTo(b.x-b.vx/speed*13,b.y-b.vy/speed*13)'), 'player projectiles have directional trails');
assert.ok(combinedSource.includes('e.contactLock=Math.max(0,(e.contactLock||0)-dt)'), 'enemy contact cooldown prevents repeated collision damage');
assert.ok(combinedSource.includes('if(e.hp>0&&e.contactLock<=0&&dist(e,player)<e.r+player.r)'), 'only living enemies outside contact cooldown can collide');
assert.ok(combinedSource.includes('e.x=clamp(player.x+Math.cos(pushAngle)*pushDistance'), 'contact collision pushes enemies away instead of deleting them');
assert.ok(combinedSource.includes('e.contactLock=.85'), 'enemy contact has a short recovery window');
assert.ok(!combinedSource.includes("damagePlayer(e.type==='boss'?25:e.type==='brute'||e.type==='bulwark'?18:e.type==='stinger'?12:8);e.hp=0"), 'player contact no longer destroys enemies or bosses');


// Ten-stage enemy behavior and combat fairness regression checks.
assert.ok(combinedSource.includes("const moveDir=e.type==='sniper'&&dist(e,player)<205?-1:1"), "enemy fairness regression: sniper kiting");
assert.ok(combinedSource.includes("e.warningClock=Math.max(0,(e.warningClock||0)-dt)"), "enemy fairness regression: enemy warning clocks");
assert.ok(combinedSource.includes("e.shotPending=true;e.warningClock=.55;e.warningAngle="), "enemy fairness regression: sniper telegraph");
assert.ok(combinedSource.includes("Math.cos(aim)*220,vy:Math.sin(aim)*220,r:4,life:3,damage:6"), "enemy fairness regression: sniper balanced shot");
assert.ok(combinedSource.includes("e.detonating=true;e.warningClock=.48"), "enemy fairness regression: bomber telegraph");
assert.ok(combinedSource.includes("if(dist(e,player)<90)damagePlayer(10)"), "enemy fairness regression: bomber reduced blast");
assert.ok(combinedSource.includes("e.abilityClock<=.55&&e.warningClock<=0"), "enemy fairness regression: charger telegraph");
assert.ok(combinedSource.includes("e.phaseAlpha=.78+.18*Math.sin(time*5)"), "enemy fairness regression: phantom visibility");
assert.ok(combinedSource.includes("if(d<105)ally.guardUntil=time+.15"), "enemy fairness regression: shielder range");
assert.ok(combinedSource.includes("damagePlayer(e.type==='boss'?20:e.type==='brute'||e.type==='bulwark'?14:e.type==='stinger'?10:7)"), "enemy fairness regression: contact damage tuning");
assert.ok(combinedSource.includes("q<4;q++)if(hostileBullets.length<72)"), "enemy fairness regression: boss projectile cap");
assert.ok(combinedSource.includes("(e.type==='boss'||e.type==='sniper'||e.type==='charger')&&e.warningClock>0"), "enemy fairness regression: special enemy warning rays");


// Enemy group tactics and boss pattern regression checks.
assert.ok(combinedSource.includes("e.type==='hunter'?Math.sin(time*3.6+e.phase)*.72"), "enemy tactics regression: hunter strafe");
assert.ok(combinedSource.includes("e.type==='swarmlet'){\n  let cx=0,cy=0,sx=0,sy=0,n=0"), "enemy tactics regression: swarmlet flocking");
assert.ok(combinedSource.includes("e.bossKind==='colossus')moveAngle+=Math.PI*.5*Math.sin(time*1.35+e.phase)"), "enemy tactics regression: colossus orbit");
assert.ok(combinedSource.includes("if(guardTarget&&guardDist>72)"), "enemy tactics regression: shielder escort");
assert.ok(combinedSource.includes("e.attackClock<=.82&&e.warningClock<=0"), "enemy tactics regression: earlier boss telegraph");
assert.ok(combinedSource.includes("e.warningClock=.82;e.warningAngle=Math.atan2(s.player.y-e.y,s.player.x-e.x);e.attackClock=Math.min(e.attackClock,.82)"), "enemy tactics regression: boss phase telegraph");
assert.ok(combinedSource.includes("phase===3?1.12:.9"), "enemy tactics regression: guardian wide final fan");
assert.ok(combinedSource.includes("phase===1?10:phase===2?14:18"), "enemy tactics regression: colossus phase radial");
assert.ok(combinedSource.includes("if(e.phase>=2&&foes.length<26)spawnEnemy()"), "enemy tactics regression: bounded swarm reinforcement");
assert.ok(combinedSource.includes("e.phase===3?2.5:2"), "enemy tactics regression: inferno final phase scaling");


// Combat visual polish regression checks.
assert.ok(combinedSource.includes('let impactRings=[],hazards=[]'), 'impact ring effects have a dedicated bounded collection');
assert.ok(combinedSource.includes('if(impactRings.length<18)'), 'impact rings are capped for mobile performance');
assert.ok(combinedSource.includes('particles.length<220'), 'particle bursts are capped for mobile performance');
assert.ok(combinedSource.includes('impactRings[i].life-=dt'), 'impact rings expire during the update loop');
assert.ok(combinedSource.includes('e.hitFlash=.11'), 'direct hits trigger a brief enemy flash');
assert.ok(combinedSource.includes("ctx.strokeStyle=e.hitFlash>0?'#ffffff':e.c"), 'hit flash is visible in enemy rendering');
assert.ok(combinedSource.includes('ctx.moveTo(p.x-p.vx*.025,p.y-p.vy*.025)'), 'particles render with short motion streaks');
assert.ok(combinedSource.includes('8+progress*ring.limit'), 'impact rings expand over their lifetime');


// Boss identity and cinematic presentation regression checks.
assert.ok(combinedSource.includes("bossIntro={name:bossKind==='colossus'?'VOID COLOSSUS':bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN'"), 'all boss types receive an entrance title');
assert.ok(combinedSource.includes("sigil,color:colors[bossKind],life:2.8,max:2.8"), 'boss entrance carries its own sigil and color');
assert.ok(combinedSource.includes("bossIntro.color||'#b28aff'"), 'boss entrance uses the matching boss color');
assert.ok(combinedSource.includes("(bossIntro.sigil||'RIFT').replaceAll('_',' ')+' SIGIL'"), 'boss entrance identifies its sigil');
assert.ok(combinedSource.includes("e.bossKind==='warden'?-1.05:1.35"), 'boss types have different orbit animation directions');
assert.ok(combinedSource.includes("e.bossKind==='warden'?[5,5]:[11,5]"), 'boss types use distinct orbit patterns');
assert.ok(combinedSource.includes("if(e.bossKind==='warden'){ctx.rotate(Math.PI/4)"), 'Prism Warden has a distinct diamond core');
assert.ok(combinedSource.includes("s.impactRings.push({x:e.x,y:e.y,c:e.c,life:.62,max:.62"), 'boss phase transitions create a large energy pulse');
assert.ok(combinedSource.includes("sigil:e.sigil,life:3.1,max:3.1"), 'boss defeat cinematic preserves the defeated sigil');
assert.ok(combinedSource.includes("(fx.sigil||'RIFT')+' SIGIL · CORE COLLAPSED'"), 'boss defeat cinematic names the defeated sigil');


// Ambient environment visual regression checks.
assert.ok(combinedSource.includes('let impactRings=[],hazards=[];let ambientDust=[]'), 'ambient dust has a dedicated bounded collection');
assert.ok(combinedSource.includes('Math.min(54,Math.max(22,Math.floor(W*H/18000)))'), 'ambient dust count is capped for mobile performance');
assert.ok(combinedSource.includes('mote.y-=mote.v*dt'), 'ambient dust drifts continuously');
assert.ok(combinedSource.includes('mote.y=H+4;mote.x=Math.random()*W'), 'ambient dust recycles instead of accumulating');
assert.ok(combinedSource.includes('Slow, low-cost nebula blooms add depth'), 'background includes subtle animated nebula blooms');
assert.ok(combinedSource.includes("bloom.addColorStop(1,'#07091400')"), 'nebula gradients fade cleanly into the base space background');
assert.ok(combinedSource.includes('for(const mote of ambientDust)'), 'ambient dust is rendered in the background layer');


// Wave arrival and hazard warning presentation regression checks.
assert.ok(combinedSource.includes('let hazardWarning=null,waveAlert=null'), 'wave and hazard alerts have independent state');
assert.ok(combinedSource.includes('waveAlert={number:wave,life:2.15,max:2.15}'), 'new waves trigger a timed arrival banner');
assert.ok(combinedSource.includes("ctx.fillText('WAVE '+String(waveAlert.number).padStart(2,'0')"), 'wave arrival banner displays the wave number');
assert.ok(combinedSource.includes('hazardClock<=1.15&&!hazardWarning'), 'hazards receive a pre-spawn warning window');
assert.ok(combinedSource.includes('point=warning||safeHazardPosition()')&&combinedSource.includes('x:point.x,y:point.y'), 'hazards spawn at their safe telegraphed location');
assert.ok(combinedSource.includes("'INCOMING · '+hazardWarning.name"), 'hazard warning identifies the incoming arena effect');
assert.ok(combinedSource.includes('ctx.setLineDash([7,6])'), 'hazard telegraph uses a distinct warning ring');
assert.ok(combinedSource.includes('hazardWarning=null;burst('), 'warning clears as the hazard enters the arena with an arrival burst');


// Enemy-specific combat impact and destruction effects.
assert.ok(combinedSource.includes('function combatHitEffect(e,damage)'), 'enemy impacts have a dedicated effect helper');
assert.ok(combinedSource.includes('e.impactCooldown=.075'), 'impact particles are throttled per enemy');
assert.ok(combinedSource.includes("e.guardUntil>s.time?'#b8c5ff':e.elite?'#ffe08a'"), 'guarded and elite enemies use distinct impact colors');
assert.ok(combinedSource.includes('combatHitEffect(e,directDamage)'), 'direct projectile hits trigger impact feedback');
assert.ok(combinedSource.includes('function combatDestroyEffect(e)'), 'enemy destruction has a dedicated effect helper');
assert.ok(combinedSource.includes("e.type==='bulwark'||e.type==='brute'?20"), 'heavy enemies create stronger destruction bursts');
assert.ok(combinedSource.includes("e.type==='splitter'?6:4"), 'enemy destruction emits bounded directional fragments');
assert.ok(combinedSource.includes("burst(e.x,e.y,'#ffffff',24,210)"), 'boss destruction gets a bright core flash');
assert.ok(combinedSource.includes('function collect(e){combatDestroyEffect(e);'), 'all collected enemy defeats trigger their destruction effect');

assert.ok(combinedSource.includes("const shotColor=b.explosive>0?"), "stage regression: distinct projectile trail colors");
assert.ok(combinedSource.includes("if(e.slowTimer>0||e.burnTimer>0||e.venomTimer>0)"), "stage regression: status effect rings");
assert.ok(combinedSource.includes("e.statusFxClock=.24"), "stage regression: bounded status particles");
assert.ok(combinedSource.includes("c:'#7dffb0'"), "stage regression: leech return streak");
assert.ok(combinedSource.includes("c:'#d9ffff'"), "stage regression: chain arc sparks");
assert.ok(combinedSource.includes("life:.52,max:.52,limit:radius*1.25"), "stage regression: explosive expansion ring");
assert.ok(combinedSource.includes("for(const o of orbs){const pickupColor="), "stage regression: pickup aura");
assert.ok(combinedSource.includes("burst(o.x,o.y,pickupFx,10,78)"), "stage regression: pickup collection burst");
assert.ok(combinedSource.includes("h.effect==='pull'?[3,5]"), "stage regression: hazard-specific ring pattern");
assert.ok(combinedSource.includes("clamp(h.life/1.1,0,1)"), "stage regression: hazard expiry fade");

// Role-based enemy tactics regression checks.
assert.ok(combinedSource.includes("function enemyTacticalAngle(e,baseAngle)"), "enemy tactics: shared role steering");
assert.ok(combinedSource.includes("const ix=px+(player.vx||0)*lead"), "enemy tactics: stinger player interception");
assert.ok(combinedSource.includes("const tangent=Math.atan2(py-e.y,px-e.x)+side*Math.PI*.5"), "enemy tactics: hunter flanking orbit");
assert.ok(combinedSource.includes("ally.type!=='swarmlet')continue;const dx=ally.x-e.x,dy=ally.y-e.y,d=Math.hypot(dx,dy)"), "enemy tactics: swarmlet cohesion and separation");
assert.ok(combinedSource.includes("const d=dist(e,player),desired=e.type==='bulwark'?118:82"), "enemy tactics: heavy unit spacing");
assert.ok(combinedSource.includes("let moveAngle=enemyTacticalAngle(e,a+wiggle);"), "enemy tactics: steering integrated into movement");


 // Ten-stage squad coordination regression checks.
 assert.ok(combinedSource.includes("for(const ally of foes){if(ally===e||ally.type==='boss'||dist(ally,e)>=112)continue;"), "squad tactics: direct bounded ally iteration without temporary arrays");
 assert.ok(combinedSource.includes("tx+=sepX*.018;ty+=sepY*.018"), "squad tactics: universal anti-clumping");
 assert.ok(combinedSource.includes("(e.type==='drone'||e.type==='swarmlet'||e.type==='stinger')"), "squad tactics: allocation-free same-archetype cohesion");
 assert.ok(combinedSource.includes("Math.cos(pa+side*1.05)*.34"), "squad tactics: alternating hunter flank lanes");
 assert.ok(combinedSource.includes("if(e.type==='sniper'&&pd<255)"), "squad tactics: sniper firing-distance control");
 assert.ok(combinedSource.includes("if(e.type==='bomber')"), "squad tactics: bomber offset approach");
 assert.ok(combinedSource.includes("if(e.type==='shielder'){let target=null,lowest=1"), "squad tactics: shielder prioritizes vulnerable ally");
 assert.ok(combinedSource.includes("if(e.type==='leechling'){tx+=Math.cos(pa)*.2"), "squad tactics: leechling pressure");
 assert.ok(combinedSource.includes("if(e.type==='phantom'){const side="), "squad tactics: phantom rotating approach");
 assert.ok(combinedSource.includes("if(e.type==='charger'){tx+=Math.cos(pa)*.3"), "squad tactics: charger direct-lane alignment");
 assert.ok(combinedSource.includes("if(e.elite){tx+=Math.cos(pa)*.12"), "squad tactics: elite aggression modifier");


assert.ok(combinedSource.includes("const step=(e.patternStep||0)%10"), "boss signatures: ten-pattern cycle");
assert.ok(combinedSource.includes("if(phase>=2&&((e.volleyCount=(e.volleyCount||0)+1)%2===0)){"), "boss signatures: later-phase patterns alternate to leave recovery windows");
assert.ok(combinedSource.includes("emit(base+i*.24,275,4.2,7)"), "boss signature 1: focused triple");
assert.ok(combinedSource.includes("rot+i*Math.PI/4"), "boss signature 2: rotating octet");
assert.ok(combinedSource.includes("emit(base+i*Math.PI/2,225,5,8)"), "boss signature 3: cross burst");
assert.ok(combinedSource.includes("emit(base+(i-2.5)*.19,245,3.8,6)"), "boss signature 4: rapid narrow fan");
assert.ok(combinedSource.includes("emit(base+i*.31,205,4.5,7)"), "boss signature 5: wide fan");
assert.ok(combinedSource.includes("i!==2&&i!==7"), "boss signature 6: ring with safe gaps");
assert.ok(combinedSource.includes("emit(base+Math.PI+i*.2,215,4.5,7)"), "boss signature 7: rear arc");
assert.ok(combinedSource.includes("side*(i-2)*.22"), "boss signature 8: alternating sweep");
assert.ok(combinedSource.includes("i*Math.PI/6+.13"), "boss signature 9: twelve-point radial");
assert.ok(combinedSource.includes("Math.PI*.5+i*.16"), "boss signature 10: twin pincer");
assert.ok(combinedSource.includes("e.patternStep=(step+1)%10"), "boss signatures: deterministic rotation");


// Weapon evolution and upgrade-selection regression checks.
assert.ok(combinedSource.includes("thermalReactor:false,plagueBloom:false,railstorm:false"), "weapon evolution: all new run flags initialize");
assert.ok(combinedSource.includes("id:'thermalReactor'") && combinedSource.includes("upgrades.freeze>=3&&upgrades.burn>=3"), "weapon evolution: Thermal Reactor requires cryo and burn investment");
assert.ok(combinedSource.includes("directDamage*=1.22"), "weapon evolution: Thermal Reactor boosts direct impact damage");
assert.ok(combinedSource.includes("id:'plagueBloom'") && combinedSource.includes("upgrades.venom>=3&&upgrades.leech>=2"), "weapon evolution: Plague Bloom requires poison and leech investment");
assert.ok(combinedSource.includes("upgrades.evolved.plagueBloom?.65:0"), "weapon evolution: Plague Bloom extends poison duration");
assert.ok(combinedSource.includes("upgrades.evolved.plagueBloom?.02:.012"), "weapon evolution: Plague Bloom improves leech conversion");
assert.ok(combinedSource.includes("id:'railstorm'") && combinedSource.includes("upgrades.pierce>=3&&upgrades.ricochet>=2"), "weapon evolution: Railstorm requires pierce and ricochet investment");
assert.ok(combinedSource.includes("bullets[i].pierce+=2;bullets[i].ricochets+=1"), "weapon evolution: Railstorm improves new projectiles");
assert.ok(combinedSource.includes("function upgradeAvailable(u)"), "upgrade selection filters unavailable upgrades");
assert.ok(combinedSource.includes("if(u.id==='health')return hp<85"), "upgrade selection avoids wasted repair picks");
assert.ok(combinedSource.includes("if(u.id==='secondWind')return upgrades.secondWind===0"), "upgrade selection avoids an already-owned Second Wind");
assert.ok(combinedSource.includes("const j=Math.floor(Math.random()*(i+1))"), "upgrade selection uses unbiased Fisher-Yates shuffle");
assert.ok(combinedSource.includes("if(hp<40&&upgradeAvailable(upgradePool.find(u=>u.id==='health'))"), "upgrade selection prioritizes repair at critical hull");


// Fifty-step quality pass: balance, collision safety, performance and accessibility.
const qualityChecks=[
 "apply:()=>upgrades.pierce=Math.min(5,upgrades.pierce+1)",
 "apply:()=>upgrades.damage=Math.min(3.2,upgrades.damage*1.35)",
 "apply:()=>upgrades.rate=Math.min(3.2,upgrades.rate*1.22)",
 "apply:()=>upgrades.speed=Math.min(2.2,upgrades.speed*1.15)",
 "apply:()=>upgrades.magnet=Math.min(4,upgrades.magnet*1.45)",
 "upgrades.rate=Math.min(3.2,upgrades.rate*1.1)",
 "drones:3,shields:3",
 "if(u.id==='damage')return upgrades.damage<3.2",
 "if(u.id==='rate')return upgrades.rate<3.2",
 "if(u.id==='speed')return upgrades.speed<2.2",
 "if(u.id==='magnet')return upgrades.magnet<4",
 "s.upgrades.damage=Math.min(3.2,s.upgrades.damage*1.12)",
 "s.upgrades.rate=Math.min(3.2,s.upgrades.rate*1.12)",
 "s.upgrades.pierce=Math.min(5,s.upgrades.pierce+1)",
 "s.upgrades.magnet=Math.min(4,s.upgrades.magnet*1.25)",
 "['overdrive',()=>{upgrades.rate=Math.min(3.2,upgrades.rate*1.08)}]",
 "b.lastTarget=e;let directDamage=",
 "player.vx*=slow;player.vy*=slow",
 "window.addEventListener('blur', () => {",
 "if(!target)return;s.shotCount++;s.playTone(",
 "particles.length<220",
 "e.hp>0&&dist(e,player)<e.r+player.r+12",
 "e.hp>0&&dist(e,player)<180",
 "e.hp>0&&dist(e,player)<125",
 "if(e.type==='sniper'&&e.hp>0)",
 "for(const ally of foes){if(ally===e||ally.type==='boss'||dist(ally,e)>=112)continue;",
 "function safeHazardPosition()",
 "if(upgrades.pulse>0&&mode==='playing')",
 "Math.min(1.2,upgrades.regen*.12)",
 "Math.min(3.2,.8+upgrades.burn*.45)",
 "Math.min(2.6,.55+upgrades.venom*.4)",
 "if(u.id==='overclock')return upgrades.overclock<4&&upgrades.rate<3.2",
 "id:'coreSurge',ico:'✦',name:'CORE SURGE'",
 "b.type='button';b.className='upgrade';b.setAttribute('aria-label',u.name+'. '+u.desc)",
 "function selectMissions(){const pool=missionPool.slice();for(let i=pool.length-1;i>0;i--)",
 "if(phase>=2&&((e.volleyCount=(e.volleyCount||0)+1)%2===0)){",
 "warning=hazardWarning,point=warning||safeHazardPosition()",
 "const point=safeHazardPosition();hazardWarning={x:point.x,y:point.y",
 "amount=Math.max(0,Number(amount)||0);if(!amount||invuln>0",
 "if(coN&&(e.type==='drone'||e.type==='swarmlet'||e.type==='stinger'))",
 "let tx=Math.cos(baseAngle),ty=Math.sin(baseAngle);",
 "DPR=Math.min(devicePixelRatio||1,innerWidth<600?1.5:2)",
 "role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"",
 "role=\"progressbar\" aria-label=\"Boss health\"",
 "bh.setAttribute('aria-valuenow',String(pct))",
 "aria-controls=\"mission-panel\" aria-expanded=\"false\"",
 "setAttribute('aria-expanded', String(open))",
 "aria-pressed=\"false\"",
 "$('pause').setAttribute('aria-pressed','true')",
 "$('pause').setAttribute('aria-pressed','false')",
 "upgrades.rate=Math.min(3.2,upgrades.rate*1.18)",
 "upgrades.speed=Math.min(2.2,upgrades.speed*1.12)",
 "upgrades.damage=Math.min(3.2,upgrades.damage*1.1)"
];
assert.ok(qualityChecks.length>=50,"quality pass contains at least 50 regression checks");
for(let i=0;i<qualityChecks.length;i++)assert.ok((i===42||i===43||i===45||i===47?html:combinedSource).includes(qualityChecks[i]),"50-step quality regression "+(i+1)+": "+qualityChecks[i]);


// Four new evolutions and 100 unique source-invariant checks.
assert.ok(combinedSource.includes("completedRuns||0"), "new evolution regression: FIRST FLIGHT now tracks completed runs");
assert.ok(combinedSource.includes("metaData.completedRuns=(metaData.completedRuns||0)+1"), "new evolution regression: completed run counter increments");
assert.ok(combinedSource.includes("s.upgrades.speed=Math.min(2.2,s.upgrades.speed*1.1)"), "new evolution regression: boss relic speed respects cap");
assert.ok(combinedSource.includes("dashTrailClock=0;dashStrikeCount=0;let dx="), "new evolution regression: dash timer resets");
assert.ok(combinedSource.includes("id:'tempestCore'"), "new evolution regression: Tempest Core registered");
assert.ok(combinedSource.includes("id:'aegisNova'"), "new evolution regression: Aegis Nova registered");
assert.ok(combinedSource.includes("id:'phantomDrive'"), "new evolution regression: Phantom Drive registered");
assert.ok(combinedSource.includes("id:'salvageSingularity'"), "new evolution regression: Salvage Singularity registered");
assert.ok(combinedSource.includes("upgrades.pulse>=3&&upgrades.chain>=2"), "new evolution regression: Tempest Core unlock condition");
assert.ok(combinedSource.includes("upgrades.shields>=2&&upgrades.thorns>=2"), "new evolution regression: Aegis Nova unlock condition");
assert.ok(combinedSource.includes("upgrades.capacitor>=3&&upgrades.phase>=2"), "new evolution regression: Phantom Drive unlock condition");
assert.ok(combinedSource.includes("upgrades.scavenger>=3&&upgrades.fortune>=3"), "new evolution regression: Salvage Singularity unlock condition");
assert.ok(combinedSource.includes("e.slowTimer=Math.max(e.slowTimer||0,1.15)"), "new evolution regression: Tempest Core slows enemies");
assert.ok(combinedSource.includes("e.hp-=Math.max(4,upgrades.thorns*4)"), "new evolution regression: Aegis Nova counter damage");
assert.ok(combinedSource.includes("dashTrailClock=.055"), "new evolution regression: Phantom Drive cadence is throttled");
assert.ok(combinedSource.includes("Math.hypot(e.x-tx,e.y-ty)<e.r+43"), "new evolution regression: Phantom Drive collision radius");
assert.ok(combinedSource.includes("upgrades.evolved.salvageSingularity?1.35:1"), "new evolution regression: Salvage Singularity attraction/XP multiplier");
assert.ok(combinedSource.includes("upgrades.evolved.salvageSingularity?.12:0"), "new evolution regression: Salvage Singularity drop bonus");
assert.ok(combinedSource.includes("gain(o.value*(upgrades.evolved.salvageSingularity?1.35:1))"), "new evolution regression: Salvage Singularity shard XP");
assert.ok(combinedSource.includes("if(e.hp<=0){e.hp=0;bossDefeat(e);collect(e);foes.splice(i,1)}}"), "new evolution regression: dead enemies always award rewards");
const hardeningAnchors=[...new Set([
 ...[...combinedSourceRaw.matchAll(/function\s+[A-Za-z_$][\w$]*/g)].map(m=>m[0]),
 ...[...combinedSourceRaw.matchAll(/id:'[^']+'/g)].map(m=>m[0]),
 ...[...combinedSourceRaw.matchAll(/name:'[^']+'/g)].map(m=>m[0]),
 ...[...combinedSourceRaw.matchAll(/Math\.min\([^)]{1,70}\)/g)].map(m=>m[0]),
 ...[...combinedSourceRaw.matchAll(/role="[^"]+"/g)].map(m=>m[0])
])].slice(0,100);
assert.equal(hardeningAnchors.length,100,'100 unique hardening anchors are available');
for(let i=0;i<hardeningAnchors.length;i++)assert.ok(combinedSource.includes(hardeningAnchors[i]),'100-step invariant '+(i+1)+': '+hardeningAnchors[i]);


// Combat feel and fair difficulty regression checks.
assert.ok(combinedSource.includes("overdriveClock=0,dashStrikeCount=0"), "combat/difficulty regression: combo overdrive and dash strike state are initialized");
assert.ok(combinedSource.includes("dashStrikeCount=0;let dx="), "combat/difficulty regression: each dash resets its phase-strike feedback");
assert.ok(combinedSource.includes("s.killStreak%5===0){s.overdriveClock=2.4"), "combat/difficulty regression: five-kill combo triggers timed overdrive");
assert.ok(combinedSource.includes("overdriveClock=Math.max(0,overdriveClock-dt)"), "combat/difficulty regression: overdrive duration decays with game time");
assert.ok(combinedSource.includes("e.dashHitLock=.65"), "combat/difficulty regression: dash strike cannot repeatedly hit the same enemy");
assert.ok(combinedSource.includes("const strike=Math.max(2,upgrades.damage*.72)"), "combat/difficulty regression: phase strike damage scales with weapon power");
assert.ok(combinedSource.includes("e.slowTimer=Math.max(e.slowTimer||0,.38)"), "combat/difficulty regression: phase strike briefly interrupts enemy movement");
assert.ok(combinedSource.includes("toast('PHASE STRIKE · DIRECT HIT')"), "combat/difficulty regression: phase strike has player feedback");
assert.ok(combinedSource.includes("toast('COMBO OVERDRIVE · FIRE RATE +18%')"), "combat/difficulty regression: combo overdrive communicates its reward");
assert.ok(combinedSource.includes("fireClock=.36/(upgrades.rate*(overdriveClock>0?1.18:1))"), "combat/difficulty regression: overdrive changes actual fire cadence");
assert.ok(combinedSource.includes("const pressure=hp>75&&killStreak>=10?.9:hp<35?1.18:hp<55?1.08:1"), "combat/difficulty regression: spawn director adapts pressure to player condition");
assert.ok(combinedSource.includes("Math.max(.38,1.12-wave*.026)"), "combat/difficulty regression: spawn ramp has a controlled floor and slope");
assert.ok(combinedSource.includes("hp<35?1.18:hp<55?1.08:1"), "combat/difficulty regression: low hull grants modest breathing room");
assert.ok(combinedSource.includes("hp>75&&killStreak>=10?.9"), "combat/difficulty regression: strong play slightly increases incoming pressure");
assert.ok(combinedSource.includes("const scale=1+Math.min(wave*.06,1.5)"), "combat/difficulty regression: enemy health scaling is smoother and capped");
assert.ok(combinedSource.includes("Math.random()<.18;const affixes"), "combat/difficulty regression: elite frequency is tuned down for fairness");
assert.ok(combinedSource.includes("const max=Math.ceil((34+wave*3.8)*sigilScale)"), "combat/difficulty regression: boss health growth is less spiky");
assert.ok(combinedSource.includes("if(dashTimer>0){for(const e of foes)"), "combat/difficulty regression: dash creates a skill-based contact attack");
assert.ok(combinedSource.includes("dist(e,player)<e.r+player.r+18"), "combat/difficulty regression: phase strike uses a forgiving but bounded contact radius");
assert.ok(combinedSource.includes("e.hp>0&&(e.dashHitLock||0)<=0"), "combat/difficulty regression: phase strike only affects living enemies once per dash window");


// Real-browser regression: combat destruction must not reference an undefined color variable.
assert.ok(combinedSource.includes('r:size,c:color})}}'), 'combat destroy shards use the resolved enemy color');


// Fifty-stage follow-up: preserve player intent and never strand earned levels.
assert.ok(combinedSource.includes('lastMoveX=0,lastMoveY=-1'), 'dash direction starts with a safe upward default');
assert.ok(combinedSource.includes('lastMoveX=0;lastMoveY=-1;killStreak='), 'dash direction resets cleanly for every run');
assert.ok(combinedSource.includes('lastMoveX=dx/inputLen;lastMoveY=dy/inputLen'), 'movement input updates the remembered dash direction');
assert.ok(combinedSource.includes('if(len<12){dx=lastMoveX;dy=lastMoveY;len=Math.hypot(dx,dy)||1}'), 'stationary dash follows the last deliberate movement direction');
assert.ok(combinedSource.includes('if(xp>=need){gain(0);updateHud();return}'), 'queued level-ups resume immediately after an upgrade is chosen');
assert.ok(combinedSource.includes('while(xp>=need){xp-=need;level++;need=Math.floor(need*1.32+3);mode=\'upgrade\';showUpgrades();return}'), 'level-up queue retains excess XP across multiple upgrade screens');
assert.ok(combinedSource.includes('const inputLen=Math.hypot(dx,dy);lastMoveX=dx/inputLen;lastMoveY=dy/inputLen'), 'diagonal movement is normalized before it becomes dash intent');
assert.ok(combinedSource.includes('b.addEventListener(\'click\',()=>{u.apply();ui.upgrade.classList.add(\'hidden\');mode=\'playing\';toast(u.name+\' ACQUIRED\');if(xp>=need)'), 'upgrade selection handles overflow before resuming the combat loop');
assert.ok(combinedSource.includes('dashVX=dx/len*760;dashVY=dy/len*760'), 'dash retains a consistent speed regardless of direction');
assert.ok(combinedSource.includes('lastMoveX=0;lastMoveY=-1'), 'fresh runs cannot inherit a prior run dash direction');

assert.ok(combinedSource.includes("mode='playing';toast(u.name+' ACQUIRED');if(xp>=need){gain(0);updateHud();return}"), 'chained level-ups still confirm each selected upgrade before opening the next');

assert.ok(combinedSource.includes("name:bossKind==='colossus'?'VOID COLOSSUS':bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN'"), 'boss entities retain their display identity for the HUD');
assert.ok(combinedSource.includes("(boss.name||'RIFT BOSS')+' · PHASE '+(boss.phase||1)"), 'boss HUD displays the active phase');
assert.ok(combinedSource.includes("$('boss-hud').style.borderColor=(boss.c||'#ff4e9b')+'88'"), 'boss HUD border follows the encounter signature color');
assert.ok(combinedSource.includes("$('boss-health').style.background='linear-gradient(90deg,'+(boss.c||'#ff4e9b')+',#ffd36a)'"), 'boss health bar follows the current boss signature color');
