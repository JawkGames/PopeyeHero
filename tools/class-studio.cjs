// Render the actual in-game character/weapon sculpts for the costume picker.
// Output: individually cropped alpha PNG/WebP, no external artwork.
const browser=require('./browser.cjs'),sharp=require('sharp'),fs=require('fs');
browser(async(p,u)=>{
  await p.goto(u+'/lib/THREE-LICENSE.txt');
  const names=await p.evaluate(async()=>{
    const T=await import('/lib/three.module.js'),{makeHero,group}=await import('/js/hero.js'),{launcher}=await import('/js/gear.js'),{classes}=await import('/js/classes.js');
    const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(768,768);
    r.setClearColor(0,0);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
    const s=new T.Scene(),c=new T.OrthographicCamera(-2.6,2.6,2.6,-2.6,.1,60);
    s.add(new T.HemisphereLight(0xf3f7ff,0xcba78c,1.6));
    for(const [x,y,z,intensity,col] of [[-3,6,5,3.0,0xffeee0],[4,2,2,.85,0xc4e8ff],[1,5,-5,3.1,0xfff1d5]]) {
      const light=new T.DirectionalLight(col,intensity);light.position.set(x,y,z);s.add(light);
    }
    const hero=await makeHero();s.add(hero);
    const guns=Array.from({length:10},(_,i)=>{const g=launcher(i);hero.userData.grips[1].add(g);g.visible=false;return g;});
    window.renderClass=(id)=>{
      const cls=classes.find(c=>c.id===id);hero.visible=true;hero.userData.costume(cls.style);
      hero.rotation.y=-.25;hero.userData.pose(.2,0,false,0,false,false,true);
      guns.forEach((g,i)=>g.visible=i===(cls.weapon??0));
      c.position.set(5,3.2,10);c.lookAt(0,1.88,0);c.zoom=1.19;c.updateProjectionMatrix();r.render(s,c);return r.domElement.toDataURL('image/png');
    };
    window.renderWeapon=(i)=>{
      hero.visible=false; const g=launcher(i);s.add(g);g.rotation.set(-.2,-.8,.10);
      c.position.set(2.7,1.8,5.7);c.lookAt(0,.20,.35);c.zoom=3.0;c.updateProjectionMatrix();r.render(s,c);const out=r.domElement.toDataURL('image/png');s.remove(g);return out;
    };
    return classes.map(c=>c.id)
  });
  for(const name of names){
    const png=await p.evaluate(n=>renderClass(n),name);
    await sharp(Buffer.from(png.split(',')[1],'base64')).trim({background:'#00000000',threshold:2}).resize(512,512,{fit:'contain',background:'#00000000'}).webp({quality:94,alphaQuality:100}).toFile('www/art/class-'+name+'.webp');
  }
  for(const [i,name] of [[6,'scatter'],[7,'rapid'],[8,'thunder'],[9,'inferno']]){
    const png=await p.evaluate(i=>renderWeapon(i),i);
    await sharp(Buffer.from(png.split(',')[1],'base64')).trim({background:'#00000000',threshold:2}).resize(512,512,{fit:'contain',background:'#00000000'}).webp({quality:94,alphaQuality:100}).toFile('www/art/'+name+'.webp');
  }
  console.log('All 9 class previews and 4 weapons rendered.');
},768,768)
