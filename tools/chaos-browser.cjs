// Test the actual web UI and live scene with a fully equipped build and dense wave.
const browser = require('./browser.cjs'), assert=require('node:assert/strict');
browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.route('**/js/main.js',async route=>{
    const res=await route.fetch();
    await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={get run(){return run},world,save,get panel(){return panel},get page(){return page}};'});
  });
  await p.goto(u);await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});
  const tap=n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el)throw Error(n);el.click();},n);
  await tap('map'); await tap('stage:3'); await tap('latest'); await tap('start');
  await p.waitForFunction(()=>test.run&&test.page==='play');
  const result=await p.evaluate(async()=>{
    const {world:w,run:r}=test;
    const T=await import('/lib/three.module.js');
    r.ranks.dual=1;r.ranks.double=2;r.ranks.fan=2;r.ranks.burstfire=2;r.ranks.firebrand=2;r.ranks.frostbite=2;r.ranks.stormshot=2;r.ranks.venom=2;
    r.ranks.splash=1;r.ranks.evolve=1;
    r.player.x=0;r.player.z=0;r.player.yaw=0;
    r.enemies.length=0;r.shots.length=0;
    // Active enemies across the visible and off-screen ring.
    for(let i=0;i<85;i++){
      const a=i*2.39996,d=3+(i%16)*0.68;
      const e=r.spawnEnemy(r.roster[i%r.roster.length],Math.sin(a)*d,Math.cos(a)*d);e.age=1;
    }
    r.player.firing=r.player.firingRight=r.player.firingLeft=0.13;
    r.fireVolley({x:0,z:10});
    w.hero.rotation.y=0;
    w.tick(.016,r);
    const gunPositions=w.guns.map(hand=>hand[r.weapon].userData.muzzle.getWorldPosition(new T.Vector3()).toArray());
    const mountPositions=w.hero.userData.grips.map(g=>g.getWorldPosition(new T.Vector3()).toArray());
    const zoom1=w.cam.right-w.cam.left;
    w.tick(.016,r);const zoom2=w.cam.right-w.cam.left;
    const fusion=w.play.children.filter(o=>o.name.startsWith('fusion-'));
    const masks=fusion.map(o=>({name:o.name,vertices:o.geometry.attributes.position.count,colors:o.geometry.attributes.color.count,count:o.count}));
    return {masks,arena:w.land.userData.arenaScale,gunPositions,mountPositions,zoom1,zoom2,visible:w.guns.map(hand=>hand[r.weapon].visible),actors:w.actors.size,render:w.r.info.render,shots:r.shots.length};
  });
  console.log(JSON.stringify(result,null,2));
  assert.equal(result.masks.length,15);assert(result.masks.every(v=>v.vertices>0&&v.colors===v.vertices));assert(result.masks.find(v=>v.name==='fusion-15').count>0);assert.deepEqual(result.visible,[true,true]);assert(result.gunPositions[0][0]<0&&result.gunPositions[1][0]>0);
  assert(result.gunPositions.every(g=>g[2]>0.6));
  assert.equal(result.zoom1,result.zoom2);assert(result.actors>35);assert(result.shots>=10);
  if(process.env.PREVIEWS)await p.screenshot({path:'/tmp/hero-chaos-'+process.argv[2]+'.png'});
  if(process.env.PREVIEWS){
    const capture=await p.evaluate(async()=>{const T=await import('/lib/three.module.js'),w=test.world,h=w.hero;const c=new T.OrthographicCamera(-2.1,2.1,2.1,-2.1,.1,50);const keep=w.play.visible;w.play.visible=false;c.position.set(h.position.x+2.6,3.55,h.position.z+5);c.lookAt(h.position.x,1,h.position.z);w.r.render(w.scene,c);const url=w.r.domElement.toDataURL();w.play.visible=keep;return url;});
    require('node:fs').writeFileSync('/tmp/hero-hands-'+process.argv[2]+'.png',Buffer.from(capture.split(',')[1],'base64'));
  }
  await p.evaluate(()=>{test.run.player.x=18;test.run.player.z=5;test.world.tick(.016,test.run);});
  if(process.env.PREVIEWS)await p.screenshot({path:'/tmp/hero-shore-'+process.argv[2]+'.png'});
  assert.deepEqual(errors,[]);
  console.log('Real browser: dense wave, stable camera, separate held weapons and all resources passed.');
},Number(process.argv[2]||430),Number(process.argv[3]||890));
