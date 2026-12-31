export function createPlayerActions(s) {
function activateDash(){if(s.mode!=='playing'||s.dashCooldown>0||!s.player)return;s.dashTrailClock=0;s.dashStrikeCount=0;let dx=s.player.vx,dy=s.player.vy,len=Math.hypot(dx,dy);if(len<12){dx=s.lastMoveX;dy=s.lastMoveY;len=Math.hypot(dx,dy)||1}s.dashVX=dx/len*760;s.dashVY=dy/len*760;s.dashTimer=.17;s.dashCooldown=Math.max(1.5,5-s.upgrades.capacitor*.6);s.invuln=Math.max(s.invuln,.28);s.burst(s.player.x,s.player.y,'#62f5ff',12,105);s.playTone(680,.11,'triangle',.035,260);s.haptic(12);s.$('dash-button').disabled=true;s.$('dash-cooldown').textContent='5.0s'}
function damagePlayer(amount){
 amount=Math.max(0,Number(amount)||0);if(!amount||s.invuln>0||s.mode!=='playing')return;
 s.killStreak=0;s.streakClock=0;s.$('streak-hud').classList.add('hidden');
 const absorbed=s.upgrades.shields>0;let savedBySecondWind=false;
 if(absorbed){s.upgrades.shields--;if(s.upgrades.evolved.aegisNova){let hits=0;for(const e of s.foes){if(e.hp>0&&s.dist(e,s.player)<135){e.hp-=Math.max(4,s.upgrades.thorns*4);hits++}}s.burst(s.player.x,s.player.y,'#62f5ff',18,155);s.toast('AEGIS NOVA · '+hits+' COUNTER HITS')}}
 else{s.hp-=amount*(1-s.upgrades.armor*.12);if(s.upgrades.secondWind&&s.hp<=0){s.upgrades.secondWind=0;s.hp=25;savedBySecondWind=true;s.toast('SECOND WIND · 25% HULL')}}
 if(s.upgrades.thorns>0){for(const e of s.foes){if(e.hp>0&&s.dist(e,s.player)<e.r+s.player.r+12)e.hp-=s.upgrades.thorns*3}}
 s.invuln=Math.max(s.invuln,savedBySecondWind?2:.7+s.upgrades.phase*.18);
 s.shake=s.metaData.settings.reducedShake?(absorbed?1.5:3):(absorbed?4:9);
 s.haptic(absorbed?12:[25,35,25]);s.playTone(absorbed?520:145,.16,'sawtooth',.055,absorbed?240:-70);
 s.flash=absorbed?.08:.25;s.burst(s.player.x,s.player.y,absorbed?'#62f5ff':'#ff477d',absorbed?10:15,absorbed?85:130);
 if(s.hp<=0){s.hp=0;s.updateHud();s.end()}else s.updateHud()
}
 return { activateDash, damagePlayer };
}
