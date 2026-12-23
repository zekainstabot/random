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
