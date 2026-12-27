export function createUpgradeCatalog({getUpgrades,getHp,setHp}) {
const upgradePool=[
 {id:'freeze',ico:'❄',name:'CRYO LANCE',desc:'Shots slow enemies for a short time',apply:()=>getUpgrades().freeze=Math.min(4,getUpgrades().freeze+1)},
 {id:'burn',ico:'♨',name:'SOLAR IGNITER',desc:'Shots ignite enemies with damage over time',apply:()=>getUpgrades().burn=Math.min(4,getUpgrades().burn+1)},
 {id:'venom',ico:'☣',name:'TOXIN PAYLOAD',desc:'Shots poison enemies over time',apply:()=>getUpgrades().venom=Math.min(4,getUpgrades().venom+1)},
 {id:'ricochet',ico:'↗',name:'BOUNCE PROTOCOL',desc:'Bullets can bounce to another target',apply:()=>getUpgrades().ricochet=Math.min(3,getUpgrades().ricochet+1)},
 {id:'leech',ico:'♥',name:'VITALITY LINK',desc:'Restore hull from a portion of damage dealt',apply:()=>getUpgrades().leech=Math.min(4,getUpgrades().leech+1)},
 {id:'pulse',ico:'◎',name:'NOVA PULSE',desc:'Emit a damaging pulse every 12 seconds',apply:()=>getUpgrades().pulse=Math.min(4,getUpgrades().pulse+1)},
 {id:'echo',ico:'≋',name:'ECHO CHAMBER',desc:'Every fifth shot repeats at reduced power',apply:()=>getUpgrades().echo=Math.min(4,getUpgrades().echo+1)},
 {id:'bounty',ico:'◆',name:'BOUNTY ARRAY',desc:'Gain more Rift Credits from elite enemies',apply:()=>getUpgrades().bounty=Math.min(4,getUpgrades().bounty+1)},
 {id:'phase',ico:'◉',name:'PHASE MATRIX',desc:'Increase collision grace after taking damage',apply:()=>getUpgrades().phase=Math.min(4,getUpgrades().phase+1)},
 {id:'armor',ico:'⬟',name:'TITANIUM WEAVE',desc:'Reduce incoming hull damage by 12% per level',apply:()=>getUpgrades().armor=Math.min(3,getUpgrades().armor+1)},
 {id:'crit',ico:'✹',name:'CRITICAL MATRIX',desc:'Gain 8% chance for double damage',apply:()=>getUpgrades().crit=Math.min(5,getUpgrades().crit+1)},
 {id:'scavenger',ico:'◇',name:'SALVAGE PROTOCOL',desc:'Earn extra score and credits from kills',apply:()=>getUpgrades().scavenger=Math.min(4,getUpgrades().scavenger+1)},
 {id:'regen',ico:'✚',name:'NANITE REPAIR',desc:'Slowly regenerate hull over time',apply:()=>getUpgrades().regen=Math.min(4,getUpgrades().regen+1)},
 {id:'xpBoost',ico:'✧',name:'QUANTUM MEMORY',desc:'Collect 15% more evolution energy',apply:()=>getUpgrades().xpBoost=Math.min(4,getUpgrades().xpBoost+1)},
 {id:'overclock',ico:'⚡',name:'REDLINE ENGINE',desc:'Increase fire rate by 10%',apply:()=>{getUpgrades().overclock=Math.min(4,getUpgrades().overclock+1);getUpgrades().rate=Math.min(3.2,getUpgrades().rate*1.1)}},
 {id:'thorns',ico:'✥',name:'REFLECTIVE PLATING',desc:'Damage enemies that collide with your ship',apply:()=>getUpgrades().thorns=Math.min(3,getUpgrades().thorns+1)},
 {id:'capacitor',ico:'ϟ',name:'DASH CAPACITOR',desc:'Reduce Dash cooldown by 0.6 seconds',apply:()=>getUpgrades().capacitor=Math.min(4,getUpgrades().capacitor+1)},
 {id:'fortune',ico:'◈',name:'LUCKY SINGULARITY',desc:'Increase special pickup drop chance',apply:()=>getUpgrades().fortune=Math.min(4,getUpgrades().fortune+1)},
 {id:'secondWind',ico:'♡',name:'SECOND WIND',desc:'Once per run, survive a fatal hit with 25% hull',apply:()=>getUpgrades().secondWind=1},
 {id:'damage',ico:'✦',name:'PHOTON CORE',desc:'Bullet damage +35%',apply:()=>getUpgrades().damage=Math.min(3.2,getUpgrades().damage*1.35)},
 {id:'rate',ico:'⚡',name:'OVERDRIVE',desc:'Fire rate +22%',apply:()=>getUpgrades().rate=Math.min(3.2,getUpgrades().rate*1.22)},
 {id:'speed',ico:'➤',name:'AFTERBURNER',desc:'Move speed +15%',apply:()=>getUpgrades().speed=Math.min(2.2,getUpgrades().speed*1.15)},
 {id:'magnet',ico:'◎',name:'GRAVITY WELL',desc:'Shard pull range +45%',apply:()=>getUpgrades().magnet=Math.min(4,getUpgrades().magnet*1.45)},
 {id:'health',ico:'✚',name:'REPAIR MATRIX',desc:'Restore 30% hull',apply:()=>setHp(Math.min(100,getHp()+30))},
 {id:'pierce',ico:'⟡',name:'PHASE ROUNDS',desc:'Shots pierce +1 enemy',apply:()=>getUpgrades().pierce=Math.min(5,getUpgrades().pierce+1)},
 {id:'drones',ico:'✧',name:'ORBITAL DRONE',desc:'Add an orbiting auto-fire drone',apply:()=>getUpgrades().drones=Math.min(3,getUpgrades().drones+1)},
 {id:'shields',ico:'⬡',name:'AEGIS SHIELD',desc:'Gain one hit-absorbing shield charge',apply:()=>getUpgrades().shields=Math.min(3,getUpgrades().shields+1)},
 {id:'spread',ico:'✣',name:'FAN ARRAY',desc:'Fire 3 shots; upgrade again for 5',apply:()=>getUpgrades().spread=Math.min(2,getUpgrades().spread+1)},
 {id:'explosive',ico:'✹',name:'NOVA ROUNDS',desc:'Bullets burst and damage nearby enemies',apply:()=>getUpgrades().explosive=Math.min(3,getUpgrades().explosive+1)},
 {id:'chain',ico:'ϟ',name:'ARC CONDUCTOR',desc:'Shots chain lightning to nearby enemies',apply:()=>getUpgrades().chain=Math.min(3,getUpgrades().chain+1)}
];
const evolutionPool=[
 {id:'novaFan',ico:'✹',name:'NOVA FAN',desc:'Evolution: fan shots gain amplified explosions',eligible:()=>getUpgrades().spread>=2&&getUpgrades().explosive>=3&&!getUpgrades().evolved.novaFan,apply:()=>getUpgrades().evolved.novaFan=true},
 {id:'stormArray',ico:'ϟ',name:'STORM ARRAY',desc:'Evolution: fan shots chain farther and hit more targets',eligible:()=>getUpgrades().chain>=3&&getUpgrades().spread>=2&&!getUpgrades().evolved.stormArray,apply:()=>getUpgrades().evolved.stormArray=true},
 {id:'bombardDrones',ico:'✧',name:'BOMBARD DRONES',desc:'Evolution: orbital drones launch explosive rounds',eligible:()=>getUpgrades().drones>=3&&getUpgrades().explosive>=3&&!getUpgrades().evolved.bombardDrones,apply:()=>getUpgrades().evolved.bombardDrones=true},
 {id:'thermalReactor',ico:'♨',name:'THERMAL REACTOR',desc:'Evolution: cryo and burn effects trigger 22% bonus impact damage',eligible:()=>getUpgrades().freeze>=3&&getUpgrades().burn>=3&&!getUpgrades().evolved.thermalReactor,apply:()=>getUpgrades().evolved.thermalReactor=true},
 {id:'plagueBloom',ico:'☣',name:'PLAGUE BLOOM',desc:'Evolution: poison lasts longer and feeds more hull recovery',eligible:()=>getUpgrades().venom>=3&&getUpgrades().leech>=2&&!getUpgrades().evolved.plagueBloom,apply:()=>getUpgrades().evolved.plagueBloom=true},
 {id:'railstorm',ico:'⟡',name:'RAILSTORM',desc:'Evolution: piercing rounds gain two pierces and one extra ricochet',eligible:()=>getUpgrades().pierce>=3&&getUpgrades().ricochet>=2&&!getUpgrades().evolved.railstorm,apply:()=>getUpgrades().evolved.railstorm=true},
  {id:'tempestCore',ico:'ϟ',name:'TEMPEST CORE',desc:'Evolution: Nova Pulse reaches farther and slows everything it hits',eligible:()=>getUpgrades().pulse>=3&&getUpgrades().chain>=2&&!getUpgrades().evolved.tempestCore,apply:()=>getUpgrades().evolved.tempestCore=true},
  {id:'aegisNova',ico:'⬡',name:'AEGIS NOVA',desc:'Evolution: shield blocks unleash a damaging counter-pulse',eligible:()=>getUpgrades().shields>=2&&getUpgrades().thorns>=2&&!getUpgrades().evolved.aegisNova,apply:()=>getUpgrades().evolved.aegisNova=true},
  {id:'phantomDrive',ico:'➤',name:'PHANTOM DRIVE',desc:'Evolution: each dash leaves three damaging afterimages',eligible:()=>getUpgrades().capacitor>=3&&getUpgrades().phase>=2&&!getUpgrades().evolved.phantomDrive,apply:()=>getUpgrades().evolved.phantomDrive=true},
  {id:'salvageSingularity',ico:'◈',name:'SALVAGE SINGULARITY',desc:'Evolution: stronger shard attraction and richer special-drop odds',eligible:()=>getUpgrades().scavenger>=3&&getUpgrades().fortune>=3&&!getUpgrades().evolved.salvageSingularity,apply:()=>getUpgrades().evolved.salvageSingularity=true}
];
 return {upgradePool,evolutionPool};
}
