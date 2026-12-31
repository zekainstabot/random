export function createProgressionSystem(s) {
 let missionState=[];

function missionValue(m){return m.id==='kills'||m.id==='boss'||m.id==='shards'?m.progress:m.id==='survive'?Math.floor(s.time):wave}
function renderMissions(){const list=s.$('mission-list');if(!list)return;list.innerHTML='';let done=0;for(const m of missionState){const value=Math.min(m.goal,missionValue(m));if(m.done)done++;const row=document.createElement('div');row.className='mission-row';row.innerHTML='<strong><span>'+m.name+'</span><span>'+(m.done?'✓':value+'/'+m.goal)+'</span></strong><small>'+m.desc+(m.done?' · +25 RIFT CREDITS':'')+'</small><div class="mission-bar"><i style="width:'+(value/m.goal*100)+'%"></i></div>';list.appendChild(row)}s.$('mission-count').textContent=done+'/3';s.$('meta-progress').textContent='LIFETIME KILLS '+s.metaData.kills+' · BOSSES '+s.metaData.bosses+' · '+s.metaData.credits+' RIFT CREDITS'}
function missionEvent(id,n=1){for(const m of missionState){if(m.id!==id||m.done)continue;m.progress=Math.min(m.goal,m.progress+n);if(m.progress>=m.goal){m.done=true;s.metaData.credits+=25;s.score+=250;s.toast('DIRECTIVE COMPLETE · +25 CREDITS');s.saveMeta()}}renderMissions()}
function selectMissions(){const pool=s.missionPool.slice();for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}missionState=pool.slice(0,3).map(m=>({...m,progress:0,done:false}));renderMissions()}
function updateLifetime(id,n=1){s.metaData[id]=(s.metaData[id]||0)+n;if(s.metaData.kills>=100&&!s.metaData.claimed.includes('violet-trail')){s.metaData.claimed.push('violet-trail');s.metaData.cosmetics.owned.push('trail-violet');s.metaData.credits+=100;s.toast('PERMANENT UNLOCK · VIOLET TRAIL')}if(s.metaData.bosses>=10&&!s.metaData.claimed.includes('aegis-start')){s.metaData.claimed.push('aegis-start');s.metaData.credits+=150;s.toast('PERMANENT UNLOCK · START SHIELD')}s.saveMeta();renderMissions()}
const achievementCatalog=s.createAchievementCatalog(s.metaData);
function achievementDone(a){return a.value()>=a.goal}
function renderAchievements(){
 const list=s.$('achievement-list');if(!list)return;
 s.$('progress-balance').textContent=s.metaData.credits+' RIFT CREDITS';
 list.innerHTML='';
 for(const a of achievementCatalog){
  const done=achievementDone(a),claimed=s.metaData.achievementClaims.includes(a.id),value=Math.min(a.goal,a.value());
  const card=document.createElement('div');card.className='progress-card'+(done?' done':'');
  card.innerHTML='<b>'+a.name+'</b><small>'+a.desc+'</small><small>'+(done?'COMPLETED':value.toLocaleString()+'/'+a.goal.toLocaleString())+' · '+a.reward+' CREDITS</small><button '+(!done||claimed?'disabled':'')+'>'+(claimed?'CLAIMED':done?'CLAIM REWARD':'IN PROGRESS')+'</button>';
  card.querySelector('button').addEventListener('click',()=>{if(!achievementDone(a)||s.metaData.achievementClaims.includes(a.id))return;s.metaData.achievementClaims.push(a.id);s.metaData.credits+=a.reward;s.saveMeta();renderAchievements();s.toast(a.name+' · +'+a.reward+' CREDITS')});
  list.appendChild(card);
 }
 const records=s.$('record-list');records.innerHTML='';
 if(!s.metaData.records.length)records.innerHTML='<div class="record-row">No runs recorded yet.</div>';
 s.metaData.records.forEach((r,i)=>{const row=document.createElement('div');row.className='record-row';row.innerHTML='<span>#'+(i+1)+' · WAVE '+r.wave+'</span><strong>'+s.fmt(r.score)+'</strong>';records.appendChild(row)});
}
function openProgress(){renderAchievements();s.$('progress').classList.remove('hidden')}
function localDayKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function renderDaily(){const claimed=s.metaData.dailyClaim===localDayKey();s.$('daily-status').textContent=claimed?'Today’s supply has already been collected. Come back tomorrow.':'Your daily supply is ready. Claim it once today.';s.$('daily-collect').disabled=claimed;s.$('daily-collect').textContent=claimed?'ALREADY COLLECTED':'COLLECT +30 CREDITS'}
function claimDaily(){if(s.metaData.dailyClaim===localDayKey()){renderDaily();return}s.metaData.dailyClaim=localDayKey();s.metaData.credits+=30;s.saveMeta();renderDaily();s.toast('DAILY SUPPLY · +30 CREDITS')}
function completedMissionCount(){return missionState.filter(m=>m.done).length}
function recordRun(){
 s.metaData.completedRuns=(s.metaData.completedRuns||0)+1;
 const run={score:Math.floor(score),wave:s.wave};
 s.metaData.records=[run,...(Array.isArray(s.metaData.records)?s.metaData.records:[])].sort((a,b)=>b.score-a.score).slice(0,5);
 s.metaData.bestScore=Math.max(Number(s.metaData.bestScore)||0,score);
}
function renderShop(){const list=s.$('store-items');if(!list)return;s.$('store-balance').textContent=s.metaData.credits+' RIFT CREDITS';list.innerHTML='';for(const item of s.cosmeticCatalog){const owned=s.metaData.cosmetics.owned.includes(item.id),equipped=s.metaData.cosmetics[item.type]===item.id;const card=document.createElement('div');card.className='store-item';card.innerHTML='<div class="store-swatch" style="background:'+item.color+';color:'+item.color+'"></div><b>'+item.name+'</b><small>'+item.desc+'</small><button data-cosmetic="'+item.id+'">'+(equipped?'EQUIPPED':owned?'EQUIP':item.cost+' CREDITS')+'</button>';const btn=card.querySelector('button');btn.disabled=equipped;btn.addEventListener('click',()=>{if(owned){s.metaData.cosmetics[item.type]=item.id;s.saveMeta();renderShop();return}if(s.metaData.credits<item.cost){s.toast('NOT ENOUGH RIFT CREDITS');return}s.metaData.credits-=item.cost;s.metaData.cosmetics.owned.push(item.id);s.metaData.cosmetics[item.type]=item.id;s.saveMeta();renderShop();s.toast(item.name+' UNLOCKED')});list.appendChild(card)}}
 return {missionEvent,updateLifetime,selectMissions,renderMissions,completedMissionCount,openProgress,renderDaily,claimDaily,recordRun,renderShop};
}
