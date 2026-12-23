export const missionPool=[{id:'kills',name:'SWARM BREAKER',desc:'Destroy 35 enemies',goal:35},{id:'boss',name:'GIANT SLAYER',desc:'Defeat 1 Rift boss',goal:1},{id:'shards',name:'ENERGY HUNTER',desc:'Collect 18 energy shards',goal:18},{id:'survive',name:'STAY ALIVE',desc:'Survive for 120 seconds',goal:120},{id:'wave',name:'FRONTIER PUSH',desc:'Reach wave 4',goal:4}];
export const cosmeticCatalog=[{id:'hull-cyan',type:'hull',name:'CYAN CORE',desc:'Standard issue hull',cost:0,color:'#62f5ff'},{id:'hull-violet',type:'hull',name:'VOID AMETHYST',desc:'Deep violet armor finish',cost:75,color:'#b28aff'},{id:'hull-crimson',type:'hull',name:'CRIMSON EDGE',desc:'Hot red combat plating',cost:140,color:'#ff4e9b'},{id:'hull-gold',type:'hull',name:'SOLAR GOLD',desc:'Rare golden hull finish',cost:240,color:'#ffd36a'},{id:'trail-cyan',type:'trail',name:'ION STREAM',desc:'Classic cyan engine trail',cost:0,color:'#62f5ff'},{id:'trail-violet',type:'trail',name:'VIOLET RIFT',desc:'Purple plasma engine trail',cost:100,color:'#b28aff'},{id:'trail-ember',type:'trail',name:'EMBER WAKE',desc:'Burning orange engine trail',cost:160,color:'#ff9b55'}];

export function createAchievementCatalog(metaData){
 return [
{id:'first-run',name:'FIRST FLIGHT',desc:'Complete your first run.',goal:1,reward:20,value:()=>metaData.completedRuns||0},
{id:'century',name:'CENTURY CLUB',desc:'Destroy 100 enemies across all runs.',goal:100,reward:50,value:()=>metaData.kills},
{id:'boss-hunter',name:'BOSS HUNTER',desc:'Defeat 10 Rift bosses.',goal:10,reward:75,value:()=>metaData.bosses},
{id:'shard-hoarder',name:'SHARD HOARDER',desc:'Collect 100 energy shards.',goal:100,reward:50,value:()=>metaData.shards},
{id:'wave-ten',name:'DEEP RIFT',desc:'Reach wave 10 in a run.',goal:10,reward:60,value:()=>metaData.bestWave},
{id:'veteran',name:'VETERAN PILOT',desc:'Start 10 runs.',goal:10,reward:50,value:()=>metaData.runs},
{id:'six-figures',name:'SIX FIGURES',desc:'Set a best score of 100,000.',goal:100000,reward:100,value:()=>metaData.bestScore},
{id:'collector',name:'FULL HANGAR',desc:'Own every hull and engine trail.',goal:7,reward:100,value:()=>metaData.cosmetics.owned.length}
];
}
