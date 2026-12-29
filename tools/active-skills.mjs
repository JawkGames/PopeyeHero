import assert from 'node:assert/strict';
import {Run,upgrades} from '../www/js/combat.js';
import {ACTIVE_SKILLS,hydrateActive,buySkillRank,rewardSkillRank,equipSkill,unequipSkill,moveSkillSlot,resizeSkillSlot,skillGroup,skillGold,skillAdCount,skillValues,activeSetup} from '../www/js/active-skills.js';
const ids=ACTIVE_SKILLS.map(s=>s.id);assert.equal(new Set(ids).size,26);assert.equal(upgrades.length,74);
const save=hydrateActive({coins:100000,cleared:20});
assert.equal(save.activeSlots.length,0);assert.equal(save.activeLevels.spinach,0);
for(let i=0;i<5;i++){
 const price=skillGold('dash',i);assert.equal(price,240*2**i);assert.equal(skillAdCount(i),2**i);
 const before=save.coins;assert(buySkillRank(save,'dash'));assert.equal(save.coins,before-price);
}assert(!buySkillRank(save,'dash'));
for(let level=0;level<5;level++){
 assert(!rewardSkillRank(save,'roll',false,level).accepted);
 for(let j=0;j<2**level;j++){
  const v=rewardSkillRank(save,'roll',true,level);assert(v.accepted);assert.equal(v.rankUp,j===2**level-1);
 }assert.equal(save.activeLevels.roll,level+1);assert(!rewardSkillRank(save,'roll',true,level).accepted);
}
assert(equipSkill(save,'dash'));assert(equipSkill(save,'roll'));
for(const id of ['spinach','sprint','stealth','shield']){assert(buySkillRank(save,id));}
for(const id of ['spinach','sprint','stealth'])assert(equipSkill(save,id));
assert(!equipSkill(save,'shield'));assert.equal(save.activeSlots.length,5);assert(equipSkill(save,'shield','stealth'));
const first=save.activeSlots.find(s=>s.id==='dash');
assert.equal(moveSkillSlot(save.activeSlots,'roll',first.x,first.y).link,'dash');
assert.deepEqual(skillGroup(save.activeSlots,'roll'),['roll','dash']);assert.deepEqual(skillGroup(save.activeSlots,'dash'),['dash','roll']);
moveSkillSlot(save.activeSlots,'roll',.15,.12);assert.deepEqual(skillGroup(save.activeSlots,'roll'),['roll']);
assert.equal(save.activeSlots.find(s=>s.id==='dash').link,null);
for(let i=0;i<30;i++)resizeSkillSlot(save.activeSlots,'roll',.10);assert.equal(save.activeSlots.find(s=>s.id==='roll').size,2);
moveSkillSlot(save.activeSlots,'roll',0,0,false);let roll=save.activeSlots.find(s=>s.id==='roll');assert(roll.x>=.30/1.75&&roll.y>=.30/1.75);
for(let i=0;i<30;i++)resizeSkillSlot(save.activeSlots,'roll',-.10);assert.equal(roll.size,.5);
assert.equal(moveSkillSlot(save.activeSlots,'roll',first.x,first.y).link,'dash');resizeSkillSlot(save.activeSlots,'roll',.10);assert.equal(roll.link,'dash');assert.equal(hydrateActive(JSON.parse(JSON.stringify(save))).activeSlots.find(x=>x.id==='roll').size,.6);
unequipSkill(save,'shield');assert.equal(save.activeSlots.length,4);
const setup=(names,rank=1)=>({levels:Object.fromEntries(names.map(k=>[k,rank])),slots:names.map((id,i)=>({id,x:.2+i*.12,y:.8-i*.14,link:null}))});
let defaultRun=new Run(1);assert(!defaultRun.active.equipped('spinach'));assert(!defaultRun.skill());assert.equal(defaultRun.active.slots.length,0);
function sim(names,rank=1){const r=new Run(1,{},0,()=>{},'sailor',setup(names,rank)); r.enemies=[];const a=r.spawnEnemy(r.roster[0],0,2);a.hp=a.maxHp=10000;a.age=1;return [r,a];}
for(const id of ids){const [r,e]=sim([id],5);r.player.hp=40;
 assert(r.active.use(id),id);assert(!r.active.use(id),id+' cooldown');assert(r.active.left(id)>0);
 for(let i=0;i<80;i++)r.active.step(1/60);
 assert(Number.isFinite(r.player.x+r.player.z+r.player.hp+r.active.left(id)),id);
}
{
 const [r,e]=sim(['stealth']);r.active.use('stealth');const x=e.x,z=e.z;const yaw=e.yaw;
 for(let i=0;i<60;i++){r.time+=1/60;r.advanceEnemies(1/60);}
 assert.equal(e.x,x);assert.equal(e.z,z);assert.notEqual(e.yaw,yaw);
 r.active.effects.stealth.left=0;r.active.step(.1);r.advanceEnemies(.1);assert(Math.hypot(e.x-x,e.z-z)>0);
}
{
 const [r]=sim(['shield']);r.active.use('shield');let hp=r.player.hp;r.hurt(20);assert(r.player.hp>hp-20&&r.player.hp<hp);
 const [q]=sim(['invincible']);q.active.use('invincible');hp=q.player.hp;q.hurt(20);assert.equal(q.player.hp,hp);
}
{
 const [r]=sim(['roll','sprint'],1);
 r.active.slots[0].link='sprint';r.active.slots[1].link='roll';assert.deepEqual(r.useActive('roll'),['roll','sprint']);assert(r.active.motion?.roll);assert(r.active.buff('sprint'));assert.deepEqual(r.useActive('sprint'),[]);
 for(let i=0;i<60;i++)r.active.step(1/60);assert(Math.hypot(r.player.x,r.player.z)>2.6);
}
{
 const [r]=sim(['boulder'],1);r.active.use('boulder');assert(r.shots.some(s=>s.kind==='boulder'&&s.pierce>=3));
 const [f]=sim(['boulder'],5);f.ranks.active_boulder=2;f.active.use('boulder');assert(f.shots[0].life>r.shots[0].life&&f.shots[0].size>r.shots[0].size);
}
assert(skillValues('dash',5,2).factor>skillValues('dash',1,0).factor);
console.log('26 skills × 5 ranks, gold/ad escalation, five slots, magnetic pairs, stealth, armor, roll+sprint, boulder scaling, no default spinach passed.');
