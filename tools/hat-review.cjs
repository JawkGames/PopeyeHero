const browser=require('./browser.cjs'),sharp=require('sharp'),fs=require('fs'),assert=require('node:assert/strict');
const output=process.argv[2]||'/tmp/hat-review';
browser(async(p,u)=>{
 await p.goto(u+'/lib/THREE-LICENSE.txt');
 const classes=await p.evaluate(async()=>{
  const T=await import('/lib/three.module.js'),{makeHero}=await import('/js/hero.js'),{classes}=await import('/js/classes.js');
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(320,320);r.setClearColor(0x7899ad);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
  const s=new T.Scene();s.add(new T.HemisphereLight(0xf3f7ff,0xcba78c,1.6));
  for(const [x,y,z,p,c] of [[-3,6,5,3,0xffeee0],[4,2,2,.85,0xc4e8ff],[1,5,-5,3.1,0xfff1d5]]){const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);s.add(l);}
  const hero=await makeHero();s.add(hero);
  const cam=new T.OrthographicCamera(-.92,.92,.92,-.92,.1,60);
  window.renderHat=(style,angle)=>{
   hero.userData.costume(style);hero.rotation.y=0;hero.userData.pose(0,0,false,0,false,false,false);
   cam.position.set(Math.sin(angle)*7,3.1,Math.cos(angle)*7);cam.lookAt(0,3.1,0);r.render(s,cam);
   const hat=hero.getObjectByName('Headwear');hat.geometry.computeBoundingBox();
   return {png:r.domElement.toDataURL('image/png'),box:[...hat.geometry.boundingBox.min.toArray(),...hat.geometry.boundingBox.max.toArray()],vertices:hat.geometry.attributes.position.count};
  };
  return classes.map(c=>[c.style,c.id]);
 });
 fs.mkdirSync(output,{recursive:true});
 const panels=[];
 for(const [style,id] of classes){
  for(const [a,angle] of [[0,0],[1,.95],[2,2.6]]){
   const img=await p.evaluate(([style,angle])=>renderHat(style,angle),[style,angle]);
   assert(img.box.every(Number.isFinite)&&img.vertices>100);
   const b=Buffer.from(img.png.split(',')[1],'base64');fs.writeFileSync(output+'/'+style+'-'+a+'.png',b);
   if(a===0)console.log(id,img.box.map(n=>+n.toFixed(3)));
   panels.push({input:b,left:(style%5)*320,top:(Math.floor(style/5)*3+a)*320});
  }
 }
 await sharp({create:{width:1600,height:2880,channels:3,background:'#7899ad'}}).composite(panels).png().toFile(output+'/all.png');
},320,320);
