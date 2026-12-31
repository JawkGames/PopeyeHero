const browser=require('./browser.cjs'),sharp=require('sharp'),fs=require('fs'),assert=require('node:assert/strict');
const output=process.argv[2]||'/tmp/neck-review';
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(u+'/lib/THREE-LICENSE.txt');
 const classes=await p.evaluate(async()=>{
  const T=await import('/lib/three.module.js'),{makeHero}=await import('/js/hero.js'),{classes}=await import('/js/classes.js');
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(320,320);r.setClearColor(0x7899ad);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
  const s=new T.Scene();s.add(new T.HemisphereLight(0xf3f7ff,0xcba78c,1.6));
  for(const [x,y,z,p,c] of [[-3,6,5,3,0xffeee0],[4,2,2,.85,0xc4e8ff],[1,5,-5,3.1,0xfff1d5]]){const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);s.add(l);}
  const hero=await makeHero();s.add(hero);
  const cam=new T.OrthographicCamera(-.67,.67,.67,-.67,.1,60);
  window.renderNeck=(style,angle,home)=>{
   hero.userData.costume(style);hero.rotation.y=0;hero.userData.pose(0,0,false,0,false,home,false);
   cam.position.set(Math.sin(angle)*7,2.7,Math.cos(angle)*7);cam.lookAt(0,2.47,0);r.render(s,cam);
   return r.domElement.toDataURL('image/png');
  };
  return classes.map(c=>[c.style,c.id]);
 });
 fs.mkdirSync(output,{recursive:true});
 const panels=[],width=240;
 for(const [style,id] of classes){
  if(process.env.STYLE!==undefined&&style!==+process.env.STYLE)continue;
  for(const [a,angle,home] of [[0,0,false],[1,.85,false],[2,2.6,false],[3,.15,true]]){
   const img=await p.evaluate(([style,angle,home])=>renderNeck(style,angle,home),[style,angle,home]);
   const b=Buffer.from(img.split(',')[1],'base64');fs.writeFileSync(output+'/'+style+'-'+a+'.png',b);
   panels.push({input:await sharp(b).resize(width,width).png().toBuffer(),left:(style%5)*width,top:(Math.floor(style/5)*4+a)*width});
  }
 }
 await sharp({create:{width:5*width,height:12*width,channels:3,background:'#7899ad'}}).composite(panels).png().toFile(output+'/all.png');
 assert.deepEqual(errors,[]);console.log('Neck review rendered',panels.length,'poses');
},320,320);
