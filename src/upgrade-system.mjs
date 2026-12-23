export function createUpgradeSystem(s) {
function upgradeAvailable(u){
 const levels={freeze:4,burn:4,venom:4,ricochet:3,leech:4,pulse:4,echo:4,bounty:4,phase:4,armor:3,crit:5,scavenger:4,regen:4,xpBoost:4,overclock:4,thorns:3,capacitor:4,fortune:4,drones:3,shields:3,spread:2,explosive:3,chain:3,pierce:5};
 if(u.id==='health')return s.hp<85;
 if(u.id==='secondWind')return s.upgrades.secondWind===0;
 if(u.id==='overclock')return s.upgrades.overclock<4&&s.upgrades.rate<3.2;
 if(u.id==='damage')return s.upgrades.damage<3.2;
 if(u.id==='rate')return s.upgrades.rate<3.2;
 if(u.id==='speed')return s.upgrades.speed<2.2;
 if(u.id==='magnet')return s.upgrades.magnet<4;
 if(Object.prototype.hasOwnProperty.call(levels,u.id))return (s.upgrades[u.id]||0)<levels[u.id];
 return false;
}
function showUpgrades(){
 s.ui.upgrade.classList.remove('hidden');
 const list=s.$('upgrade-list');list.innerHTML='';
 const available=[...s.upgradePool.filter(upgradeAvailable),...s.evolutionPool.filter(u=>u.eligible())];
 for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[available[i],available[j]]=[available[j],available[i]]}
 if(!available.length)available.push({id:'coreSurge',ico:'✦',name:'CORE SURGE',desc:'Emergency refit: restore 15% hull, gain one shield and 150 score',apply:()=>{s.hp=Math.min(100,s.hp+15);s.upgrades.shields=Math.min(3,s.upgrades.shields+1);s.score+=150}});
 const choices=available.slice(0,3);
 if(s.hp<40&&upgradeAvailable(s.upgradePool.find(u=>u.id==='health'))&&!choices.some(u=>u.id==='health'))choices[choices.length-1]=s.upgradePool.find(u=>u.id==='health');
 for(const u of choices){
  const b=document.createElement('button');b.type='button';b.className='upgrade';b.setAttribute('aria-label',u.name+'. '+u.desc);
  b.innerHTML='<span class="ico">'+u.ico+'</span><b>'+u.name+'</b><small>'+u.desc+'</small>';
  b.addEventListener('click',()=>{u.apply();s.ui.upgrade.classList.add('hidden');s.mode='playing';s.toast(u.name+' ACQUIRED');if(s.xp>=s.need){s.gain(0);s.updateHud();return}s.updateHud();s.last=s.performanceNow();s.requestFrame(s.loop)},{once:true});
  list.appendChild(b);
 }
}
 return { upgradeAvailable, showUpgrades };
}
