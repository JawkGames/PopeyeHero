const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.route('**/js/main.js',async route=>{const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={world,get run(){return run},get page(){return page}};'})});
 const tap=n=>p.evaluate(n=>{const b=document.querySelector('[data-cmd="'+n+'"]');if(!b||b.disabled)throw Error(n);b.click();},n);
 await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 await tap('start');await p.waitForFunction(()=>test.page==='map');await tap('start');await p.waitForFunction(()=>test.page==='play',null,{timeout:90000});
 await tap('pause');
 const result=await p.evaluate(async()=>{
  const {run:r,world:w}=test,{BOSS_ORDER}=await import('/js/bosses.js');
  const normal=r.spawnEnemy(9,0,6);r.enemies=[normal];r.shots=[];r.warnings=[];normal.cd=0;normal.specialCd=100;
  let markers=0;const warning=w.fx.warning.bind(w.fx);w.fx.warning=(...args)=>{markers++;return warning(...args)};
  r.player.x=0;r.player.z=0;r.advanceEnemies(.016);w.tick(.016,r);
  const ordinary={projectiles:r.shots.length,mesh:w.ordnance.count,markers,wind:normal.wind,tell:normal.tell};
  r.shots=[];r.warnings=[];r.enemies=[];markers=0;
  const boss=r.spawnEnemy(BOSS_ORDER[0],0,6,true);r.boss=boss;r.windUp(boss,'beam',.63);r.advanceEnemies(.1);w.tick(.016,r);
  return {ordinary,special:{markers,wind:boss.wind,line:r.warnings.some(v=>v.length>0),projectiles:r.shots.length}};
 });
 assert(result.ordinary.projectiles>0&&result.ordinary.mesh>0);
 assert.equal(result.ordinary.markers,0);assert.equal(result.ordinary.wind,0);assert.equal(result.ordinary.tell,0);
 assert(result.special.markers>0&&result.special.wind>0&&result.special.line);
 assert.deepEqual(errors,[]);console.log('Actual WebGL battle: ordinary travelling projectiles visible without red warning; beam warning preserved',result);
},430,890).catch(e=>{console.error(e);process.exitCode=1});
