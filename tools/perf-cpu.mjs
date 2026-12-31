import {Run} from '../www/js/combat.js';
import {makeArchipelago} from '../www/js/archipelago.js';
import {groupStage,biomeFor} from '../www/js/voyage.js';
import {performance} from 'node:perf_hooks';
const m=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
let seed=1729;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
let times=[],draws=0,verts=0,triangles=0;
for(let i=0;i<30;i++){
 const g=i,idx=biomeFor(groupStage(g)),t=performance.now(),map=makeArchipelago(idx,g);
 times.push(performance.now()-t);map.root.traverse(o=>{if(o.isMesh){draws++;verts+=o.geometry.attributes.position.count;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});map.root.userData.dispose();
}
const map={medianMs:m(times),sumMs:times.reduce((a,b)=>a+b,0),draws,vertices:verts,triangles};
const runs=[];
for(let i=0;i<100;i++){
 const r=new Run(24,{},0,()=>{},'sailor',{},null);r.player.invul=1e6;r.player.hp=r.player.maxHp=1e6;
 for(let j=0;j<112;j++){const e=r.spawnEnemy(r.roster[j%r.roster.length],(j%14-6.5)*2,Math.floor(j/14)*2-7);e.age=1;e.hp=e.maxHp=1e8;}
 r.ranks.ricochet=3;r.ranks.seek=1;
 for(let j=0;j<720;j++)r.shot({x:(j%24-12)*1.8,z:(Math.floor(j/24)-15)*1.6},'cannon',j*.007,1,1,.13,{life:10,enemy:j%3===0});
 const t=performance.now();for(let j=0;j<20;j++)r.moveShots(1/60);runs.push(performance.now()-t);
}
console.log(JSON.stringify({map,shotSweeps:{runs:100,medianMs:m(runs),sumMs:runs.reduce((a,b)=>a+b,0)}}));
