export function createBossSystem(s) {
function bossPhaseUpdate(e,dt){
 const ratio=e.hp/e.max,next=ratio<=.33?3:ratio<=.66?2:1;
 if(next>e.phase){e.phase=next;e.warningClock=.82;e.warningAngle=Math.atan2(s.player.y-e.y,s.player.x-e.x);e.attackClock=Math.min(e.attackClock,.82);e.phaseFlash=.8;s.burst(e.x,e.y,e.c,22,150);s.impactRings.push({x:e.x,y:e.y,c:e.c,life:.62,max:.62,limit:Math.min(220,e.r*3.4)});s.toast(e.bossKind.toUpperCase()+' · PHASE '+next)}
 if(e.phaseFlash>0)e.phaseFlash=Math.max(0,e.phaseFlash-dt);
}
function bossVolley(e){
 const base=Math.atan2(s.player.y-e.y,s.player.x-e.x),phase=e.phase||1;
 const emit=(angle,speed,r,damage)=>{if(s.hostileBullets.length<72)s.hostileBullets.push({x:e.x+Math.cos(angle)*(e.r+5),y:e.y+Math.sin(angle)*(e.r+5),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,life:5,damage,c:e.c})};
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
 if(e.type!=='boss'||e.defeated)return;s.haptic([35,45,70]);s.playTone(180,.42,'triangle',.07,720);s.updateLifetime('bosses');s.missionEvent('boss');
 e.defeated=true;s.score+=500+s.wave*35;s.metaData.credits+=20;const bossRelics=[()=>{s.hp=Math.min(100,s.hp+20)},()=>{s.upgrades.shields=Math.min(3,s.upgrades.shields+1)},()=>{s.upgrades.damage=Math.min(3.2,s.upgrades.damage*1.12)},()=>{s.upgrades.rate=Math.min(3.2,s.upgrades.rate*1.12)},()=>{s.upgrades.speed=Math.min(2.2,s.upgrades.speed*1.1)},()=>{s.gain(10)},()=>{s.dashCooldown=0},()=>{s.metaData.credits+=10},()=>{s.upgrades.pierce=Math.min(5,s.upgrades.pierce+1)},()=>{s.upgrades.magnet=Math.min(4,s.upgrades.magnet*1.25)}];const relicIndex=Math.floor(Math.random()*bossRelics.length);bossRelics[relicIndex]();s.saveMeta();s.toast('BOSS RELIC '+(relicIndex+1)+'/10');s.burst(e.x,e.y,'#fff0a8',42,230);s.flash=.22;s.toast(e.bossKind.toUpperCase()+' DESTROYED · +20 CREDITS');
 s.bossCinematics.push({x:e.x,y:e.y,c:e.c,name:e.bossKind==='colossus'?'VOID COLOSSUS':e.bossKind==='warden'?'PRISM WARDEN':'RIFT GUARDIAN',sigil:e.sigil,life:3.1,max:3.1});
 s.orbs.push({x:e.x,y:e.y,vx:0,vy:0,r:11,value:Math.max(20,s.level*5),life:20});
}
 return { bossPhaseUpdate, bossVolley, bossDefeat };
}
