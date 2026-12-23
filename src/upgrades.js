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