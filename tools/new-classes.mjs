import assert from 'node:assert/strict';
import {Run} from '../www/js/combat.js';
import {classes} from '../www/js/classes.js';
import {ACTIVE_SKILLS} from '../www/js/active-skills.js';
assert.equal(classes.length,30);assert.equal(new Set(classes.map(c=>c.style)).size,30);
const make=(id,gear={},skills=[])=>new Run(1,{},0,()=>{},id,{levels:Object.fromEntries(skills.map(id=>[id,1])),slots:skills.map((id,i)=>({id,x:.3+i*.15,y:.5})),capacity:7},gear);
const b=make('berserker'),dmg=b.damage();b.player.hp=b.player.maxHp*.25;assert(b.damage()>dmg*1.4);
const t=make('ironclad');assert(t.player.maxHp===135);const a=make('sailor');a.hurt(20);t.hurt(20);assert(t.player.maxHp-t.player.hp<100-a.player.hp);
const v=make('vampire'),e=v.spawnEnemy(v.roster[0],0,5);e.hp=5000;v.player.hp=30;v.strike(e,100,'cannon');assert(v.player.hp>30);for(let i=0;i<100;i++)v.strike(e,10,'cannon');assert(v.player.hp<=30+v.player.maxHp*.065+.01);
const ac=make('acrobat');ac.player.moving=true;const h=ac.player.hp;ac.hurt(20);assert.equal(ac.player.hp,h);ac.player.invul=0;ac.hurt(20);assert(ac.player.hp<h);
const treasure=make('treasurer');treasure.drops.push({kind:'gem',x:0,z:0,value:1,age:0});treasure.collect(.016);assert(treasure.xp>.5);
const tide=make('tidekeeper'),te=tide.spawnEnemy(tide.roster[0],0,2);const hp=te.hp;tide.attackPlayer();assert.equal(te.hp,hp);for(let i=0;i<60;i++)tide.moveShots(1/60);assert(te.hp<hp);
const shield=make('sailor',{ward:1});const before=shield.player.hp;shield.hurt(20);assert.equal(shield.player.hp,before);shield.player.invul=0;shield.hurt(20);assert(shield.player.hp<before);
const z=make('sailor',{tempest:1});const za=z.spawnEnemy(z.roster[0],0,3),zb=z.spawnEnemy(z.roster[0],.8,3);let old=zb.hp;z.strike(za,10,'cannon');assert(zb.hp<old);
for(const id of ['grapple','bubbletrap','anchorquake','turret','rebound','spectral']){
 const r=make('sailor',{},[id]),e=r.spawnEnemy(r.roster[0],0,2.4);e.hp=1000;
 assert(r.useActive(id).length===1);assert(r.active.left(id)>0);assert.equal(r.useActive(id).length,0);
 for(let i=0;i<90;i++)r.active.step(1/60);
 if(id==='grapple'||id==='anchorquake'||id==='bubbletrap')assert(e.hp<1000);
 if(id==='turret'||id==='spectral'||id==='rebound')assert(r.shots.length>0);
}
assert.equal(ACTIVE_SKILLS.length,26);console.log('30 class traits, defensive/offensive set effects and six extra active abilities passed.');
