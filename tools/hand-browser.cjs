const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('fs');
browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.route('**/js/main.js',async route=>{const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={world,get page(){return page},get run(){return run}};'});});
  await p.goto(u);await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});
  const tap=n=>p.evaluate(n=>document.querySelector('[data-cmd="'+n+'"]').click(),n);
  await tap('shop');await tap('marketWardrobe');
  const info=await p.evaluate(async()=>{
    const T=await import('/lib/three.module.js'),h=test.world.hero;
    const shapes=h.userData.forearms.map(f=>{
      const m=f.userData.skinMesh,g=m.geometry,ps=g.attributes.position,ns=g.attributes.normal,ix=g.index;
      let volume=0,wrong=0;
      const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),nn=new T.Vector3(),n=new T.Vector3();
      for(let i=0;i<ix.count;i+=3){
        a.fromBufferAttribute(ps,ix.getX(i));b.fromBufferAttribute(ps,ix.getX(i+1));c.fromBufferAttribute(ps,ix.getX(i+2));nn.fromBufferAttribute(ns,ix.getX(i));
        volume+=a.dot(n.crossVectors(b,c))/6;
        if(n.crossVectors(b.sub(a),c.sub(a)).dot(nn)<-1e-7)wrong++;
      }
      return {vertices:ps.count,triangles:ix.count/3,volume,wrong,opacity:m.material.opacity,side:m.material.side,skinMeshes:f.children.filter(q=>q.name==='ContinuousForearmFist').length,grip:h.userData.grips.every(g=>g.parent===h.userData.forearms[h.userData.grips.indexOf(g)])};
    });
    return shapes;
  });
  for(const s of info){assert(s.vertices>10000&&s.triangles>20000);assert(s.volume>0.04);assert(s.wrong/s.triangles<.01);assert.equal(s.opacity,1);assert.equal(s.side,0);assert.equal(s.skinMeshes,1);assert(s.grip);}
  console.log(info);
  if(process.env.PREVIEW){
    const preview=await p.evaluate(async()=>{
      const T=await import('/lib/three.module.js'),w=test.world,h=w.hero;
      const r=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});r.setSize(1024,1024);r.setClearColor(0x2c4660);
      const stage=new T.Scene();stage.background=new T.Color(0x2c4660);
      stage.add(new T.HemisphereLight(0xfffaff,0xb7a39d,1.25));
      for(const [x,y,z,power,color] of [[-3,5,6,2.5,0xffe7d0],[3,2,3,.9,0xecf3ff],[3,6,-4,1.4,0xffe2ba]]){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);stage.add(l);}
      const pair=h.userData.forearms.map(f=>f.userData.skinMesh.geometry);
      const m=new T.Mesh(pair[1],h.userData.forearms[1].userData.skinMesh.material);stage.add(m);
      const camera=new T.OrthographicCamera(-.8,.8,.8,-.8,.1,20);
      camera.position.set(1,.0,3);camera.lookAt(0,-.42,0);r.render(stage,camera);
      const a=r.domElement.toDataURL('image/png');camera.position.set(-1,-.3,3);camera.lookAt(0,-.42,0);r.render(stage,camera);
      const b=r.domElement.toDataURL('image/png');r.dispose();return [a,b];
    });
    for(let j=0;j<preview.length;j++)fs.writeFileSync('/tmp/hero-hand-sculpt-'+j+'.png',Buffer.from(preview[j].split(',')[1],'base64'));
    await p.screenshot({path:'/tmp/hero-hand-wardrobe.png',timeout:20000});
  }
  for(let k=0;k<9;k++){await tap('try:'+k);assert.equal(await p.evaluate(()=>test.world.hero.userData.costumeStyle),k);}
  await tap('backShop');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});
  const held=await p.evaluate(()=>{test.run.ranks.dual=1;test.world.tick(.016,test.run);return test.world.guns.map(hand=>hand[test.run.weapon].visible)});
  assert.deepEqual(held,[true,true]);assert.deepEqual(errors,[]);
  console.log('Both hands are closed, opaque indexed sculpts; nine costumes and dual-wield pose passed.');
},430,890)
