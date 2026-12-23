(async()=>{
'use strict';
const metaStore=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/storage.mjs');
const {rand,clamp,dist,fmt}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/math.mjs');
const {missionPool,cosmeticCatalog,createAchievementCatalog}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/catalogs.mjs');
const {bindInput}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/input.mjs');
const {createRenderer}=await import('https://cdn.jsdelivr.net/gh/zekainstabot/random@main/render.mjs');
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const ui={menu:$('menu'),upgrade:$('upgrade'),pause:$('pause-screen'),over:$('over'),score:$('score'),wave:$('wave'),hp:$('hp'),shield:$('shield'),level:$('level'),xp:$('xpbar'),best:$('best'),toast:$('toast')};
let W=0,H=0,DPR=1,last=0,mode='menu',audioCtx=null,time=0,score=0,wave=1,hp=100,xp=0,level=1,need=8,shake=0,flash=0;
let impactRings=[],hazards=[];let ambientDust=[];let hazardWarning=null,waveAlert=null,hazardClock=7,hazardIndex=0,pulseClock=12,shotCount=0,playerSlow=0,missionState=[],missionTick=0,tutorialPending=false,killStreak=0,streakClock=0,streakRewardMark=0,waveGrace=0,dashCooldown=0,dashTimer=0,dashVX=0,dashVY=0,dashTrailClock=0,lastMoveX=0,lastMoveY=-1,metaData={version:1,kills:0,bosses:0,shards:0,runs:0,bestWave:1,credits:0,claimed:[],achievementClaims:[],records:[],bestScore:0,settings:{sound:true,haptics:true,reducedShake:false},cosmetics:{owned:["hull-cyan","trail-cyan"],hull:"hull-cyan",trail:"trail-cyan"}};let player,bullets=[],hostileBullets=[],foes=[],orbs=[],particles=[],stars=[],bossCinematics=[],bossIntro=null,keys={},pointer={x:0,y:0,active:false},spawnClock=0,fireClock=0,droneClock=0,invuln=0,overdriveClock=0,dashStrikeCount=0,toastClock=0,bossWaveSpawned=0;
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

function missionValue(m){return m.id==='kills'||m.id==='boss'||m.id==='shards'?m.progress:m.id==='survive'?Math.floor(time):wave}
function renderMissions(){const list=$('mission-list');if(!list)return;list.innerHTML='';let done=0;for(const m of missionState){const value=Math.min(m.goal,missionValue(m));if(m.done)done++;const row=document.createElement('div');row.className='mission-row';row.innerHTML='<strong><span>'+m.name+'</span><span>'+(m.done?'✓':value+'/'+m.goal)+'</span></strong><small>'+m.desc+(m.done?' · +25 RIFT CREDITS':'')+'</small><div class="mission-bar"><i style="width:'+(value/m.goal*100)+'%"></i></div>';list.appendChild(row)}$('mission-count').textContent=done+'/3';$('meta-progress').textContent='LIFETIME KILLS '+metaData.kills+' · BOSSES '+metaData.bosses+' · '+metaData.credits+' RIFT CREDITS'}
function missionEvent(id,n=1){for(const m of missionState){if(m.id!==id||m.done)continue;m.progress=Math.min(m.goal,m.progress+n);if(m.progress>=m.goal){m.done=true;metaData.credits+=25;score+=250;toast('DIRECTIVE COMPLETE · +25 CREDITS');saveMeta()}}renderMissions()}
function selectMissions(){const pool=missionPool.slice();for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}missionState=pool.slice(0,3).map(m=>({...m,progress:0,done:false}));renderMissions()}
function updateLifetime(id,n=1){metaData[id]=(metaData[id]||0)+n;if(metaData.kills>=100&&!metaData.claimed.includes('violet-trail')){metaData.claimed.push('violet-trail');metaData.cosmetics.owned.push('trail-violet');metaData.credits+=100;toast('PERMANENT UNLOCK · VIOLET TRAIL')}if(metaData.bosses>=10&&!metaData.claimed.includes('aegis-start')){metaData.claimed.push('aegis-start');metaData.credits+=150;toast('PERMANENT UNLOCK · START SHIELD')}saveMeta();renderMissions()}
const achievementCatalog=createAchievementCatalog(metaData);
function achievementDone(a){return a.value()>=a.goal}
function renderAchievements(){
 const list=$('achievement-list');if(!list)return;
 $('progress-balance').textContent=metaData.credits+' RIFT CREDITS';
 list.innerHTML='';
 for(const a of achievementCatalog){
  const done=achievementDone(a),claimed=metaData.achievementClaims.includes(a.id),value=Math.min(a.goal,a.value());
  const card=document.createElement('div');card.className='progress-card'+(done?' done':'');
  card.innerHTML='<b>'+a.name+'</b><small>'+a.desc+'</small><small>'+(done?'COMPLETED':value.toLocaleString()+'/'+a.goal.toLocaleString())+' · '+a.reward+' CREDITS</small><button '+(!done||claimed?'disabled':'')+'>'+(claimed?'CLAIMED':done?'CLAIM REWARD':'IN PROGRESS')+'</button>';
  card.querySelector('button').addEventListener('click',()=>{if(!achievementDone(a)||metaData.achievementClaims.includes(a.id))return;metaData.achievementClaims.push(a.id);metaData.credits+=a.reward;saveMeta();renderAchievements();toast(a.name+' · +'+a.reward+' CREDITS')});
  list.appendChild(card);
 }
 const records=$('record-list');records.innerHTML='';
 if(!metaData.records.length)records.innerHTML='<div class="record-row">No runs recorded yet.</div>';
 metaData.records.forEach((r,i)=>{const row=document.createElement('div');row.className='record-row';row.innerHTML='<span>#'+(i+1)+' · WAVE '+r.wave+'</span><strong>'+fmt(r.score)+'</strong>';records.appendChild(row)});
}
function openProgress(){renderAchievements();$('progress').classList.remove('hidden')}
function localDayKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function renderDaily(){const claimed=metaData.dailyClaim===localDayKey();$('daily-status').textContent=claimed?'Today’s supply has already been collected. Come back tomorrow.':'Your daily supply is ready. Claim it once today.';$('daily-collect').disabled=claimed;$('daily-collect').textContent=claimed?'ALREADY COLLECTED':'COLLECT +30 CREDITS'}
function claimDaily(){if(metaData.dailyClaim===localDayKey()){renderDaily();return}metaData.dailyClaim=localDayKey();metaData.credits+=30;saveMeta();renderDaily();toast('DAILY SUPPLY · +30 CREDITS')}
function recordRun(){
 metaData.completedRuns=(metaData.completedRuns||0)+1;
 const run={score:Math.floor(score),wave:wave};
 metaData.records=[run,...(Array.isArray(metaData.records)?metaData.records:[])].sort((a,b)=>b.score-a.score).slice(0,5);
 metaData.bestScore=Math.max(Number(metaData.bestScore)||0,score);
}
function renderShop(){const list=$('store-items');if(!list)return;$('store-balance').textContent=metaData.credits+' RIFT CREDITS';list.innerHTML='';for(const item of cosmeticCatalog){const owned=metaData.cosmetics.owned.includes(item.id),equipped=metaData.cosmetics[item.type]===item.id;const card=document.createElement('div');card.className='store-item';card.innerHTML='<div class="store-swatch" style="background:'+item.color+';color:'+item.color+'"></div><b>'+item.name+'</b><small>'+item.desc+'</small><button data-cosmetic="'+item.id+'">'+(equipped?'EQUIPPED':owned?'EQUIP':item.cost+' CREDITS')+'</button>';const btn=card.querySelector('button');btn.disabled=equipped;btn.addEventListener('click',()=>{if(owned){metaData.cosmetics[item.type]=item.id;saveMeta();renderShop();return}if(metaData.credits<item.cost){toast('NOT ENOUGH RIFT CREDITS');return}metaData.credits-=item.cost;metaData.cosmetics.owned.push(item.id);metaData.cosmetics[item.type]=item.id;saveMeta();renderShop();toast(item.name+' UNLOCKED')});list.appendChild(card)}}
function resize(){DPR=Math.min(devicePixelRatio||1,innerWidth<600?1.5:2);W=innerWidth;H=innerHeight;canvas.width=Math.floor(W*DPR);canvas.height=Math.floor(H*DPR);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);if(player){player.x=clamp(player.x,24,W-24);player.y=clamp(player.y,70,H-45)}stars=Array.from({length:Math.floor(W*H/8500)},()=>({x:Math.random()*W,y:Math.random()*H,z:rand(.25,1),p:rand(0,6.28)}));ambientDust=Array.from({length:Math.min(54,Math.max(22,Math.floor(W*H/18000)))},()=>({x:Math.random()*W,y:Math.random()*H,r:rand(.7,1.8),v:rand(5,17),a:rand(.18,.58),p:rand(0,6.28)}))}
addEventListener('resize',resize,{passive:true});resize();
function best(){return metaStore.best(window,bestKey,metaData)}
function toast(s){ui.toast.textContent=s;ui.toast.classList.add('show');toastClock=1.5}
function updateHud(){document.querySelector('.hud').classList.toggle('critical',hp<=25);$('dash-button').disabled=dashCooldown>0;$('dash-cooldown').textContent=dashCooldown>0?dashCooldown.toFixed(1)+'s':'READY';const waveLeft=Math.max(0,24-(time%24));$('wave-countdown').textContent=Math.ceil(waveLeft)+'s';$('wavebar').style.width=((24-waveLeft)/24*100)+'%';const boss=foes.find(e=>e.type==='boss');const bh=$('boss-hud');if(boss){bh.classList.remove('hidden');$('boss-name').textContent=(boss.name||'RIFT BOSS')+' · PHASE '+(boss.phase||1);$('boss-hud').style.borderColor=(boss.c||'#ff4e9b')+'88';$('boss-health').style.background='linear-gradient(90deg,'+(boss.c||'#ff4e9b')+',#ffd36a)';$('boss-health').style.boxShadow='0 0 12px '+(boss.c||'#ff4e9b');const pct=Math.max(0,Math.ceil(boss.hp/boss.max*100));$('boss-percent').textContent=pct+'%';bh.setAttribute('aria-valuenow',String(pct));$('boss-health').style.width=pct+'%'}else bh.classList.add('hidden');ui.score.textContent=fmt(score);ui.wave.textContent=String(wave).padStart(2,'0');ui.hp.textContent=Math.ceil(hp)+'%';ui.shield.textContent=upgrades.shields;ui.level.textContent='LV '+level;ui.xp.style.width=(xp/need*100)+'%'}
function reset(){score=0;wave=1;hp=100;overdriveClock=0;dashStrikeCount=0;dashCooldown=0;dashTimer=0;dashVX=0;dashVY=0;lastMoveX=0;lastMoveY=-1;killStreak=0;streakClock=0;streakRewardMark=0;waveGrace=0;$("streak-hud").classList.add("hidden");xp=0;level=1;need=8;time=0;shake=0;flash=0;spawnClock=.5;fireClock=0;droneClock=.35;invuln=0;bossWaveSpawned=0;bossCinematics=[];bossIntro=null;impactRings=[];hazards=[];hazardClock=7;hazardIndex=0;pulseClock=12;shotCount=0;playerSlow=0;bullets=[];hostileBullets=[];foes=[];orbs=[];particles=[];upgrades={damage:1,rate:1,speed:1,magnet:1,health:0,pierce:0,drones:0,shields:metaData.claimed.includes('aegis-start')?1:0,spread:0,explosive:0,chain:0,evolved:{novaFan:false,stormArray:false,bombardDrones:false,thermalReactor:false,plagueBloom:false,railstorm:false,tempestCore:false,aegisNova:false,phantomDrive:false,salvageSingularity:false},armor:0,crit:0,scavenger:0,regen:0,xpBoost:0,overclock:0,thorns:0,capacitor:0,fortune:0,secondWind:0,freeze:0,burn:0,venom:0,ricochet:0,leech:0,pulse:0,echo:0,bounty:0,phase:0};missionTick=0;selectMissions();metaData.runs++;saveMeta();player={x:W/2,y:H*.68,vx:0,vy:0,r:13,trail:[]};updateHud()}
function start(){if(!metaData.tutorialSeen&&!tutorialPending){tutorialPending=true;$('tutorial').classList.remove('hidden');return}reset();mode='playing';ui.menu.classList.add('hidden');ui.over.classList.add('hidden');ui.pause.classList.add('hidden');ui.upgrade.classList.add('hidden');$('hint').innerHTML='MOVE · AUTO FIRE<br>Collect energy shards to evolve';last=performance.now();requestAnimationFrame(loop)}
function launchAfterTutorial(){metaData.tutorialSeen=true;saveMeta();tutorialPending=false;$('tutorial').classList.add('hidden');start()}
function pause(){if(mode!=='playing')return;mode='paused';$('pause').setAttribute('aria-pressed','true');$('pause-summary').textContent='WAVE '+wave+' · LEVEL '+level+' · SCORE '+fmt(score)+' · KILLS '+metaData.kills;ui.pause.classList.remove('hidden')}
function resume(){if(mode!=='paused')return;mode='playing';$('pause').setAttribute('aria-pressed','false');ui.pause.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}
function end(){mode='over';metaData.bestWave=Math.max(metaData.bestWave,wave);recordRun();saveMeta();renderAchievements();renderMissions();const completed=missionState.filter(m=>m.done).length;const b=Math.max(best(),score);metaData.bestScore=Math.max(Number(metaData.bestScore)||0,b);metaStore.setBest(window,bestKey,b);saveMeta();$('final-score').textContent=fmt(score);$('final-best').textContent=fmt(b);$('result').textContent='Wave '+wave+' · Level '+level+' · Directives '+completed+'/3 completed. Lifetime kills: '+metaData.kills+'.';ui.over.classList.remove('hidden');ui.best.textContent=fmt(b)}
function spawnBoss(){bossWaveSpawned=wave;const edge=Math.floor(Math.random()*4);let x=edge===0?rand(70,W-70):edge===1?W+45:edge===2?rand(70,W-70):-45;let y=edge===0?-45:edge===1?rand(100,H-100):edge===2?H+45:rand(100,H-100);const bossKind=wave%15===0?'colossus':wave%10===0?'warden':'guardian';const sigils=['TEMPEST','MIRROR','LEECH','FORTRESS','VOID','INFERNO','FROST','SWARM','HUNTER','OVERLORD'];const sigil=sigils[Math.floor(Math.random()*sigils.length)];const sigilScale={TEMPEST:1.12,MIRROR:1.2,LEECH:1.35,FORTRESS:1.65,VOID:1.25,INFERNO:1.1,FROST:1.15,SWARM:1.3,HUNTER:1.18,OVERLORD:1.8}[sigil];const max=Math.ceil((34+wave*3.8)*sigilScale);const colors={guardian:'#ff4e9b',warden:'#62f5ff',colossus:'#b28aff'};foes.push({x,y,r:bossKind==='colossus'?43:34,hp:max,max,s:bossKind==='colossus'?15:22+wave*.35,v:250,c:colors[bossKind],value:250+wave*8,type:'boss',name:bossKind==='colossus'?'VOID COLOSSUS':bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN',bossKind,sigil,attackClock:1.1,phase:1,phaseFlash:0,warningClock:0,warningAngle:0,comboStep:0});bossIntro={name:bossKind==='colossus'?'VOID COLOSSUS':bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN',sigil,color:colors[bossKind],life:2.8,max:2.8};toast(bossKind.toUpperCase()+' · '+sigil+' SIGIL DETECTED')}
const specialPickups=[['repair',()=>{hp=Math.min(100,hp+18)}],['shield',()=>{upgrades.shields=Math.min(3,upgrades.shields+1)}],['coolant',()=>{dashCooldown=0}],['overdrive',()=>{upgrades.rate=Math.min(3.2,upgrades.rate*1.08)}],['nanites',()=>{hp=Math.min(100,hp+8);upgrades.regen=Math.min(4,upgrades.regen+1)}],['battery',()=>{upgrades.shields=Math.min(3,upgrades.shields+2)}],['data',()=>{gain(6)}],['cache',()=>{metaData.credits+=4;saveMeta()}],['nova',()=>{for(const e of foes)if(e.type!=='boss')e.hp=0}],['chrono',()=>{invuln=Math.max(invuln,1.4)}]];
function riftPickup(){return specialPickups[Math.floor(Math.random()*specialPickups.length)][0]}
const riftEvents=[['ION SURGE',()=>{upgrades.rate=Math.min(3.2,upgrades.rate*1.18)}],['NANITE RAIN',()=>{hp=Math.min(100,hp+12)}],['SHIELD BLOOM',()=>{upgrades.shields=Math.min(3,upgrades.shields+1)}],['CREDIT STORM',()=>{metaData.credits+=8;saveMeta()}],['CLEAR SKIES',()=>{hostileBullets=[]}],['PHASE WIND',()=>{upgrades.speed=Math.min(2.2,upgrades.speed*1.12)}],['QUANTUM CACHE',()=>{gain(4)}],['DASH RECHARGE',()=>{dashCooldown=0}],['CORE SURGE',()=>{score+=wave*35}],['RIFT PURGE',()=>{for(const e of foes.filter(x=>x.type!=='boss'))e.hp=0}],['SHARD BLOOM',()=>{for(let i=0;i<5;i++)orbs.push({x:rand(35,W-35),y:rand(75,H-55),vx:0,vy:0,r:6,value:2,life:18})}],['HULL FORTRESS',()=>{upgrades.armor=Math.min(3,upgrades.armor+1)}],['DRONE SWARM',()=>{for(let i=0;i<4;i++)spawnEnemy()}],['TIME DILATION',()=>{hostileBullets.forEach(b=>{b.vx*=.55;b.vy*=.55})}],['OVERCHARGE',()=>{upgrades.damage=Math.min(3.2,upgrades.damage*1.1)}],['GOLDEN HOUR',()=>{metaData.credits+=12;saveMeta()}],['PHANTOM SHIFT',()=>{invuln=Math.max(invuln,1.1)}],['RIFT HARVEST',()=>{score+=wave*75;gain(3)}],['LAST STAND',()=>{hp=Math.min(100,hp+25);upgrades.shields=Math.min(3,upgrades.shields+1)}]];
function triggerRiftEvent(){const event=riftEvents[(wave/1|0)%riftEvents.length];event[1]();toast('RIFT EVENT · '+event[0]);updateHud()}
function spawnEnemy(){if(wave%5===0&&bossWaveSpawned!==wave){spawnBoss();return}const edge=Math.floor(Math.random()*4);let x,y;if(edge===0){x=rand(0,W);y=-30}else if(edge===1){x=W+30;y=rand(60,H)}else if(edge===2){x=rand(0,W);y=H+30}else{x=-30;y=rand(60,H)}const archetypes=['drone','stinger','brute','splitter','sniper','leechling','bomber','bulwark','phantom','hunter','swarmlet','charger','shielder'];const roll=Math.random(),type=roll<.16?'drone':roll<.29?'stinger':roll<.4?'brute':archetypes[3+Math.floor(Math.random()*10)];const scale=1+Math.min(wave*.06,1.5);const profiles={drone:{r:11,hp:1,s:rand(42,58),v:10,c:'#ff548e',value:10},stinger:{r:8,hp:1,s:rand(82,108),v:7,c:'#ffb45c',value:16},brute:{r:19,hp:Math.ceil(3*scale),s:rand(24,33),v:28,c:'#a58aff',value:30},splitter:{r:14,hp:2,s:44,v:12,c:'#ff79c6',value:22},sniper:{r:12,hp:2,s:18,v:36,c:'#ff6262',value:26},leechling:{r:13,hp:3,s:36,v:18,c:'#7dffb0',value:28},bomber:{r:16,hp:2,s:30,v:20,c:'#ffad57',value:25},bulwark:{r:22,hp:Math.ceil(5*scale),s:17,v:40,c:'#9b91ff',value:38},phantom:{r:10,hp:2,s:60,v:10,c:'#7cecff',value:32},hunter:{r:13,hp:3,s:52,v:24,c:'#ffdc72',value:34},swarmlet:{r:7,hp:1,s:76,v:5,c:'#ff8f9d',value:8},charger:{r:15,hp:3,s:25,v:22,c:'#ff884e',value:30},shielder:{r:17,hp:4,s:23,v:30,c:'#77aaff',value:36}};const data=profiles[type];const elite=wave>=4&&wave%4===0&&Math.random()<.18;const affixes=['BLINK','ARMORED','FRENZIED','VAMPIRIC','VOLATILE','HUNTER','PHASED','FORTIFIED','SIPHON','OVERCHARGED'];const affix=elite?affixes[Math.floor(Math.random()*affixes.length)]:null;const trait={BLINK:[1.35,1],ARMORED:[.8,1.8],FRENZIED:[1.55,1],VAMPIRIC:[1.12,1.2],VOLATILE:[1,1.35],HUNTER:[1.3,1.25],PHASED:[1.2,1.1],FORTIFIED:[.9,2.1],SIPHON:[1.05,1.4],OVERCHARGED:[1.45,1.45]}[affix]||[1,1];const ehp=Math.ceil(data.hp*scale*(elite?2*trait[1]:1));foes.push({x,y,...data,hp:ehp,max:ehp,type,phase:rand(0,7),elite,affix,s:data.s*trait[0],c:elite?'#ffd36a':data.c,value:Math.ceil(data.value*(elite?2:1)),abilityClock:rand(1.5,3),baseS:data.s*trait[0],shielded:type==='shielder'})}
// Tactical steering: role-based spacing, interception and flanking. Bounded by the existing foe cap.
function enemyTacticalAngle(e,baseAngle){
 let tx=Math.cos(baseAngle),ty=Math.sin(baseAngle);
 const px=player.x,py=player.y;
 if(e.type==='stinger'){
  const lead=Math.min(.32,dist(e,player)/260);
  const ix=px+(player.vx||0)*lead,iy=py+(player.vy||0)*lead;
  tx=Math.cos(baseAngle)*.58+(ix-e.x)/Math.max(1,Math.hypot(ix-e.x,iy-e.y))*.42;
  ty=Math.sin(baseAngle)*.58+(iy-e.y)/Math.max(1,Math.hypot(ix-e.x,iy-e.y))*.42;
 }else if(e.type==='hunter'){
  const d=dist(e,player),side=Math.sin(time*1.7+e.phase)>=0?1:-1;
  const tangent=Math.atan2(py-e.y,px-e.x)+side*Math.PI*.5;
  const radial=d>175?0.72:d<105?-0.72:0;
  tx=Math.cos(baseAngle)*.48+Math.cos(tangent)*.42+Math.cos(Math.atan2(py-e.y,px-e.x))*radial*.35;
  ty=Math.sin(baseAngle)*.48+Math.sin(tangent)*.42+Math.sin(Math.atan2(py-e.y,px-e.x))*radial*.35;
 }else if(e.type==='swarmlet'){
  let cx=0,cy=0,sx=0,sy=0,n=0;
  for(const ally of foes){if(ally===e||ally.type!=='swarmlet')continue;const dx=ally.x-e.x,dy=ally.y-e.y,d=Math.hypot(dx,dy);if(d<82){cx+=ally.x;cy+=ally.y;n++;if(d>0&&d<25){sx-=dx/d*(25-d);sy-=dy/d*(25-d)}}}
  if(n){const cohesion=Math.atan2(cy/n-e.y,cx/n-e.x);tx+=Math.cos(cohesion)*.22+sx*.035;ty+=Math.sin(cohesion)*.22+sy*.035}
 }else if(e.type==='brute'||e.type==='bulwark'){
  const d=dist(e,player),desired=e.type==='bulwark'?118:82;
  const radial=d>desired?1:d<desired*.72?-.8:0;
  tx=Math.cos(baseAngle)+Math.cos(baseAngle)*radial*.3;
  ty=Math.sin(baseAngle)+Math.sin(baseAngle)*radial*.3;
 }
 
 // Squad tactics pass: ten bounded behaviors, with no additional entities or per-frame allocations.
 let sepX=0,sepY=0,coX=0,coY=0,coN=0;
 for(const ally of foes){if(ally===e||ally.type==='boss'||dist(ally,e)>=112)continue;const dx=e.x-ally.x,dy=e.y-ally.y,d=Math.max(1,Math.hypot(dx,dy));if(d<38){sepX+=dx/d*(38-d);sepY+=dy/d*(38-d)}if(ally.type===e.type){coX+=ally.x;coY+=ally.y;coN++}}
 // 1) universal anti-clumping; 2) same-archetype pack cohesion.
 tx+=sepX*.018;ty+=sepY*.018;
 if(coN&&(e.type==='drone'||e.type==='swarmlet'||e.type==='stinger')){const ca=Math.atan2(coY/coN-e.y,coX/coN-e.x);tx+=Math.cos(ca)*.12;ty+=Math.sin(ca)*.12}
 const pd=Math.max(1,Math.hypot(px-e.x,py-e.y)),pa=Math.atan2(py-e.y,px-e.x);
 // 3) hunters occupy alternating flank lanes; 4) snipers preserve a firing distance.
 if(e.type==='hunter'){const side=Math.sin(e.phase*2.7)>=0?1:-1;tx+=Math.cos(pa+side*1.05)*.34;ty+=Math.sin(pa+side*1.05)*.34}
 if(e.type==='sniper'&&pd<255){tx-=Math.cos(pa)*.72;ty-=Math.sin(pa)*.72}
 // 5) bombers approach from offset angles rather than stacking on the same lane.
 if(e.type==='bomber'){const side=Math.sin(e.phase*4)>=0?1:-1;tx+=Math.cos(pa+side*.62)*.28;ty+=Math.sin(pa+side*.62)*.28}
 // 6) shielders bias toward nearby vulnerable allies; 7) leechlings keep direct pressure.
 if(e.type==='shielder'){let target=null,lowest=1;for(const ally of foes){if(ally===e||ally.type==='boss'||dist(ally,e)>=112)continue;const ratio=(ally.hp||1)/(ally.max||1);if(ratio<lowest){lowest=ratio;target=ally}}if(target){const ga=Math.atan2(target.y-e.y,target.x-e.x);tx+=Math.cos(ga)*.38;ty+=Math.sin(ga)*.38}}
 if(e.type==='leechling'){tx+=Math.cos(pa)*.2;ty+=Math.sin(pa)*.2}
 // 8) phantoms use a rotating approach; 9) chargers align with a decisive direct lane.
 if(e.type==='phantom'){const side=Math.sin(time*1.4+e.phase)>=0?1:-1;tx+=Math.cos(pa+side*.9)*.3;ty+=Math.sin(pa+side*.9)*.3}
 if(e.type==='charger'){tx+=Math.cos(pa)*.3;ty+=Math.sin(pa)*.3}
 // 10) elites press more aggressively without changing their health or damage.
 if(e.elite){tx+=Math.cos(pa)*.12;ty+=Math.sin(pa)*.12}

 return Math.atan2(ty,tx);
}
function bossPhaseUpdate(e,dt){
 const ratio=e.hp/e.max,next=ratio<=.33?3:ratio<=.66?2:1;
 if(next>e.phase){e.phase=next;e.warningClock=.82;e.warningAngle=Math.atan2(player.y-e.y,player.x-e.x);e.attackClock=Math.min(e.attackClock,.82);e.phaseFlash=.8;burst(e.x,e.y,e.c,22,150);impactRings.push({x:e.x,y:e.y,c:e.c,life:.62,max:.62,limit:Math.min(220,e.r*3.4)});toast(e.bossKind.toUpperCase()+' · PHASE '+next)}
 if(e.phaseFlash>0)e.phaseFlash=Math.max(0,e.phaseFlash-dt);
}
function bossVolley(e){
 const base=Math.atan2(player.y-e.y,player.x-e.x),phase=e.phase||1;
 const emit=(angle,speed,r,damage)=>{if(hostileBullets.length<72)hostileBullets.push({x:e.x+Math.cos(angle)*(e.r+5),y:e.y+Math.sin(angle)*(e.r+5),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,life:5,damage,c:e.c})};
 if(e.bossKind==='guardian'){
  const count=phase===1?1:phase===2?3:5,fan=phase===2?.52:phase===3?1.12:.9;
  for(let i=0;i<count;i++)emit(base+(i-(count-1)/2)*fan,phase===3?285:230,4,7);
 }else if(e.bossKind==='warden'){
  const count=phase===3?7:5,fan=phase===3?1.05:.72;
  for(let i=0;i<count;i++)emit(base+(i-(count-1)/2)*fan,phase===3?235:205,4,7);
  if(phase>=2)emit(base,285,4,8);
  if(phase===3)for(let i=0;i<2;i++)emit(base+(i?-.22:.22),250,3.5,6);
 }else if(phase===3){
  const step=e.comboStep%3;
  if(step===0){for(let i=0;i<20;i++)emit(i*Math.PI*2/20,185,5.5,9);e.nextAttackDelay=.62}
  else if(step===1){for(let i=-3;i<=3;i++)emit(base+i*.16,265,4.5,10);e.nextAttackDelay=.62}
  else{for(let i=0;i<16;i++)emit(i*Math.PI*2/16+.12,175,5,9);for(let i=-2;i<=2;i++)emit(base+i*.2,235,4.5,9);e.nextAttackDelay=1.65}
  e.comboStep=(step+1)%3;
 }else{
  const count=phase===1?10:phase===2?14:18;
  for(let i=0;i<count;i++)emit(i*Math.PI*2/count,phase===2?150:phase===3?165:140,5,phase===3?8:9);
  if(phase>=2)emit(base,245,5,10);
 }

 // Ten rotating signature patterns; only phase 2+ bosses use these on alternating volleys.
 if(phase>=2&&((e.volleyCount=(e.volleyCount||0)+1)%2===0)){
  const step=(e.patternStep||0)%10;
  if(step===0){for(let i=-1;i<=1;i++)emit(base+i*.24,275,4.2,7)}
  else if(step===1){const rot=(e.patternStep||0)*.19;for(let i=0;i<8;i++)emit(rot+i*Math.PI/4,190,4.5,7)}
  else if(step===2){for(let i=0;i<4;i++)emit(base+i*Math.PI/2,225,5,8)}
  else if(step===3){for(let i=0;i<6;i++)emit(base+(i-2.5)*.19,245,3.8,6)}
  else if(step===4){for(let i=-2;i<=2;i++)emit(base+i*.31,205,4.5,7)}
  else if(step===5){for(let i=0;i<10;i++)if(i!==2&&i!==7)emit(i*Math.PI/5,180,4.2,7)}
  else if(step===6){for(let i=-2;i<=2;i++)emit(base+Math.PI+i*.2,215,4.5,7)}
  else if(step===7){const side=(e.patternStep||0)%4<2?1:-1;for(let i=0;i<5;i++)emit(base+side*(i-2)*.22,260,4,7)}
  else if(step===8){for(let i=0;i<12;i++)emit(i*Math.PI/6+.13,165,4.8,7)}
  else{for(let side of [-1,1])for(let i=-1;i<=1;i++)emit(base+side*(Math.PI*.5+i*.16),230,4.2,7)}
  e.patternStep=(step+1)%10;
 }
 e.warningClock=0;e.warningAngle=base;
}
function bossDefeat(e){
 if(e.type!=='boss'||e.defeated)return;haptic([35,45,70]);playTone(180,.42,'triangle',.07,720);updateLifetime('bosses');missionEvent('boss');
 e.defeated=true;score+=500+wave*35;metaData.credits+=20;const bossRelics=[()=>{hp=Math.min(100,hp+20)},()=>{upgrades.shields=Math.min(3,upgrades.shields+1)},()=>{upgrades.damage=Math.min(3.2,upgrades.damage*1.12)},()=>{upgrades.rate=Math.min(3.2,upgrades.rate*1.12)},()=>{upgrades.speed=Math.min(2.2,upgrades.speed*1.1)},()=>{gain(10)},()=>{dashCooldown=0},()=>{metaData.credits+=10},()=>{upgrades.pierce=Math.min(5,upgrades.pierce+1)},()=>{upgrades.magnet=Math.min(4,upgrades.magnet*1.25)}];const relicIndex=Math.floor(Math.random()*bossRelics.length);bossRelics[relicIndex]();saveMeta();toast('BOSS RELIC '+(relicIndex+1)+'/10');burst(e.x,e.y,'#fff0a8',42,230);flash=.22;toast(e.bossKind.toUpperCase()+' DESTROYED · +20 CREDITS');
 bossCinematics.push({x:e.x,y:e.y,c:e.c,name:e.bossKind==='colossus'?'VOID COLOSSUS':e.bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN',sigil:e.sigil,life:3.1,max:3.1});
 orbs.push({x:e.x,y:e.y,vx:0,vy:0,r:11,value:Math.max(20,level*5),life:20});
}
function fire(){let target=null,md=Infinity;for(const e of foes){const d=dist(player,e);if(d<md){md=d;target=e}}if(!target)return;shotCount++;playTone(upgrades.spread>=2?310:upgrades.spread===1?360:430,.045,'square',.012,-90);const a=Math.atan2(target.y-player.y,target.x-player.x),sp=470,count=upgrades.spread>=2?5:upgrades.spread===1?3:1,fan=count===5?.52:.34,firstNewBullet=bullets.length;for(let i=0;i<count;i++){const angle=a+(i-(count-1)/2)*fan;if(bullets.length<180)bullets.push({x:player.x+Math.cos(angle)*15,y:player.y+Math.sin(angle)*15,vx:Math.cos(angle)*sp,vy:Math.sin(angle)*sp,r:4,life:1.25,pierce:upgrades.pierce,damageScale:count===1?1:.78,explosive:upgrades.explosive,evolvedNovaFan:upgrades.evolved.novaFan,ricochets:upgrades.ricochet,lastTarget:null})}if(upgrades.evolved.railstorm){for(let i=firstNewBullet;i<bullets.length;i++){bullets[i].pierce+=2;bullets[i].ricochets+=1}}if(upgrades.echo>0&&shotCount%5===0&&bullets.length<180){const angle=a;bullets.push({x:player.x+Math.cos(angle)*15,y:player.y+Math.sin(angle)*15,vx:Math.cos(angle)*sp,vy:Math.sin(angle)*sp,r:3.5,life:1.25,pierce:0,damageScale:.35+upgrades.echo*.1,explosive:0,ricochets:0,echo:true})}for(let i=0;i<2&&particles.length<220;i++)particles.push({x:player.x+Math.cos(a)*13,y:player.y+Math.sin(a)*13,vx:rand(-20,20),vy:rand(-20,20),life:.16,max:.16,r:rand(2,4),c:'#aafaff'})}
function burst(x,y,c,n=12,power=120){if(impactRings.length<18)impactRings.push({x,y,c,life:.34,max:.34,limit:Math.min(190,power*.72)});for(let i=0;i<n&&particles.length<220;i++){const a=rand(0,Math.PI*2),s=rand(power*.25,power);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(.25,.65),max:.65,r:rand(1.5,4),c})}}
function combatHitEffect(e,damage){if((e.impactCooldown||0)>0)return;e.impactCooldown=.075;const palette={drone:'#ff548e',stinger:'#ffb45c',brute:'#a58aff',splitter:'#ff79c6',sniper:'#ff6262',leechling:'#7dffb0',bomber:'#ffad57',bulwark:'#9b91ff',phantom:'#7cecff',hunter:'#ffdc72',swarmlet:'#ff8f9d',charger:'#ff884e',shielder:'#77aaff',boss:e.c||'#ff4e9b'};const color=e.guardUntil>time?'#b8c5ff':e.elite?'#ffe08a':palette[e.type]||e.c||'#62f5ff';burst(e.x+rand(-e.r*.18,e.r*.18),e.y+rand(-e.r*.18,e.r*.18),color,Math.min(7,3+Math.ceil(damage)),Math.min(82,34+damage*5))}
function combatDestroyEffect(e){const palette={drone:'#ff548e',stinger:'#ffb45c',brute:'#a58aff',splitter:'#ff79c6',sniper:'#ff6262',leechling:'#7dffb0',bomber:'#ffad57',bulwark:'#9b91ff',phantom:'#7cecff',hunter:'#ffdc72',swarmlet:'#ff8f9d',charger:'#ff884e',shielder:'#77aaff',boss:e.c||'#ff4e9b'};const color=palette[e.type]||e.c||'#62f5ff';if(e.type==='boss'){burst(e.x,e.y,'#ffffff',24,210);burst(e.x-e.r*.28,e.y+e.r*.12,color,14,145);burst(e.x+e.r*.28,e.y-e.r*.12,'#9b7bff',14,145);return}const count=e.type==='bulwark'||e.type==='brute'?20:e.type==='bomber'?18:e.type==='splitter'?16:12;burst(e.x,e.y,color,count,e.type==='bulwark'||e.type==='brute'?155:105);const shards=e.type==='bulwark'||e.type==='brute'?7: e.type==='splitter'?6:4;for(let i=0;i<shards&&particles.length<220;i++){const a=(Math.PI*2*i/shards)+rand(-.16,.16),speed=rand(85,175),size=rand(2.5,5);particles.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:rand(.28,.5),max:.5,r:size,c:color})}}
function collect(e){combatDestroyEffect(e);playTone(760,.08,'sine',.025,260);if(e.type!=='boss'){updateLifetime('kills');missionEvent('kills');if(dashCooldown>0)dashCooldown=Math.max(0,dashCooldown-.22);if(e.elite){metaData.credits+=3;saveMeta();if(e.affix==='VAMPIRIC'||e.affix==='SIPHON')hp=Math.min(100,hp+4);if(e.affix==='VOLATILE')burst(e.x,e.y,'#ffb45c',12,100);if(e.affix==='OVERCHARGED')upgrades.shields=Math.min(3,upgrades.shields+1);toast('ELITE '+(e.affix||'BOUNTY')+' · +3 CREDITS')}killStreak++;streakClock=3.5;if(killStreak%5===0){overdriveClock=2.4;toast('COMBO OVERDRIVE · FIRE RATE +18%')}if(killStreak>=10&&Math.floor(killStreak/10)>streakRewardMark){streakRewardMark=Math.floor(killStreak/10);const tier=streakRewardMark;const creditBonus=5+tier*2;metaData.credits+=creditBonus;if(tier%2===0)upgrades.shields=Math.min(3,upgrades.shields+1);if(tier%3===0)hp=Math.min(100,hp+8);saveMeta();toast('STREAK TIER '+tier+'/10 · +'+creditBonus+' CREDITS')}if(killStreak>=3){score+=Math.min(100,killStreak*2);$('streak-hud').classList.remove('hidden');$('streak-count').textContent=killStreak+'×';$('streak-label').textContent=killStreak>=10?'RIFT RAMPAGE':'KILL STREAK';if(killStreak===3||killStreak%5===0)toast(killStreak+'× KILL STREAK · BONUS')}}score+=e.value*(1+upgrades.scavenger*.1);if(upgrades.scavenger>0&&e.type!=='boss'&&Math.random()<.12*upgrades.scavenger){metaData.credits+=1;saveMeta()}if(upgrades.bounty>0&&e.elite){metaData.credits+=upgrades.bounty;saveMeta()}orbs.push({x:e.x,y:e.y,vx:rand(-25,25),vy:rand(-25,25),r:e.type==='boss'?8:5,value:e.type==='boss'?12:e.value===30?3:1,life:16});if(e.type==='boss'){orbs.push({x:e.x+18,y:e.y,vx:0,vy:0,r:9,value:0,kind:'shield',life:22});dashCooldown=0;toast('BOSS REWARD · SHIELD + DASH READY')}else if(Math.random()<Math.min(.72,.14+upgrades.fortune*.08+(upgrades.evolved.salvageSingularity?.12:0))){const kind=riftPickup();orbs.push({x:e.x,y:e.y,vx:rand(-35,35),vy:rand(-35,35),r:8,value:0,kind,life:14})}burst(e.x,e.y,e.c,8,70)}
function gain(n){xp+=n*(1+upgrades.xpBoost*.15);while(xp>=need){xp-=need;level++;need=Math.floor(need*1.32+3);mode='upgrade';showUpgrades();return}}
const upgradePool=[
 {id:'freeze',ico:'❄',name:'CRYO LANCE',desc:'Shots slow enemies for a short time',apply:()=>upgrades.freeze=Math.min(4,upgrades.freeze+1)},
 {id:'burn',ico:'♨',name:'SOLAR IGNITER',desc:'Shots ignite enemies with damage over time',apply:()=>upgrades.burn=Math.min(4,upgrades.burn+1)},
 {id:'venom',ico:'☣',name:'TOXIN PAYLOAD',desc:'Shots poison enemies over time',apply:()=>upgrades.venom=Math.min(4,upgrades.venom+1)},
 {id:'ricochet',ico:'↗',name:'BOUNCE PROTOCOL',desc:'Bullets can bounce to another target',apply:()=>upgrades.ricochet=Math.min(3,upgrades.ricochet+1)},
 {id:'leech',ico:'♥',name:'VITALITY LINK',desc:'Restore hull from a portion of damage dealt',apply:()=>upgrades.leech=Math.min(4,upgrades.leech+1)},
 {id:'pulse',ico:'◎',name:'NOVA PULSE',desc:'Emit a damaging pulse every 12 seconds',apply:()=>upgrades.pulse=Math.min(4,upgrades.pulse+1)},
 {id:'echo',ico:'≋',name:'ECHO CHAMBER',desc:'Every fifth shot repeats at reduced power',apply:()=>upgrades.echo=Math.min(4,upgrades.echo+1)},
 {id:'bounty',ico:'◆',name:'BOUNTY ARRAY',desc:'Gain more Rift Credits from elite enemies',apply:()=>upgrades.bounty=Math.min(4,upgrades.bounty+1)},
 {id:'phase',ico:'◉',name:'PHASE MATRIX',desc:'Increase collision grace after taking damage',apply:()=>upgrades.phase=Math.min(4,upgrades.phase+1)},
 {id:'armor',ico:'⬟',name:'TITANIUM WEAVE',desc:'Reduce incoming hull damage by 12% per level',apply:()=>upgrades.armor=Math.min(3,upgrades.armor+1)},
 {id:'crit',ico:'✹',name:'CRITICAL MATRIX',desc:'Gain 8% chance for double damage',apply:()=>upgrades.crit=Math.min(5,upgrades.crit+1)},
 {id:'scavenger',ico:'◇',name:'SALVAGE PROTOCOL',desc:'Earn extra score and credits from kills',apply:()=>upgrades.scavenger=Math.min(4,upgrades.scavenger+1)},
 {id:'regen',ico:'✚',name:'NANITE REPAIR',desc:'Slowly regenerate hull over time',apply:()=>upgrades.regen=Math.min(4,upgrades.regen+1)},
 {id:'xpBoost',ico:'✧',name:'QUANTUM MEMORY',desc:'Collect 15% more evolution energy',apply:()=>upgrades.xpBoost=Math.min(4,upgrades.xpBoost+1)},
 {id:'overclock',ico:'⚡',name:'REDLINE ENGINE',desc:'Increase fire rate by 10%',apply:()=>{upgrades.overclock=Math.min(4,upgrades.overclock+1);upgrades.rate=Math.min(3.2,upgrades.rate*1.1)}},
 {id:'thorns',ico:'✥',name:'REFLECTIVE PLATING',desc:'Damage enemies that collide with your ship',apply:()=>upgrades.thorns=Math.min(3,upgrades.thorns+1)},
 {id:'capacitor',ico:'ϟ',name:'DASH CAPACITOR',desc:'Reduce Dash cooldown by 0.6 seconds',apply:()=>upgrades.capacitor=Math.min(4,upgrades.capacitor+1)},
 {id:'fortune',ico:'◈',name:'LUCKY SINGULARITY',desc:'Increase special pickup drop chance',apply:()=>upgrades.fortune=Math.min(4,upgrades.fortune+1)},
 {id:'secondWind',ico:'♡',name:'SECOND WIND',desc:'Once per run, survive a fatal hit with 25% hull',apply:()=>upgrades.secondWind=1},
 {id:'damage',ico:'✦',name:'PHOTON CORE',desc:'Bullet damage +35%',apply:()=>upgrades.damage=Math.min(3.2,upgrades.damage*1.35)},
 {id:'rate',ico:'⚡',name:'OVERDRIVE',desc:'Fire rate +22%',apply:()=>upgrades.rate=Math.min(3.2,upgrades.rate*1.22)},
 {id:'speed',ico:'➤',name:'AFTERBURNER',desc:'Move speed +15%',apply:()=>upgrades.speed=Math.min(2.2,upgrades.speed*1.15)},
 {id:'magnet',ico:'◎',name:'GRAVITY WELL',desc:'Shard pull range +45%',apply:()=>upgrades.magnet=Math.min(4,upgrades.magnet*1.45)},
 {id:'health',ico:'✚',name:'REPAIR MATRIX',desc:'Restore 30% hull',apply:()=>hp=Math.min(100,hp+30)},
 {id:'pierce',ico:'⟡',name:'PHASE ROUNDS',desc:'Shots pierce +1 enemy',apply:()=>upgrades.pierce=Math.min(5,upgrades.pierce+1)},
 {id:'drones',ico:'✧',name:'ORBITAL DRONE',desc:'Add an orbiting auto-fire drone',apply:()=>upgrades.drones=Math.min(3,upgrades.drones+1)},
 {id:'shields',ico:'⬡',name:'AEGIS SHIELD',desc:'Gain one hit-absorbing shield charge',apply:()=>upgrades.shields=Math.min(3,upgrades.shields+1)},
 {id:'spread',ico:'✣',name:'FAN ARRAY',desc:'Fire 3 shots; upgrade again for 5',apply:()=>upgrades.spread=Math.min(2,upgrades.spread+1)},
 {id:'explosive',ico:'✹',name:'NOVA ROUNDS',desc:'Bullets burst and damage nearby enemies',apply:()=>upgrades.explosive=Math.min(3,upgrades.explosive+1)},
 {id:'chain',ico:'ϟ',name:'ARC CONDUCTOR',desc:'Shots chain lightning to nearby enemies',apply:()=>upgrades.chain=Math.min(3,upgrades.chain+1)}
];
const evolutionPool=[
 {id:'novaFan',ico:'✹',name:'NOVA FAN',desc:'Evolution: fan shots gain amplified explosions',eligible:()=>upgrades.spread>=2&&upgrades.explosive>=3&&!upgrades.evolved.novaFan,apply:()=>upgrades.evolved.novaFan=true},
 {id:'stormArray',ico:'ϟ',name:'STORM ARRAY',desc:'Evolution: fan shots chain farther and hit more targets',eligible:()=>upgrades.chain>=3&&upgrades.spread>=2&&!upgrades.evolved.stormArray,apply:()=>upgrades.evolved.stormArray=true},
 {id:'bombardDrones',ico:'✧',name:'BOMBARD DRONES',desc:'Evolution: orbital drones launch explosive rounds',eligible:()=>upgrades.drones>=3&&upgrades.explosive>=3&&!upgrades.evolved.bombardDrones,apply:()=>upgrades.evolved.bombardDrones=true},
 {id:'thermalReactor',ico:'♨',name:'THERMAL REACTOR',desc:'Evolution: cryo and burn effects trigger 22% bonus impact damage',eligible:()=>upgrades.freeze>=3&&upgrades.burn>=3&&!upgrades.evolved.thermalReactor,apply:()=>upgrades.evolved.thermalReactor=true},
 {id:'plagueBloom',ico:'☣',name:'PLAGUE BLOOM',desc:'Evolution: poison lasts longer and feeds more hull recovery',eligible:()=>upgrades.venom>=3&&upgrades.leech>=2&&!upgrades.evolved.plagueBloom,apply:()=>upgrades.evolved.plagueBloom=true},
 {id:'railstorm',ico:'⟡',name:'RAILSTORM',desc:'Evolution: piercing rounds gain two pierces and one extra ricochet',eligible:()=>upgrades.pierce>=3&&upgrades.ricochet>=2&&!upgrades.evolved.railstorm,apply:()=>upgrades.evolved.railstorm=true},
  {id:'tempestCore',ico:'ϟ',name:'TEMPEST CORE',desc:'Evolution: Nova Pulse reaches farther and slows everything it hits',eligible:()=>upgrades.pulse>=3&&upgrades.chain>=2&&!upgrades.evolved.tempestCore,apply:()=>upgrades.evolved.tempestCore=true},
  {id:'aegisNova',ico:'⬡',name:'AEGIS NOVA',desc:'Evolution: shield blocks unleash a damaging counter-pulse',eligible:()=>upgrades.shields>=2&&upgrades.thorns>=2&&!upgrades.evolved.aegisNova,apply:()=>upgrades.evolved.aegisNova=true},
  {id:'phantomDrive',ico:'➤',name:'PHANTOM DRIVE',desc:'Evolution: each dash leaves three damaging afterimages',eligible:()=>upgrades.capacitor>=3&&upgrades.phase>=2&&!upgrades.evolved.phantomDrive,apply:()=>upgrades.evolved.phantomDrive=true},
  {id:'salvageSingularity',ico:'◈',name:'SALVAGE SINGULARITY',desc:'Evolution: stronger shard attraction and richer special-drop odds',eligible:()=>upgrades.scavenger>=3&&upgrades.fortune>=3&&!upgrades.evolved.salvageSingularity,apply:()=>upgrades.evolved.salvageSingularity=true}
];
function upgradeAvailable(u){
 const levels={freeze:4,burn:4,venom:4,ricochet:3,leech:4,pulse:4,echo:4,bounty:4,phase:4,armor:3,crit:5,scavenger:4,regen:4,xpBoost:4,overclock:4,thorns:3,capacitor:4,fortune:4,drones:3,shields:3,spread:2,explosive:3,chain:3,pierce:5};
 if(u.id==='health')return hp<85;
 if(u.id==='secondWind')return upgrades.secondWind===0;
 if(u.id==='overclock')return upgrades.overclock<4&&upgrades.rate<3.2;
 if(u.id==='damage')return upgrades.damage<3.2;
 if(u.id==='rate')return upgrades.rate<3.2;
 if(u.id==='speed')return upgrades.speed<2.2;
 if(u.id==='magnet')return upgrades.magnet<4;
 if(Object.prototype.hasOwnProperty.call(levels,u.id))return (upgrades[u.id]||0)<levels[u.id];
 return false;
}
function showUpgrades(){
 ui.upgrade.classList.remove('hidden');
 const list=$('upgrade-list');list.innerHTML='';
 const available=[...upgradePool.filter(upgradeAvailable),...evolutionPool.filter(u=>u.eligible())];
 for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[available[i],available[j]]=[available[j],available[i]]}
 if(!available.length)available.push({id:'coreSurge',ico:'✦',name:'CORE SURGE',desc:'Emergency refit: restore 15% hull, gain one shield and 150 score',apply:()=>{hp=Math.min(100,hp+15);upgrades.shields=Math.min(3,upgrades.shields+1);score+=150}});
 const choices=available.slice(0,3);
 if(hp<40&&upgradeAvailable(upgradePool.find(u=>u.id==='health'))&&!choices.some(u=>u.id==='health'))choices[choices.length-1]=upgradePool.find(u=>u.id==='health');
 for(const u of choices){
  const b=document.createElement('button');b.type='button';b.className='upgrade';b.setAttribute('aria-label',u.name+'. '+u.desc);
  b.innerHTML='<span class="ico">'+u.ico+'</span><b>'+u.name+'</b><small>'+u.desc+'</small>';
  b.addEventListener('click',()=>{u.apply();ui.upgrade.classList.add('hidden');mode='playing';toast(u.name+' ACQUIRED');if(xp>=need){gain(0);updateHud();return}updateHud();last=performance.now();requestAnimationFrame(loop)},{once:true});
  list.appendChild(b);
 }
}
function activateDash(){if(mode!=='playing'||dashCooldown>0||!player)return;dashTrailClock=0;dashStrikeCount=0;let dx=player.vx,dy=player.vy,len=Math.hypot(dx,dy);if(len<12){dx=lastMoveX;dy=lastMoveY;len=Math.hypot(dx,dy)||1}dashVX=dx/len*760;dashVY=dy/len*760;dashTimer=.17;dashCooldown=Math.max(1.5,5-upgrades.capacitor*.6);invuln=Math.max(invuln,.28);burst(player.x,player.y,'#62f5ff',12,105);playTone(680,.11,'triangle',.035,260);haptic(12);$('dash-button').disabled=true;$('dash-cooldown').textContent='5.0s'}
function damagePlayer(amount){
 amount=Math.max(0,Number(amount)||0);if(!amount||invuln>0||mode!=='playing')return;
 killStreak=0;streakClock=0;$('streak-hud').classList.add('hidden');
 const absorbed=upgrades.shields>0;let savedBySecondWind=false;
 if(absorbed){upgrades.shields--;if(upgrades.evolved.aegisNova){let hits=0;for(const e of foes){if(e.hp>0&&dist(e,player)<135){e.hp-=Math.max(4,upgrades.thorns*4);hits++}}burst(player.x,player.y,'#62f5ff',18,155);toast('AEGIS NOVA · '+hits+' COUNTER HITS')}}
 else{hp-=amount*(1-upgrades.armor*.12);if(upgrades.secondWind&&hp<=0){upgrades.secondWind=0;hp=25;savedBySecondWind=true;toast('SECOND WIND · 25% HULL')}}
 if(upgrades.thorns>0){for(const e of foes){if(e.hp>0&&dist(e,player)<e.r+player.r+12)e.hp-=upgrades.thorns*3}}
 invuln=Math.max(invuln,savedBySecondWind?2:.7+upgrades.phase*.18);
 shake=metaData.settings.reducedShake?(absorbed?1.5:3):(absorbed?4:9);
 haptic(absorbed?12:[25,35,25]);playTone(absorbed?520:145,.16,'sawtooth',.055,absorbed?240:-70);
 flash=absorbed?.08:.25;burst(player.x,player.y,absorbed?'#62f5ff':'#ff477d',absorbed?10:15,absorbed?85:130);
 if(hp<=0){hp=0;updateHud();end()}else updateHud()
}
const hazardTypes=[{name:'ION FIELD',color:'#66eaff',effect:'slow'},{name:'EMBER ZONE',color:'#ff875c',effect:'burn'},{name:'GRAVITY WELL',color:'#a78bfa',effect:'pull'},{name:'REPAIR CLOUD',color:'#76ffad',effect:'heal'},{name:'STATIC MINE',color:'#ffe16a',effect:'shock'},{name:'VOID RIFT',color:'#d58cff',effect:'damage'},{name:'FROST PATCH',color:'#8bdcff',effect:'freeze'},{name:'NOVA BEACON',color:'#ff7bc4',effect:'pulse'},{name:'SAFE ZONE',color:'#8bffda',effect:'shield'},{name:'CHAOS NODE',color:'#ffb1e1',effect:'random'}];
function safeHazardPosition(){let point={x:rand(65,W-65),y:rand(110,H-75)};if(!player)return point;let score=dist(point,player);for(let i=0;i<8&&score<155;i++){const a=i*Math.PI/4,candidate={x:clamp(player.x+Math.cos(a)*175,65,W-65),y:clamp(player.y+Math.sin(a)*175,110,H-75)},d=dist(candidate,player);if(d>score){point=candidate;score=d}}return point}
function spawnHazard(){const h=hazardTypes[hazardIndex++%hazardTypes.length],warning=hazardWarning,point=warning||safeHazardPosition();hazards.push({x:point.x,y:point.y,r:warning?.r??rand(42,66),life:7,max:7,...h});if(hazards.length>3)hazards.shift();hazardWarning=null;burst(hazards[hazards.length-1].x,hazards[hazards.length-1].y,h.color,18,85);toast('ARENA HAZARD · '+h.name)}
function update(dt){time+=dt;overdriveClock=Math.max(0,overdriveClock-dt);if(waveAlert){waveAlert.life-=dt;if(waveAlert.life<=0)waveAlert=null}if(hazardWarning)hazardWarning.life-=dt;for(const mote of ambientDust){mote.y-=mote.v*dt;mote.x+=Math.sin(time*.7+mote.p)*dt*5;if(mote.y<-4){mote.y=H+4;mote.x=Math.random()*W}}hazardClock-=dt;if(hazardClock<=1.15&&!hazardWarning){const next=hazardTypes[hazardIndex%hazardTypes.length];const point=safeHazardPosition();hazardWarning={x:point.x,y:point.y,r:rand(42,66),name:next.name,color:next.color,life:1.15,max:1.15}}if(hazardClock<=0){spawnHazard();hazardClock=9}for(const h of hazards){h.life-=dt;const d=dist(h,player);if(d<h.r+player.r){if(h.effect==='heal')hp=Math.min(100,hp+dt*2);else if(h.effect==='shield'&&Math.random()<dt*.22)upgrades.shields=Math.min(3,upgrades.shields+1);else if(h.effect==='damage'||h.effect==='burn'||h.effect==='shock')damagePlayer(dt*(h.effect==='damage'?5:3));else if(h.effect==='slow'){const slow=Math.pow(.25,dt);player.vx*=slow;player.vy*=slow}else if(h.effect==='pull'){const a=Math.atan2(h.y-player.y,h.x-player.x);player.vx+=Math.cos(a)*25*dt;player.vy+=Math.sin(a)*25*dt}else if(h.effect==='freeze')playerSlow=Math.max(playerSlow,.8);else if(h.effect==='pulse'&&Math.random()<dt*.3)burst(h.x,h.y,h.color,4,35);else if(h.effect==='random'&&Math.random()<dt*.15)hp=Math.min(100,hp+3)}}hazards=hazards.filter(h=>h.life>0);if(upgrades.pulse>0&&mode==='playing'){pulseClock-=dt;if(pulseClock<=0){pulseClock=12;const radius=(125+upgrades.pulse*28)*(upgrades.evolved.tempestCore?1.25:1);burst(player.x,player.y,'#9b7bff',28,radius*1.35);for(let i=foes.length-1;i>=0;i--){const e=foes[i];if(dist(e,player)<radius){e.hp-=upgrades.pulse*(upgrades.evolved.tempestCore?4:3);if(upgrades.evolved.tempestCore)e.slowTimer=Math.max(e.slowTimer||0,1.15);if(e.hp<=0){bossDefeat(e);collect(e);foes.splice(i,1)}}}toast('NOVA PULSE · '+radius+'M')}}if(upgrades.regen>0&&hp>0)hp=Math.min(100,hp+Math.min(1.2,upgrades.regen*.12)*dt);if(streakClock>0){streakClock-=dt;if(streakClock<=0){killStreak=0;$('streak-hud').classList.add('hidden')}}if(bossIntro){bossIntro.life-=dt;if(bossIntro.life<=0)bossIntro=null}for(let i=bossCinematics.length-1;i>=0;i--){bossCinematics[i].life-=dt;if(bossCinematics[i].life<=0)bossCinematics.splice(i,1)}if(toastClock>0){toastClock-=dt;if(toastClock<=0)ui.toast.classList.remove('show')}if(shake>0)shake=Math.max(0,shake-dt*28);if(flash>0)flash-=dt;if(invuln>0)invuln-=dt;if(dashCooldown>0)dashCooldown=Math.max(0,dashCooldown-dt);if(dashTimer>0)dashTimer=Math.max(0,dashTimer-dt);if(waveGrace>0)waveGrace=Math.max(0,waveGrace-dt);
 const waveNow=1+Math.floor(time/24);if(waveNow>wave){wave=waveNow;waveAlert={number:wave,life:2.15,max:2.15};missionEvent('wave');waveGrace=.7;invuln=Math.max(invuln,.7);if(wave>1&&wave%3===0)triggerRiftEvent();if(wave>1&&wave%5===0){const bonus=wave*100;score+=bonus;hp=Math.min(100,hp+8);toast('RIFT MILESTONE · +'+bonus+' SCORE · +8% HULL')}else toast('WAVE '+String(wave).padStart(2,'0')+' INCOMING');}if(Math.floor(time)>missionTick){missionTick=Math.floor(time);missionEvent('survive',1);}
 playerSlow=Math.max(0,playerSlow-dt);let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(pointer.active){const tx=pointer.x-player.x,ty=pointer.y-player.y,l=Math.hypot(tx,ty);if(l>9){dx=tx/l;dy=ty/l}else{dx=0;dy=0}}
 if(dx||dy){const inputLen=Math.hypot(dx,dy);lastMoveX=dx/inputLen;lastMoveY=dy/inputLen}const l=Math.hypot(dx,dy)||1,sp=245*upgrades.speed*(playerSlow>0?.48:1);if(dashTimer>0){player.vx=dashVX;player.vy=dashVY}else{player.vx+=(dx/l*sp-player.vx)*Math.min(1,dt*12);player.vy+=(dy/l*sp-player.vy)*Math.min(1,dt*12);if(!dx&&!dy){player.vx*=Math.pow(.04,dt);player.vy*=Math.pow(.04,dt)}}
 player.x=clamp(player.x+player.vx*dt,18,W-18);player.y=clamp(player.y+player.vy*dt,58,H-28);if(dashTimer>0){for(const e of foes){if(e.hp>0&&(e.dashHitLock||0)<=0&&dist(e,player)<e.r+player.r+18){const strike=Math.max(2,upgrades.damage*.72);e.hp-=strike;e.slowTimer=Math.max(e.slowTimer||0,.38);e.dashHitLock=.65;e.hitFlash=.11;combatHitEffect(e,strike);if(dashStrikeCount===0)toast('PHASE STRIKE · DIRECT HIT');dashStrikeCount++}}}if(upgrades.evolved.phantomDrive&&dashTimer>0){dashTrailClock-=dt;if(dashTrailClock<=0){dashTrailClock=.055;const speed=Math.hypot(dashVX,dashVY)||1,tx=player.x-dashVX/speed*30,ty=player.y-dashVY/speed*30;let hits=0;for(const e of foes){if(e.hp>0&&Math.hypot(e.x-tx,e.y-ty)<e.r+43){e.hp-=Math.max(2,upgrades.damage*.9);hits++}}burst(tx,ty,'#b28aff',5,55);if(hits)toast('PHANTOM DRIVE · '+hits+' HIT'+(hits===1?'':'S'))}}
 player.trail.push({x:player.x,y:player.y});if(player.trail.length>8)player.trail.shift();
 spawnClock-=dt;if(spawnClock<=0){if(foes.length<Math.min(34,18+Math.floor(wave*1.2)))spawnEnemy();const pressure=hp>75&&killStreak>=10?.9:hp<35?1.18:hp<55?1.08:1;spawnClock=Math.max(.38,1.12-wave*.026)*pressure*rand(.8,1.12)}
 fireClock-=dt;if(fireClock<=0){fire();fireClock=.36/(upgrades.rate*(overdriveClock>0?1.18:1))}
 if(upgrades.drones>0){droneClock-=dt;if(droneClock<=0){for(let d=0;d<upgrades.drones;d++){const angle=time*2.4+d*Math.PI*2/upgrades.drones,dx=Math.cos(angle)*34,dy=Math.sin(angle)*34,origin={x:player.x+dx,y:player.y+dy};let target=null,md=Infinity;for(const e of foes){const q=Math.hypot(e.x-origin.x,e.y-origin.y);if(q<md){md=q;target=e}}if(target){const a=Math.atan2(target.y-origin.y,target.x-origin.x);if(bullets.length<180)bullets.push({x:origin.x,y:origin.y,vx:Math.cos(a)*420,vy:Math.sin(a)*420,r:3.2,life:1.2,pierce:0,damageScale:.7,explosive:upgrades.evolved.bombardDrones?Math.max(1,upgrades.explosive):0})}}droneClock=.72}}
 for(let i=foes.length-1;i>=0;i--){const e=foes[i];e.impactCooldown=Math.max(0,(e.impactCooldown||0)-dt);const a=Math.atan2(player.y-e.y,player.x-e.x),wiggle=e.type==='stinger'?Math.sin(time*5+e.phase)*.55:e.type==='hunter'?Math.sin(time*3.6+e.phase)*.72:e.type==='swarmlet'?Math.sin(time*6+e.phase)*.38:e.type==='boss'&&e.bossKind==='warden'?Math.sin(time*2.8+e.phase)*.85:0;const slowFactor=e.slowTimer>0?.48:1;e.slowTimer=Math.max(0,(e.slowTimer||0)-dt);e.contactLock=Math.max(0,(e.contactLock||0)-dt);e.warningClock=Math.max(0,(e.warningClock||0)-dt);if(e.burnTimer>0){e.burnTimer-=dt;e.hp-=dt*Math.min(3.2,.8+upgrades.burn*.45)}if(e.venomTimer>0){e.venomTimer-=dt;e.hp-=dt*Math.min(2.6,.55+upgrades.venom*.4)}const moveDir=e.type==='sniper'&&dist(e,player)<205?-1:1;let moveAngle=enemyTacticalAngle(e,a+wiggle);if(e.type==='boss'&&e.bossKind==='colossus')moveAngle+=Math.PI*.5*Math.sin(time*1.35+e.phase);if(e.type==='hunter')moveAngle+=Math.sin(time*3+e.phase)*.42;if(e.type==='swarmlet'){let sx=0,sy=0,n=0;for(const ally of foes){if(ally!==e&&ally.type==='swarmlet'&&dist(e,ally)<54){sx+=ally.x-e.x;sy+=ally.y-e.y;n++}}if(n)moveAngle+=Math.atan2(sy/n,sx/n)*.18}e.x+=(Math.cos(moveAngle)*e.s*slowFactor)*dt*moveDir;e.y+=(Math.sin(moveAngle)*e.s*slowFactor)*dt*moveDir;if(e.type==='boss'){
  bossPhaseUpdate(e,dt);e.attackClock-=dt;
  if(e.attackClock<=.82&&e.warningClock<=0){e.warningClock=.82;e.warningAngle=Math.atan2(player.y-e.y,player.x-e.x)}
  if(e.warningClock>0)e.warningClock=Math.max(0,e.warningClock-dt);
  if(e.attackClock<=0){bossVolley(e);if(e.sigil==='TEMPEST'||e.sigil==='OVERLORD'){const a=Math.random()*Math.PI*2;for(let q=0;q<4;q++)if(hostileBullets.length<72)hostileBullets.push({x:e.x,y:e.y,vx:Math.cos(a+q*Math.PI/2)*210,vy:Math.sin(a+q*Math.PI/2)*210,r:4,life:4,damage:7,c:e.c})}if(e.sigil==='LEECH')e.hp=Math.min(e.max,e.hp+2);if(e.sigil==='SWARM'&&foes.length<26){spawnEnemy();if(e.phase>=2&&foes.length<26)spawnEnemy()}if(e.sigil==='INFERNO'&&dist(e,player)<230)damagePlayer(e.phase===3?2.5:2);e.attackClock=e.nextAttackDelay|| (e.bossKind==='colossus'?(e.phase===3?1.45:e.phase===2?1.8:2.15):e.bossKind==='warden'?(e.phase===3?1.05:1.45):e.phase===3?.82:e.phase===2?1.05:1.25);e.nextAttackDelay=0}
 }
 if(e.type==='bomber'&&e.hp>0&&dist(e,player)<125){e.abilityClock-=dt;if(e.abilityClock<=0&&!e.detonating){e.detonating=true;e.warningClock=.48}if(e.detonating&&e.warningClock<=0){burst(e.x,e.y,'#ff9b55',14,90);if(dist(e,player)<90)damagePlayer(10);e.hp=0}}if(e.type==='sniper'&&e.hp>0){e.abilityClock-=dt;if(e.abilityClock<=0&&!e.shotPending){e.shotPending=true;e.warningClock=.55;e.warningAngle=Math.atan2(player.y-e.y,player.x-e.x)}if(e.shotPending&&e.warningClock<=0){if(hostileBullets.length<72){const aim=e.warningAngle;hostileBullets.push({x:e.x,y:e.y,vx:Math.cos(aim)*220,vy:Math.sin(aim)*220,r:4,life:3,damage:6,c:e.c})}e.shotPending=false;e.abilityClock=3.1}}if(e.type==='leechling'&&e.hp>0&&dist(e,player)<180)e.hp=Math.min(e.max,e.hp+dt*.3);if(e.type==='phantom')e.phaseAlpha=.78+.18*Math.sin(time*5);if(e.type==='charger'){e.abilityClock-=dt;if(e.abilityClock<=.55&&e.warningClock<=0){e.warningClock=.55;e.warningAngle=Math.atan2(player.y-e.y,player.x-e.x)}e.s=e.abilityClock<=.55?82:e.baseS;if(e.abilityClock<=0)e.abilityClock=3}if(e.type==='shielder'){let guardTarget=null,guardDist=Infinity;for(const ally of foes){if(ally!==e&&ally.type!=='boss'){const d=dist(e,ally);if(d<guardDist){guardDist=d;guardTarget=ally}if(d<105)ally.guardUntil=time+.15}}if(guardTarget&&guardDist>72){const ga=Math.atan2(guardTarget.y-e.y,guardTarget.x-e.x);e.x+=(Math.cos(ga)*e.s*.7)*dt;e.y+=(Math.sin(ga)*e.s*.7)*dt}}if(e.hp>0&&e.contactLock<=0&&dist(e,player)<e.r+player.r){damagePlayer(e.type==='boss'?20:e.type==='brute'||e.type==='bulwark'?14:e.type==='stinger'?10:7);const pushAngle=Math.atan2(e.y-player.y,e.x-player.x),pushDistance=e.r+player.r+10;e.x=clamp(player.x+Math.cos(pushAngle)*pushDistance, e.r, W-e.r);e.y=clamp(player.y+Math.sin(pushAngle)*pushDistance, e.r+48, H-e.r);e.contactLock=.85}
 if(e.hp<=0){e.hp=0;bossDefeat(e);collect(e);foes.splice(i,1)}}
 for(let i=hostileBullets.length-1;i>=0;i--){const b=hostileBullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(Math.hypot(b.x-player.x,b.y-player.y)<b.r+player.r){damagePlayer(b.damage);hostileBullets.splice(i,1)}else if(b.life<=0||b.x<-40||b.x>W+40||b.y<-40||b.y>H+40)hostileBullets.splice(i,1)}
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;let remove=b.life<=0||b.x<-30||b.x>W+30||b.y<-30||b.y>H+30;for(let j=foes.length-1;j>=0&&!remove;j--){const e=foes[j];if(e===b.lastTarget)continue;if(Math.hypot(b.x-e.x,b.y-e.y)<b.r+e.r){b.lastTarget=e;let directDamage=upgrades.damage*(b.damageScale||1)*(Math.random()<upgrades.crit*.08?2:1)*(e.guardUntil>time?.62:1);if(upgrades.evolved.thermalReactor&&upgrades.freeze>0&&upgrades.burn>0)directDamage*=1.22;e.hp-=directDamage;e.hitFlash=.11;combatHitEffect(e,directDamage);if(upgrades.freeze>0)e.slowTimer=Math.max(e.slowTimer||0,.45+upgrades.freeze*.18);if(upgrades.burn>0)e.burnTimer=Math.max(e.burnTimer||0,1.2+upgrades.burn*.35);if(upgrades.venom>0)e.venomTimer=Math.max(e.venomTimer||0,1.8+upgrades.venom*.4+(upgrades.evolved.plagueBloom?.65:0));if(upgrades.leech>0){hp=Math.min(100,hp+directDamage*(upgrades.evolved.plagueBloom?.02:.012)*upgrades.leech);if(particles.length<216){const dx=player.x-e.x,dy=player.y-e.y,len=Math.hypot(dx,dy)||1;particles.push({x:e.x,y:e.y,vx:dx/len*210,vy:dy/len*210,life:.22,max:.22,r:3,c:'#7dffb0'})}}if(upgrades.chain>0&&!b.chained){let from=e;const hit=new Set([e]);const chainHops=upgrades.chain+(upgrades.evolved.stormArray?2:0);for(let hop=0;hop<chainHops;hop++){let next=null,bestD=Infinity;for(const candidate of foes){if(hit.has(candidate))continue;const reach=125+upgrades.chain*35+(upgrades.evolved.stormArray?45:0);const d=dist(from,candidate);if(d<bestD&&d<reach){bestD=d;next=candidate}}if(!next)break;hit.add(next);next.hp-=directDamage*(upgrades.evolved.stormArray?.86:.72-hop*.12);burst(next.x,next.y,'#78f7ff',9,78);for(let z=0;z<3&&particles.length<218;z++){const t=(z+1)/4;particles.push({x:from.x+(next.x-from.x)*t+rand(-5,5),y:from.y+(next.y-from.y)*t+rand(-5,5),vx:rand(-20,20),vy:rand(-20,20),life:.16,max:.16,r:rand(2,3.5),c:'#d9ffff'})}from=next}for(let k=foes.length-1;k>=0;k--){if(hit.has(foes[k])&&foes[k].hp<=0){bossDefeat(foes[k]);collect(foes[k]);foes.splice(k,1)}}b.chained=true}if(e.hp<=0&&foes.includes(e)){bossDefeat(e);collect(e);foes.splice(foes.indexOf(e),1)}if(b.explosive>0){const radius=(34+b.explosive*13)*(b.evolvedNovaFan?1.45:1);burst(e.x,e.y,b.evolvedNovaFan?'#ff6bd6':'#ffb45c',b.evolvedNovaFan?16:10,b.evolvedNovaFan?125:95);if(impactRings.length<18)impactRings.push({x:e.x,y:e.y,c:b.evolvedNovaFan?'#ff8de0':'#ffd08a',life:.52,max:.52,limit:radius*1.25});for(let k=foes.length-1;k>=0;k--){const other=foes[k];if(other!==e&&Math.hypot(other.x-e.x,other.y-e.y)<radius){other.hp-=upgrades.damage*(.42+b.explosive*.12)*(b.evolvedNovaFan?1.3:1);if(other.hp<=0){bossDefeat(other);collect(other);foes.splice(k,1)}}}}if(b.pierce>0)b.pierce--;else if(b.ricochets>0){let next=null,best=Infinity;for(const candidate of foes){if(candidate===e)continue;const d=dist(e,candidate);if(d<best&&d<190){best=d;next=candidate}}if(next){const angle=Math.atan2(next.y-b.y,next.x-b.x);b.vx=Math.cos(angle)*470;b.vy=Math.sin(angle)*470;b.ricochets--;b.lastTarget=e;b.damageScale=(b.damageScale||1)*.72;remove=false}else remove=true}else remove=true}}if(remove)bullets.splice(i,1)}
 for(let i=orbs.length-1;i>=0;i--){const o=orbs[i],d=dist(o,player),range=100*upgrades.magnet*(upgrades.evolved.salvageSingularity?1.35:1);if(d<range){const a=Math.atan2(player.y-o.y,player.x-o.x),pull=160+Math.max(0,range-d)*3;o.vx+=Math.cos(a)*pull*dt;o.vy+=Math.sin(a)*pull*dt}o.x+=o.vx*dt;o.y+=o.vy*dt;o.vx*=Math.pow(.15,dt);o.vy*=Math.pow(.15,dt);o.life-=dt;if(d<player.r+o.r+5){const pickupFx=o.kind==='repair'?'#76ffad':o.kind==='shield'?'#62f5ff':'#c6a5ff';burst(o.x,o.y,pickupFx,10,78);if(o.kind==='repair'){const before=hp;hp=Math.min(100,hp+18);toast('REPAIR CELL · +'+Math.ceil(hp-before)+'% HULL')}else if(o.kind==='shield'){upgrades.shields=Math.min(3,upgrades.shields+1);toast('AEGIS CELL · +1 SHIELD')}else{const pickup=specialPickups.find(p=>p[0]===o.kind);if(pickup){pickup[1]();toast(o.kind.toUpperCase()+' ACQUIRED')}else{gain(o.value*(upgrades.evolved.salvageSingularity?1.35:1));updateLifetime('shards');missionEvent('shards')}}orbs.splice(i,1);updateHud()}else if(o.life<=0)orbs.splice(i,1)}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.3,dt);p.vy*=Math.pow(.3,dt);p.life-=dt;if(p.life<=0)particles.splice(i,1)}for(let i=impactRings.length-1;i>=0;i--){impactRings[i].life-=dt;if(impactRings[i].life<=0)impactRings.splice(i,1)}for(const e of foes){e.hitFlash=Math.max(0,(e.hitFlash||0)-dt);e.statusFxClock=(e.statusFxClock||0)-dt;if(e.statusFxClock<=0&&(e.slowTimer>0||e.burnTimer>0||e.venomTimer>0)&&particles.length<210){e.statusFxClock=.24;const color=e.burnTimer>0?'#ff925c':e.venomTimer>0?'#7dff9c':'#8bdcff';particles.push({x:e.x+rand(-e.r*.5,e.r*.5),y:e.y+rand(-e.r*.5,e.r*.5),vx:rand(-18,18),vy:rand(-34,-8),life:.28,max:.28,r:rand(1.5,2.8),c:color})}}
 score+=dt*wave*.65;updateHud();
}
const draw=createRenderer({ctx,rand,clamp,getState:()=>({shake,W,H,time,ambientDust,stars,hazardWarning,hazards,waveAlert,wave,bossCinematics,bossIntro,orbs,hostileBullets,bullets,player,upgrades,foes,impactRings,particles,cosmeticCatalog,metaData,dashTimer,invuln,flash})});
function loop(now){if(mode!=='playing')return;const dt=Math.min((now-last)/1000,.033);last=now;update(dt);draw();if(mode==='playing')requestAnimationFrame(loop)}
bindInput({
  canvas,
  getMode:()=>mode,
  setMode:value=>{mode=value},
  getPointer:()=>pointer,
  setPointer:value=>{pointer=value},
  setKey:(key,value)=>{keys[key]=value},
  clearKeys:()=>{keys={}},
  activateDash,pause,resume,renderShop,$,toggleSetting,renderSettings,
  openProgress,renderDaily,claimDaily,launchAfterTutorial,start,ui,fmt,best,draw
});
})();
