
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