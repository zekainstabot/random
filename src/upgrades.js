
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