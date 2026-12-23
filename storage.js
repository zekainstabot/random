(function(root){
'use strict';
const createDefaultMeta=()=>({version:1,kills:0,bosses:0,shards:0,runs:0,completedRuns:0,bestWave:1,credits:0,claimed:[],achievementClaims:[],records:[],bestScore:0,settings:{sound:true,haptics:true,reducedShake:false},cosmetics:{owned:['hull-cyan','trail-cyan'],hull:'hull-cyan',trail:'trail-cyan'}});
function loadMeta(host,key){
 const fallback=createDefaultMeta();
 try{
  const raw=JSON.parse(host.localStorage.getItem(key)||'null');
  if(!raw||raw.version!==1)return fallback;
  const defaults=createDefaultMeta();
  return {...defaults,...raw,
   claimed:Array.isArray(raw.claimed)?raw.claimed:[],
   achievementClaims:Array.isArray(raw.achievementClaims)?raw.achievementClaims:[],
   records:Array.isArray(raw.records)?raw.records:[],
   completedRuns:Math.max(0,Number(raw.completedRuns)||0),
   bestScore:Math.max(0,Number(raw.bestScore)||0),
   settings:{sound:raw.settings?.sound!==false,haptics:raw.settings?.haptics!==false,reducedShake:!!raw.settings?.reducedShake},
   cosmetics:{...defaults.cosmetics,...(raw.cosmetics||{}),owned:Array.isArray(raw.cosmetics?.owned)?raw.cosmetics.owned:['hull-cyan','trail-cyan']}
  };
 }catch(_){return fallback}
}
function saveMeta(host,key,data){try{host.localStorage.setItem(key,JSON.stringify(data));return true}catch(_){return false}}
function best(host,key,data){try{return Math.max(0,Number(host.localStorage.getItem(key)||data.bestScore||0)||0)}catch(_){return Math.max(0,Number(data.bestScore)||0)}}
function setBest(host,key,value){try{host.localStorage.setItem(key,String(Math.max(0,Number(value)||0)));return true}catch(_){return false}}
root.NeonRiftStorage={createDefaultMeta,loadMeta,saveMeta,best,setBest};
})(window);
