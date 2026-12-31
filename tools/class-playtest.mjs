import {Run} from '../www/js/combat.js';
import {PLAYER_RADIUS} from '../www/js/arena.js';
import {classes} from '../www/js/classes.js';
let seed=20313;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const priority='dual evolve burstfire stormshot splash heavy fan firebrand frostbite precision seek venom shatter breaker cross rear diagonal crescent nova siphon ember leech range reserve blast double surge punch anchor flame haste ricochet mine fish crit pierce focus regain life speed watch luck pull shell gold wave guard fury gem freeze'.split(' ');
function direction(r,t){
 const p=r.player,rad=13.5;let best=-Infinity,vec=[0,0];
 // Score real available movement choices using nearby threats and pickups.
 for(let i=0;i<20;i++){
   const a=i*Math.PI/10,dx=Math.sin(a),dz=Math.cos(a),x=p.x+dx*2.2,z=p.z+dz*2.2;
   let score=0,d=Math.hypot(x,z);if(d>PLAYER_RADIUS-1)score-=(d-PLAYER_RADIUS+1)*10;
   if(d>rad)score-=(d-rad)*.16;
   for(const e of r.enemies){const dis=Math.hypot(x-e.x,z-e.z)-e.r; if(dis<6)score-=3/Math.max(.12,dis)**1.6;}
   for(const s of r.shots)if(s.enemy){const dis=Math.hypot(x-s.x,z-s.z);if(dis<3)score-=1.6/Math.max(.1,dis)**1.8;}
   for(const w of r.warnings){const dist=Math.hypot(x-w.x,z-w.z);if(dist<(w.r||.8)+1)score-=3;}
   for(const q of r.drops){const dis=Math.hypot(x-q.x,z-q.z);if(dis<4&&q.kind==='gem')score+=.09/Math.max(.4,dis);if(dis<5&&q.kind==='heart'&&p.hp<p.maxHp*.8)score+=1.2/Math.max(.4,dis);}
   if(r.boss){
     // Captain bolts now travel twice as quickly. Evaluate real future
     // path crossings and their timed landing circles, not merely current
     // projectile coordinates. This is only the QA bot, not player assist.
     const speed=4.1*(1+.02*r.stats.speed)*(1+.15*r.ranks.speed)*(r.character.speed||1)*(1+r.gear.speed)*r.active.speed();
     for(const s of r.shots)if(s.enemy){
       const ux=s.x-p.x,uz=s.z-p.z,vx=Math.sin(s.yaw)*s.speed-dx*speed,vz=Math.cos(s.yaw)*s.speed-dz*speed;
       const vv=vx*vx+vz*vz,hit=vv?Math.max(0,Math.min(.62,s.life,-(ux*vx+uz*vz)/vv)):0;
       const gap=Math.hypot(ux+hit*vx,uz+hit*vz)-s.size;
       if(gap<1.3)score-=9/Math.max(.18,gap)**1.5;
     }
     for(const q of r.zones){const t=Math.min(.65,q.remaining),gap=Math.hypot(p.x+dx*speed*t-q.x,p.z+dz*speed*t-q.z)-q.r;if(q.remaining<.9&&gap<1.1)score-=8/Math.max(.15,gap)**1.4;}
     if(r.enemies.length<4){const dist=Math.hypot(x-r.boss.x,z-r.boss.z)-r.boss.r,goal=r.weapon===6?3.8:5.2;score-=Math.abs(dist-goal)*.27;}
   }
   // prefer traversing the arena instead of standing against its edge
   score+=.15*Math.cos(a-t*.35);
   if(score>best){best=score;vec=[dx,dz];}
 }return vec;
}
const cases=process.env.CASES?process.env.CASES.split(',').map(v=>v.split(':')):[['1','sailor'],['5','sailor'],['25','guard'],['35','pirate'],['50','engineer'],['75','diver'],['100','frost'],['125','storm'],['140','inferno'],['150','cosmic']];
let won=0;
for(const [stage,c] of cases){
 let s=Math.min(20,Math.floor((Number(stage)-1)/7)),stats=Object.fromEntries(['hp','damage','speed','rate','armor','magnet','luck','crit'].map(k=>[k,s]));
 let result;
 for(let attempt=0;attempt<3;attempt++){
  const choices=Number(stage)===1?[]:Number(stage)<25?['spinach','dash']:['spinach','rage','heal','lightning','wave'];
  const levels=Object.fromEntries(choices.map(id=>[id,Math.min(5,1+Math.floor(Number(stage)/30))]));
  const slots=choices.map((id,i)=>({id,x:i%2?.3:.75,y:.15+i*.16}));
  let r=new Run(Number(stage),stats,0,()=>{},c,{levels,slots}),dir=[1,0];
  for(let i=0;i<720*30&&!r.result;i++){
    if(r.offers){r.choose(r.offers.reduce((a,v,j)=>priority.indexOf(v.id)<priority.indexOf(r.offers[a].id)?j:a,0));}
    if(r.active.ready('spinach'))r.skill();
    if(r.active.ready('heal')&&r.player.hp<r.player.maxHp*.65)r.useActive('heal');
    if(r.active.ready('rage')&&(r.boss||r.enemies.length>4))r.useActive('rage');
    if(r.active.ready('lightning')&&(r.boss||r.enemies.length>4))r.useActive('lightning');
    if(r.active.ready('wave')&&r.enemies.some(e=>Math.hypot(e.x-r.player.x,e.z-r.player.z)<2))r.useActive('wave');
    if(i%6===0){
     dir=direction(r,r.time);
     if(r.boss&&r.active.ready('dash')&&(r.zones.some(q=>q.remaining<.35&&Math.hypot(q.x-r.player.x,q.z-r.player.z)<q.r+.8)||r.shots.some(s=>s.enemy&&Math.hypot(s.x-r.player.x,s.z-r.player.z)<2))){
       r.player.moveYaw=Math.atan2(dir[0],dir[1]);r.useActive('dash');
     }
    }
    r.step(1/30,...dir);
  }
  result=r.result;console.log({stage,c,attempt,result,hp:r.player.hp,t:Math.round(r.time),lv:r.level,kills:r.kills,bossHp:r.boss?.hp});
  if(result==='win'){won++;break;}
 }
}
console.log('Won',won,'of',cases.length);
if(won!==cases.length)process.exitCode=1;
