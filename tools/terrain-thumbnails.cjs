const browser=require('./browser.cjs'),fs=require('node:fs'),cp=require('node:child_process');
browser(async(p,u)=>{
 await p.goto(u+'/lib/THREE-LICENSE.txt');
 await p.evaluate(async()=>{
  const T=await import('/lib/three.module.js'),{makeIsland,islands}=await import('/js/islands.js');
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(288,288,false);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-13,13,13,-13,.1,100);
  camera.position.set(11,22,22);camera.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(0xfff3db,0x9fb9db,1.45));
  const sunlight=new T.DirectionalLight(0xffe6c8,2.2);sunlight.position.set(-8,16,9);scene.add(sunlight);
  window.previewTerrain=i=>{const island=makeIsland(i,0,false);scene.background=new T.Color(islands[i].sea);scene.add(island);renderer.render(scene,camera);
   const data=renderer.domElement.toDataURL('image/png').split(',')[1];scene.remove(island);const materials=new Set();island.traverse(m=>{m.geometry?.dispose();if(m.material)materials.add(m.material)});materials.forEach(m=>m.dispose());return data;};
 });
 for(let i=0;i<30;i++){
  if(fs.existsSync('www/art/land'+i+'.webp'))continue;
  const d=await p.evaluate(i=>window.previewTerrain(i),i);const tmp='/tmp/hero-land-'+i+'.png';
  fs.writeFileSync(tmp,Buffer.from(d,'base64'));
  cp.execFileSync('python',['-c','from PIL import Image; import sys; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=88,method=4)',tmp,'www/art/land'+i+'.webp']);
  console.log('Terrain preview',i,fs.statSync('www/art/land'+i+'.webp').size);
 }
},288,288).catch(e=>{console.error(e);process.exitCode=1});
