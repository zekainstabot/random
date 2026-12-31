({upgradePool,evolutionPool}=createUpgradeCatalog({getUpgrades:()=>upgrades,getHp:()=>hp,setHp:v=>hp=v}));
({upgradeAvailable,showUpgrades}=createUpgradeSystem({get hp(){return hp},set hp(v){hp=v},get upgrades(){return upgrades},get upgradePool(){return upgradePool},get evolutionPool(){return evolutionPool},get ui(){return ui},$: $,get mode(){return mode},set mode(v){mode=v},toast,get xp(){return xp},get need(){return need},gain:(...args)=>gain(...args),updateHud,get score(){return score},set score(v){score=v},get last(){return last},set last(v){last=v},performanceNow:()=>performance.now(),requestFrame:fn=>requestAnimationFrame(fn),loop}));
const progressionSystem=createProgressionSystem({get time(){return time},get wave(){return wave},get metaData(){return metaData},get missionPool(){return missionPool},get cosmeticCatalog(){return cosmeticCatalog},createAchievementCatalog,get score(){return score},set score(v){score=v},fmt,saveMeta,toast,$});
({missionEvent,updateLifetime,selectMissions,renderMissions,renderAchievements,completedCount:completedMissionCount,openProgress,renderDaily,claimDaily,recordRun,renderShop}=progressionSystem);
const combatState={
 get player(){return player},get foes(){return foes},get shotCount(){return shotCount},set shotCount(v){shotCount=v},
 get upgrades(){return upgrades},get bullets(){return bullets},get particles(){return particles},get impactRings(){return impactRings},
 get time(){return time},get metaData(){return metaData},get dashCooldown(){return dashCooldown},set dashCooldown(v){dashCooldown=v},
 get hp(){return hp},set hp(v){hp=v},get score(){return score},set score(v){score=v},
 get killStreak(){return killStreak},set killStreak(v){killStreak=v},get streakClock(){return streakClock},set streakClock(v){streakClock=v},
 get overdriveClock(){return overdriveClock},set overdriveClock(v){overdriveClock=v},get streakRewardMark(){return streakRewardMark},set streakRewardMark(v){streakRewardMark=v},
 get orbs(){return orbs},get xp(){return xp},set xp(v){xp=v},get need(){return need},set need(v){need=v},
 get level(){return level},set level(v){level=v},get mode(){return mode},set mode(v){mode=v},
 dist,playTone,rand,updateLifetime,missionEvent,saveMeta,toast,$,riftPickup,showUpgrades:(...args)=>showUpgrades(...args)
};
({fire,burst,combatHitEffect,combatDestroyEffect,collect,gain}=createCombatSystem(combatState));
const playerActions=createPlayerActions({
 get mode(){return mode},set mode(v){mode=v},get dashCooldown(){return dashCooldown},set dashCooldown(v){dashCooldown=v},get player(){return player},
 set dashTrailClock(v){dashTrailClock=v},set dashStrikeCount(v){dashStrikeCount=v},get lastMoveX(){return lastMoveX},get lastMoveY(){return lastMoveY},
 set dashVX(v){dashVX=v},set dashVY(v){dashVY=v},set dashTimer(v){dashTimer=v},get upgrades(){return upgrades},
 get invuln(){return invuln},set invuln(v){invuln=v},burst:(...a)=>burst(...a),playTone,haptic,toast,$,
 get killStreak(){return killStreak},set killStreak(v){killStreak=v},get streakClock(){return streakClock},set streakClock(v){streakClock=v},
 get foes(){return foes},dist,get hp(){return hp},set hp(v){hp=v},get metaData(){return metaData},
 set flash(v){flash=v},set shake(v){shake=v},updateHud,end
});
({activateDash,damagePlayer}=playerActions);
const bossState={
 get player(){return player},get hostileBullets(){return hostileBullets},get impactRings(){return impactRings},
 get score(){return score},set score(v){score=v},get wave(){return wave},get metaData(){return metaData},
 get hp(){return hp},set hp(v){hp=v},get upgrades(){return upgrades},
 get dashCooldown(){return dashCooldown},set dashCooldown(v){dashCooldown=v},
 get bossCinematics(){return bossCinematics},get orbs(){return orbs},get level(){return level},
 get flash(){return flash},set flash(v){flash=v},
 haptic,playTone,updateLifetime,missionEvent,burst,toast,gain,saveMeta
};
({bossPhaseUpdate,bossVolley,bossDefeat}=createBossSystem(bossState));
const draw=createRenderer({ctx,rand,clamp,getState:()=>({shake,W,H,time,ambientDust,stars,hazardWarning,hazards,waveAlert,wave,bossCinematics,bossIntro,orbs,hostileBullets,bullets,player,upgrades,foes,impactRings,particles,cosmeticCatalog,metaData,dashTimer,invuln,flash})});
const runtimeDebug=new URLSearchParams(location.search).has('debug');
let debugPanel=null,debugFrames=0,debugLastPaint=0,debugStage='idle';
function ensureRuntimePanel(){
 if(!runtimeDebug||debugPanel)return;
 debugPanel=document.getElementById('runtime-diagnostic')||document.createElement('pre');debugPanel.id='runtime-diagnostic';
 debugPanel.style.cssText='position:fixed;z-index:2147483647;left:6px;right:6px;bottom:6px;max-height:38vh;overflow:auto;margin:0;padding:10px;background:#07111fee;color:#8df7ff;border:1px solid #35d9ff;border-radius:8px;font:12px/1.4 monospace;white-space:pre-wrap;pointer-events:none';
 debugPanel.textContent='NEON RIFT DEBUG · INITIALIZING\\nThe diagnostic panel is active. Start a run to capture enemy/combat state.';
 if(!debugPanel.isConnected)document.body.appendChild(debugPanel);
}
function runtimeDiagnostic(error,stage){
 if(!runtimeDebug)return;
 ensureRuntimePanel();
 debugPanel.style.background='#180b12ed';debugPanel.style.color='#ffb8c7';debugPanel.style.borderColor='#ff547e';
 debugPanel.textContent='NEON RIFT DEBUG · ERROR\\nSTAGE: '+stage+'\\nWAVE: '+wave+'  ENEMIES: '+foes.length+'\\nTIME: '+time.toFixed(2)+'s\\nERROR: '+String(error&&error.stack||error);
}
if(runtimeDebug){
 ensureRuntimePanel();
 window.addEventListener('error',event=>runtimeDiagnostic(event.error||event.message,'window.error'));
 window.addEventListener('unhandledrejection',event=>runtimeDiagnostic(event.reason,'unhandledrejection'));
}
function loop(now){
 if(mode!=='playing')return;
 const mobile=innerWidth<600,frameBudget=mobile?1000/30:1000/60;
 if(now-last<frameBudget-1){requestAnimationFrame(loop);return}
 const dt=Math.min((now-last)/1000,mobile?.05:.033);last=now;
 try{
  debugStage='update';update(dt);
  debugStage='draw';draw();
  debugFrames++;
  if(runtimeDebug&&now-debugLastPaint>500){
   debugLastPaint=now;
   if(!debugPanel){debugPanel=document.createElement('pre');debugPanel.id='runtime-diagnostic';debugPanel.style.cssText='position:fixed;z-index:2147483647;left:6px;right:6px;bottom:6px;margin:0;padding:8px;background:#07111fee;color:#8df7ff;border:1px solid #35d9ff;border-radius:8px;font:12px/1.4 monospace;pointer-events:none';document.body.appendChild(debugPanel)}
   debugPanel.textContent='NEON RIFT DEBUG · RUNNING\\nFPS target: '+(mobile?30:60)+' · Frames: '+debugFrames+'\\nWave: '+wave+' · Enemies: '+foes.length+'\\nGame time: '+time.toFixed(1)+'s · Last stage: '+debugStage;
  }
 }catch(error){runtimeDiagnostic(error,debugStage);if(!runtimeDebug)throw error;return}
 if(mode==='playing')requestAnimationFrame(loop);
}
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
