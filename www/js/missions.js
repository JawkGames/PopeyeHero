// Persistent, independent mission ladders. Finite collections end honestly;
// repeatable battle achievements continue with a bounded growth in effort.
const integer=v=>Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Number(v)||0)));
const sum=values=>values.reduce((a,b)=>a+integer(b),0);
const track=(id,icon,title,steps,read,{repeat=0,hard=false,legacy=null}={})=>({id,icon,title,steps,read,repeat,hard,legacy});
export const MISSIONS=[
 track('kills','skull','Düşman yen',[10,50,150,500,1500,3500,7000,12000],s=>s.elims,{repeat:5000,legacy:'skull'}),
 track('stars','star','Yıldız kazan',[3,12,30,75,150,250,375,450],s=>sum(Object.values(s.stars||{})),{repeat:75,legacy:'star'}),
 track('species','book','Farklı düşman türü yen',[3,10,20,30,40,50,60,75,88],s=>Object.keys(s.kills||{}).length,{legacy:'book',hard:true}),
 track('activeUnlock','active-spinach','Aktif yetenek aç',[1,3,5,8,12,16,20,26],s=>Object.values(s.activeLevels||{}).filter(n=>n>0).length,{hard:true}),
 track('activeUpgrade','bolt','Aktif yetenek geliştir',[1,5,10,20,35,50,65,80,104],s=>sum(Object.values(s.activeLevels||{}).map(n=>Math.max(0,n-1))),{hard:true}),
 track('weapons','cannon','Farklı silahla kazan',[2,3,4,5,6,8,10],s=>(s.used||[]).length,{legacy:'cannon'}),
 track('stage','trophy','Yeni ada tamamla',[1,5,10,25,50,75,100,125,150],s=>s.cleared,{repeat:25,legacy:'trophy',hard:true}),
 track('wins','anchor','Sefer kazan',[3,10,25,50,100,175],s=>s.wins,{repeat:75}),
 track('captains','trophy','Kaptan devir',[1,3,6,10,20,35],s=>s.missions.counts.captains,{repeat:15,hard:true}),
 track('levels','gem','Savaşta seviye atla',[5,15,40,100,200,400],s=>s.missions.counts.levels,{repeat:200}),
 track('waves','wheel','Düşman dalgası atlat',[3,10,25,60,120,250],s=>s.missions.counts.waves,{repeat:125}),
 track('casts','shield','Aktif yetenek kullan',[5,20,60,150,300,600],s=>s.missions.counts.casts,{repeat:300}),
 track('chests','loot-chest','Sandıktan ganimet al',[1,3,8,15,30,60],s=>s.missions.counts.chests,{repeat:25}),
 track('forge','equipment','Tılsım geliştir',[1,3,8,15,30,60],s=>s.missions.counts.forge,{repeat:30,hard:true}),
 track('combo','rapid','Kombo rekoru kır',[5,10,15,20,30,40,60,100],s=>Math.max(s.missions.counts.combo||0,...Object.values(s.personalBest||{}).map(v=>v.combo||0)),{repeat:25,hard:true}),
 track('costumes','star','Kostüm koleksiyonunu büyüt',[2,4,7,10,15,20,25,30],s=>(s.classOwned||[]).length,{hard:true})
];
export function hydrateMissions(save){
 if(!save.missions||save.missions.version!==1){
  const old=new Set(Array.isArray(save.claimed)?save.claimed:[]);
  const ranks={};let total=0;
  for(const m of MISSIONS)if(m.legacy){let i=0;while(i<m.steps.length&&old.has(m.legacy+m.steps[i]))i++;ranks[m.id]=i;total+=i;}
  // Retired spinach rewards were already paid; retain them in the overall count.
  total+=[1,5,15,40,100,200,400].filter(n=>old.has('spinach'+n)).length;
  save.missions={version:1,ranks,counts:{captains:Object.keys(save.stars||{}).filter(n=>Number(n)%5===0&&save.stars[n]>0).length},total};
 }
 const m=save.missions;m.ranks??={};m.counts??={};m.total=integer(m.total);
 for(const d of MISSIONS)m.ranks[d.id]=integer(m.ranks[d.id]);
 for(const k of ['captains','levels','waves','casts','chests','forge','combo'])m.counts[k]=integer(m.counts[k]);
 return m;
}
export function recordMission(save,id,n=1){
 const m=save.missions;if(!m||!Object.hasOwn(m.counts,id))return;
 m.counts[id]=id==='combo'?Math.max(m.counts[id],integer(n)):Math.min(Number.MAX_SAFE_INTEGER,m.counts[id]+integer(n));
}
export function missionTarget(m,rank){
 if(rank<m.steps.length)return m.steps[rank];
 if(!m.repeat)return null;
 return Math.min(Number.MAX_SAFE_INTEGER,m.steps.at(-1)+(rank-m.steps.length+1)*m.repeat);
}
export function missionGoals(save){
 const state=save.missions;const gem=(state.total+1)%10===0;
 return MISSIONS.map((m,i)=>{
  const rank=state.ranks[m.id],n=missionTarget(m,rank),val=integer(m.read(save));
  const previous=rank?missionTarget(m,rank-1)||0:0;
  const hard=m.hard||rank>=5;
  return {i,id:m.id,ic:m.icon,title:m.title,rank,n,val,previous,done:n===null,ready:n!==null&&val>=n,
   currency:gem?'gems':'coins',cost:gem?(hard?10:5):Math.min(1600,Math.round(35*(1+rank)**1.5)),hard};
 });
}
export function claimMission(save,i){
 const g=missionGoals(save)[i];
 if(!g?.ready)return null;
 save.missions.ranks[g.id]++;save.missions.total++;
 save[g.currency]=Math.min(1e9,integer(save[g.currency])+g.cost);
 return g;
}
