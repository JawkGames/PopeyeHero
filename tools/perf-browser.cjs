const browser=require('./browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const width=+(process.env.WIDTH||2048),height=+(process.env.HEIGHT||1080),frames=+(process.env.FRAMES||8);
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:18000,cleared:23,tutorial:false,sound:2,graphicsTier:0})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.perfTest={world,save,actions,Run,get page(){return page},freeze:()=>{pausedApp=true}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.perfTest?.page==='home',null,{timeout:90000});
 const results=await p.evaluate(async({frames})=>{
  const {world:w,actions,Run,freeze}=perfTest;freeze();const gl=w.r.getContext(),T=await import('/lib/three.module.js');
  const tally=()=>({calls:w.r.info.render.calls,triangles:w.r.info.render.triangles,geometries:w.r.info.memory.geometries,textures:w.r.info.memory.textures,programs:w.r.info.programs.length});
  const measure=(label,run=null)=>{
    for(let j=0;j<3;j++){w.tick(1/30,run);gl.finish();}
    const metrics=[],cpu=[];for(let j=0;j<frames;j++){let t=performance.now();w.tick(1/30,run);cpu.push(performance.now()-t);gl.finish();metrics.push(performance.now()-t);}
    const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];return {label,...tally(),cpuMs:median(cpu),syncMs:median(metrics),frameMs:metrics.map(n=>+n.toFixed(1))};
  };
  const out=[measure('home')];
  const t=performance.now();actions.stage(24);gl.finish();const mapLoad=performance.now()-t;
  out.push({...measure('map24'),coldMs:mapLoad});
  w.voyage.dock(3);out.push(measure('map24-idle'));
  const begin=performance.now();w.show('home',20);w.show('map',20,4,0,3);gl.finish();out.push({...tally(),label:'map-return',coldMs:performance.now()-begin});
  const r=new Run(24,{},0,()=>{},'sailor',{},null);r.player.invul=100000;r.player.hp=r.player.maxHp=10000;r.ranks.dual=1;r.ranks.firebrand=1;r.ranks.frostbite=1;r.ranks.ricochet=2;
  w.show('play',20,0,0);for(let i=0;i<112;i++){const e=r.spawnEnemy(r.roster[i%r.roster.length],((i%14)-6.5)*1.1,Math.floor(i/14)*1.3-4.5);e.age=1;e.hp=e.maxHp=10000;}
  for(let i=0;i<720;i++)r.shot({x:(i%24-12)*.65,z:(Math.floor(i/24)-15)*.65},'cannon',i*.35,8,1,.13,{life:10,enemy:i%3===0,sourceSpecies:48});
  for(let i=0;i<160;i++)r.drop({x:(i%20-10)*.8,z:(Math.floor(i/20)-4)*1.2},'gem',i%9===0?10:1);
  out.push(measure('battle-dense',r));
  return {viewport:[innerWidth,innerHeight],pixelRatio:w.r.getPixelRatio(),results:out,renderer:gl.getParameter(gl.RENDERER)};
 },{frames});
 assert.deepEqual(errors,[]);console.log(JSON.stringify(results,null,2));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(results,null,2));
},width,height).catch(e=>{console.error(e);process.exitCode=1});
