(async()=>{
'use strict';
const metaStore=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/storage.mjs');
const {rand,clamp,dist,fmt}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/math.mjs');
const {missionPool,cosmeticCatalog,createAchievementCatalog}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/catalogs.mjs');
const {bindInput}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/input.mjs');
const {createRenderer}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/render.mjs');
const {createBossSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/bosses.mjs');
const {createCombatSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/combat.mjs');
const {createUpgradeCatalog}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/upgrade-catalog.mjs');
const {createUpgradeSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/upgrade-system.mjs');
const {createPlayerActions}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/player-actions.mjs');
const {createProgressionSystem}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/progression.mjs');
let missionEvent,updateLifetime,selectMissions,renderMissions,renderAchievements,completedMissionCount,openProgress,renderDaily,claimDaily,recordRun,renderShop;
let activateDash,damagePlayer;
let upgradeAvailable,showUpgrades;
let upgradePool,evolutionPool;
let fire,burst,combatHitEffect,combatDestroyEffect,collect,gain;
let bossPhaseUpdate,bossVolley,bossDefeat;
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const ui={menu:$('menu'),upgrade:$('upgrade'),pause:$('pause-screen'),over:$('over'),score:$('score'),wave:$('wave'),hp:$('hp'),shield:$('shield'),level:$('level'),xp:$('xpbar'),best:$('best'),toast:$('toast')};
let W=0,H=0,DPR=1,last=0,mode='menu',audioCtx=null,time=0,score=0,wave=1,hp=100,xp=0,level=1,need=8,shake=0,flash=0;
let impactRings=[],hazards=[];let ambientDust=[];let hazardWarning=null,waveAlert=null,hazardClock=7,hazardIndex=0,pulseClock=12,shotCount=0,playerSlow=0,missionTick=0,tutorialPending=false,killStreak=0,streakClock=0,streakRewardMark=0,waveGrace=0,dashCooldown=0,dashTimer=0,dashVX=0,dashVY=0,dashTrailClock=0,lastMoveX=0,lastMoveY=-1,metaData={version:1,kills:0,bosses:0,shards:0,runs:0,bestWave:1,credits:0,claimed:[],achievementClaims:[],records:[],bestScore:0,settings:{sound:true,haptics:true,reducedShake:false},cosmetics:{owned:["hull-cyan","trail-cyan"],hull:"hull-cyan",trail:"trail-cyan"}};let player,bullets=[],hostileBullets=[],foes=[],orbs=[],particles=[],stars=[],bossCinematics=[],bossIntro=null,keys={},pointer={x:0,y:0,active:false},spawnClock=0,fireClock=0,droneClock=0,invuln=0,overdriveClock=0,dashStrikeCount=0,toastClock=0,bossWaveSpawned=0;
let upgrades={damage:1,rate:1,speed:1,magnet:1,health:0,pierce:0,drones:0,shields:0,spread:0,explosive:0,chain:0,evolved:{novaFan:false,stormArray:false,bombardDrones:false,thermalReactor:false,plagueBloom:false,railstorm:false,tempestCore:false,aegisNova:false,phantomDrive:false,salvageSingularity:false},armor:0,crit:0,scavenger:0,regen:0,xpBoost:0,overclock:0,thorns:0,capacitor:0,fortune:0,secondWind:0,freeze:0,burn:0,venom:0,ricochet:0,leech:0,pulse:0,echo:0,bounty:0,phase:0};
const bestKey='neonrift-best-v1',metaKey='neonRiftMetaV1';
function createDefaultMeta(){return metaStore.createDefaultMeta()}
function loadMeta(){metaData=metaStore.loadMeta(window,metaKey)}
function saveMeta(){metaStore.saveMeta(window,metaKey,metaData)}
function playTone(freq=440,duration=.07,type='sine',volume=.035,slide=0){
 if(!metaData.settings?.sound)return;
 try{
  const AudioCtor=window.AudioContext||window.webkitAudioContext;if(!AudioCtor)return;
  audioCtx=audioCtx||new AudioCtor();if(audioCtx.state==='suspended')audioCtx.resume();
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;
  osc.type=type;osc.frequency.setValueAtTime(freq,now);if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq+slide),now+duration);
  gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now);osc.stop(now+duration);
 }catch(_){}
}
function haptic(pattern=18){if(!metaData.settings?.haptics)return;try{if(navigator.vibrate)navigator.vibrate(pattern)}catch(_){}}
function renderSettings(){
 const pairs=[['setting-sound','sound'],['setting-haptics','haptics'],['setting-shake','reducedShake']];
 for(const [id,key] of pairs){const btn=$(id),on=!!metaData.settings[key];btn.textContent=on?'ON':'OFF';btn.classList.toggle('off',!on);btn.setAttribute('aria-pressed',String(on))}
}
function toggleSetting(key){metaData.settings[key]=!metaData.settings[key];saveMeta();renderSettings();if(key==='sound'&&metaData.settings.sound)playTone(620,.09,'triangle',.04,180)}

loadMeta();if(metaData.claimed.includes('violet-trail')&&!metaData.cosmetics.owned.includes('trail-violet')){metaData.cosmetics.owned.push('trail-violet');saveMeta()}