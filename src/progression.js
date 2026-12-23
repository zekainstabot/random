const missionPool=[{id:'kills',name:'SWARM BREAKER',desc:'Destroy 35 enemies',goal:35},{id:'boss',name:'GIANT SLAYER',desc:'Defeat 1 Rift boss',goal:1},{id:'shards',name:'ENERGY HUNTER',desc:'Collect 18 energy shards',goal:18},{id:'survive',name:'STAY ALIVE',desc:'Survive for 120 seconds',goal:120},{id:'wave',name:'FRONTIER PUSH',desc:'Reach wave 4',goal:4}];
function missionValue(m){return m.id==='kills'||m.id==='boss'||m.id==='shards'?m.progress:m.id==='survive'?Math.floor(time):wave}
function renderMissions(){const list=$('mission-list');if(!list)return;list.innerHTML='';let done=0;for(const m of missionState){const value=Math.min(m.goal,missionValue(m));if(m.done)done++;const row=document.createElement('div');row.className='mission-row';row.innerHTML='<strong><span>'+m.name+'</span><span>'+(m.done?'✓':value+'/'+m.goal)+'</span></strong><small>'+m.desc+(m.done?' · +25 RIFT CREDITS':'')+'</small><div class="mission-bar"><i style="width:'+(value/m.goal*100)+'%"></i></div>';list.appendChild(row)}$('mission-count').textContent=done+'/3';$('meta-progress').textContent='LIFETIME KILLS '+metaData.kills+' · BOSSES '+metaData.bosses+' · '+metaData.credits+' RIFT CREDITS'}
function missionEvent(id,n=1){for(const m of missionState){if(m.id!==id||m.done)continue;m.progress=Math.min(m.goal,m.progress+n);if(m.progress>=m.goal){m.done=true;metaData.credits+=25;score+=250;toast('DIRECTIVE COMPLETE · +25 CREDITS');saveMeta()}}renderMissions()}
function selectMissions(){const pool=missionPool.slice();for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}missionState=pool.slice(0,3).map(m=>({...m,progress:0,done:false}));renderMissions()}
function updateLifetime(id,n=1){metaData[id]=(metaData[id]||0)+n;if(metaData.kills>=100&&!metaData.claimed.includes('violet-trail')){metaData.claimed.push('violet-trail');metaData.cosmetics.owned.push('trail-violet');metaData.credits+=100;toast('PERMANENT UNLOCK · VIOLET TRAIL')}if(metaData.bosses>=10&&!metaData.claimed.includes('aegis-start')){metaData.claimed.push('aegis-start');metaData.credits+=150;toast('PERMANENT UNLOCK · START SHIELD')}saveMeta();renderMissions()}
const achievementCatalog=[
{id:'first-run',name:'FIRST FLIGHT',desc:'Complete your first run.',goal:1,reward:20,value:()=>metaData.completedRuns||0},
{id:'century',name:'CENTURY CLUB',desc:'Destroy 100 enemies across all runs.',goal:100,reward:50,value:()=>metaData.kills},
{id:'boss-hunter',name:'BOSS HUNTER',desc:'Defeat 10 Rift bosses.',goal:10,reward:75,value:()=>metaData.bosses},
{id:'shard-hoarder',name:'SHARD HOARDER',desc:'Collect 100 energy shards.',goal:100,reward:50,value:()=>metaData.shards},
{id:'wave-ten',name:'DEEP RIFT',desc:'Reach wave 10 in a run.',goal:10,reward:60,value:()=>metaData.bestWave},
{id:'veteran',name:'VETERAN PILOT',desc:'Start 10 runs.',goal:10,reward:50,value:()=>metaData.runs},
{id:'six-figures',name:'SIX FIGURES',desc:'Set a best score of 100,000.',goal:100000,reward:100,value:()=>metaData.bestScore},
{id:'collector',name:'FULL HANGAR',desc:'Own every hull and engine trail.',goal:7,reward:100,value:()=>metaData.cosmetics.owned.length}
];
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
const cosmeticCatalog=[{id:'hull-cyan',type:'hull',name:'CYAN CORE',desc:'Standard issue hull',cost:0,color:'#62f5ff'},{id:'hull-violet',type:'hull',name:'VOID AMETHYST',desc:'Deep violet armor finish',cost:75,color:'#b28aff'},{id:'hull-crimson',type:'hull',name:'CRIMSON EDGE',desc:'Hot red combat plating',cost:140,color:'#ff4e9b'},{id:'hull-gold',type:'hull',name:'SOLAR GOLD',desc:'Rare golden hull finish',cost:240,color:'#ffd36a'},{id:'trail-cyan',type:'trail',name:'ION STREAM',desc:'Classic cyan engine trail',cost:0,color:'#62f5ff'},{id:'trail-violet',type:'trail',name:'VIOLET RIFT',desc:'Purple plasma engine trail',cost:100,color:'#b28aff'},{id:'trail-ember',type:'trail',name:'EMBER WAKE',desc:'Burning orange engine trail',cost:160,color:'#ff9b55'}];
function renderShop(){const list=$('store-items');if(!list)return;$('store-balance').textContent=metaData.credits+' RIFT CREDITS';list.innerHTML='';for(const item of cosmeticCatalog){const owned=metaData.cosmetics.owned.includes(item.id),equipped=metaData.cosmetics[item.type]===item.id;const card=document.createElement('div');card.className='store-item';card.innerHTML='<div class="store-swatch" style="background:'+item.color+';color:'+item.color+'"></div><b>'+item.name+'</b><small>'+item.desc+'</small><button data-cosmetic="'+item.id+'">'+(equipped?'EQUIPPED':owned?'EQUIP':item.cost+' CREDITS')+'</button>';const btn=card.querySelector('button');btn.disabled=equipped;btn.addEventListener('click',()=>{if(owned){metaData.cosmetics[item.type]=item.id;saveMeta();renderShop();return}if(metaData.credits<item.cost){toast('NOT ENOUGH RIFT CREDITS');return}metaData.credits-=item.cost;metaData.cosmetics.owned.push(item.id);metaData.cosmetics[item.type]=item.id;saveMeta();renderShop();toast(item.name+' UNLOCKED')});list.appendChild(card)}}