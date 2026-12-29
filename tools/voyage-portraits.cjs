const browser=require('./browser.cjs'),sharp=require('sharp');
browser(async(p,u)=>{
 await p.goto(u+'/lib/THREE-LICENSE.txt');
 await p.evaluate(async()=>{
  const T=await import('/lib/three.module.js'),{makeEnemy}=await import('/js/creatures.js');
  const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(384,384,false);r.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,60);
  scene.add(new T.HemisphereLight(0xfffaff,0xffd6c7,1.5));
  for(const [x,y,z,intensity,col] of [[-3,5,4,2.25,0xffedd6],[2,2,3,.75,0xc5edff],[3,4,-4,2.8,0xffdab5]]){const l=new T.DirectionalLight(col,intensity);l.position.set(x,y,z);scene.add(l);}
  window.portrait=i=>{
   const enemy=makeEnemy(i);scene.add(enemy);enemy.userData.animate(.35,false);enemy.rotation.y=-.22;
   const box=new T.Box3().setFromObject(enemy),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
   const radius=Math.max(size.x,size.y,size.z*.75)*.66;camera.left=-radius;camera.right=radius;camera.top=radius;camera.bottom=-radius;
   camera.position.set(center.x+3.2,center.y+2.1,center.z+6);camera.lookAt(center);camera.updateProjectionMatrix();
   r.render(scene,camera);const d=r.domElement.toDataURL('image/png');scene.remove(enemy);return d.split(',')[1];
  };
 });
 for(let i=Number(process.argv[2]||75);i<Number(process.argv[3]||88);i++){
  const data=await p.evaluate(i=>window.portrait(i),i);
  await sharp(Buffer.from(data,'base64')).webp({quality:91,alphaQuality:100}).toFile('www/art/mob'+i+'.webp');
  const {channels}=await sharp('www/art/mob'+i+'.webp').metadata();if(channels!==4)throw Error('alpha missing '+i);
  console.log('3D portrait',i);
 }
},384,384)
