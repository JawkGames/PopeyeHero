const browser=require('./browser.cjs'),assert=require('node:assert/strict');
async function test(w,h){
 await browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.route('**/js/main.js',async route=>{const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={world,get run(){return run},get page(){return page},get panel(){return panel},offers,upgrades};'})});
  const tap=n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el||el.disabled)throw Error(n);el.click();},n);
  await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
  await tap('start');await p.waitForFunction(()=>test.page==='map');await tap('start');await p.waitForFunction(()=>test.run&&test.page==='play',null,{timeout:90000});
  for(const rank of [1,2]){
   await p.evaluate(rank=>{const r=test.run;r.ranks.seek=rank-1;r.offers=[{...test.upgrades.find(x=>x.id==='seek'),rank}];r.draftPicks=1;r.draftBonus=false;test.offers()},rank);
   const card=p.locator('[data-cmd="choose:0"]');await card.waitFor({state:'visible'});
   const t=await card.textContent();assert(t.includes(rank+'/2'));assert(rank===1?t.includes('düz ilerler'):t.includes('bir kez daha'));assert(!t.includes('çevik'));
   await tap('choose:0');await p.waitForFunction(()=>test.panel==='');
   await tap('pause');await tap('pauseSkill:seek');
   const info=await p.locator('#pauseSkillDetail').textContent();assert(info.includes('Rütbe '+rank+'/2'));assert(rank===1?info.includes('düz ilerler'):info.includes('bir kez daha'));
   await tap('pauseSkill:seek');await tap('close');
  }
  assert.deepEqual(errors,[]); console.log(w+'x'+h+' draft and pause: both rank-specific descriptions confirmed');
 },w,h);
}
(async()=>{await test(430,890);await test(844,390)})().catch(e=>{console.error(e);process.exitCode=1});
