// Original glossy three-dimensional skill icon set, rendered from the game's
// own clay sculpt helpers in a single asset-studio batch. True alpha.
const browser=require('./browser.cjs'),sharp=require('sharp');
browser(async(p,u)=>{
 await p.goto(u+'/lib/THREE-LICENSE.txt');
 const keys=await p.evaluate(async()=>{
  const T=await import('/lib/three.module.js'),{group,part,ball,drum,ring,cord,anchor}=await import('/js/hero.js'),{ACTIVE_SKILLS}=await import('/js/active-skills.js');
  const scene=new T.Scene(),r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),camera=new T.OrthographicCamera(-1,1,1,-1,.1,50);
  r.setClearColor(0,0);r.setSize(640,640);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.17;r.outputColorSpace=T.SRGBColorSpace;
  scene.add(new T.HemisphereLight(0xf8fbff,0xd6bfa0,1.65));
  for(const [x,y,z,intensity,col] of [[-4,6,6,3.0,0xffeddb],[4,2,3,1,0xc4e9ff],[1,5,-5,2.1,0xffe2ad]]){const l=new T.DirectionalLight(col,intensity);l.position.set(x,y,z);scene.add(l);}
  let base=group(scene);const navy=0x193654,gold=0xffbb35,white=0xfff6df,red=0xf83c35,blue=0x1589d8,cyan=0x62def5,green=0x45c63a,wood=0x9c582b,purple=0x8a61d5,gray=0x737e8e,pi=Math.PI;
  function shape(g,col,pts,depth=.17,bevel=.049){
    const sh=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    return part(g,new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSegments:4,bevelThickness:bevel,bevelSize:bevel,curveSegments:12}),col,0,0,-depth*.5);
  }
  const bolt=(g,c=gold)=>shape(g,c,[[-.04,.82],[-.55,-.06],[-.11,-.04],[-.35,-.84],[.58,.18],[.10,.15],[.31,.82]]);
  const cross=(g,c=red)=>shape(g,c,[[-.16,.54],[.16,.54],[.16,.16],[.54,.16],[.54,-.16],[.16,-.16],[.16,-.54],[-.16,-.54],[-.16,-.16],[-.54,-.16],[-.54,.16],[-.16,.16]]);
  function star(g,c=gold,r=.65){return shape(g,c,Array.from({length:10},(_,i)=>[Math.sin(i*pi/5)*r*(i%2?.48:1),Math.cos(i*pi/5)*r*(i%2?.48:1)]));}
  function shield(g,c,edge){shape(g,edge,[[-.66,.57],[0,.79],[.66,.57],[.57,-.08],[.31,-.49],[0,-.72],[-.31,-.49],[-.57,-.08]],.17,.09);const i=group(g,0,0,.16);i.scale.set(.8,.8,.65);shape(i,c,[[-.66,.57],[0,.79],[.66,.57],[.57,-.08],[.31,-.49],[0,-.72],[-.31,-.49],[-.57,-.08]],.17,.07);}
  function arrow(g,col){return shape(g,col,[[-.77,.19],[.19,.19],[.19,.43],[.77,0],[.19,-.43],[.19,-.19],[-.77,-.19]],.19,.06);}
  function boot(g,col){
    ball(g,navy,-.08,-.28,.0,.52,.15,.26,24);ball(g,col,-.08,-.10,.0,.50,.22,.26,24);
    ball(g,col,-.30,.17,0,.24,.43,.25,24);ring(g,gold,-.28,.43,0,.22,.048).rotation.x=pi/2;
    for(let i=0;i<2;i++)cord(g,white,.035,[-.19,.05+i*.1,.19],[.09,.03+i*.1,.20]);
  }
  function clock(g,c=cyan){ring(g,gold,0,0,0,.66,.13);const disk=drum(g,c,0,0,0,.61,.61,.20,48);disk.rotation.x=pi/2;
    for(let i=0;i<12;i++){let a=i*pi/6;ball(g,white,Math.sin(a)*.49,Math.cos(a)*.49,.13,.035);}
    cord(g,navy,.045,[0,.32,.16],[0,0,.16],[.30,-.13,.16]);ball(g,gold,0,0,.20,.07);
  }
  function flame(g,col=red){shape(g,col,[[-.47,-.53],[-.59,-.04],[-.35,.30],[-.20,.12],[0,.83],[.24,.36],[.36,.55],[.54,.09],[.50,-.38],[.16,-.68],[-.24,-.69]],.20,.08);const inner=group(g,.04,-.12,.18);inner.scale.set(.50,.57,.5);shape(inner,gold,[[-.47,-.53],[-.35,.13],[-.06,.63],[.21,.15],[.42,-.27],[.20,-.57],[-.16,-.65]],.14,.07);}
  function can(g){drum(g,green,0,-.08,0,.46,.43,.86,32);ring(g,white,0,.35,0,.45,.052).rotation.x=pi/2;ring(g,gold,0,-.49,0,.43,.05).rotation.x=pi/2;ball(g,0x1c733b,0,.35,0,.4,.06,.36);
    for(let i=0;i<5;i++)ball(g,i%2?0x70e64f:0x42b747,Math.sin(i*2.4)*.22,.54+.1*Math.cos(i),Math.cos(i*2.4)*.17,.16,.33,.10,.28*Math.sin(i*2.4));const a=group(g,0,-.05,.45);a.scale.setScalar(.23);anchor(a,white);}
  function wave(g,c=blue){for(let i=0;i<3;i++){cord(g,i===2?white:c,.12-i*.018,[-.73,-.25+i*.16,0],[-.38,-.02+i*.12,.07],[-.03,.39+i*.05,.11],[.34,.31+i*.08,.08],[.59,-.06+i*.15,0]);}
    for(let i=0;i<4;i++)ball(g,cyan,.34+i*.12,.44-.11*i,.03,.07);}
  function snow(g){for(let i=0;i<6;i++){let a=i*pi/3;const h=group(g);h.rotation.z=a;cord(h,cyan,.07,[0,0,.05],[0,.67,.05]);for(let k of[-1,1])cord(h,white,.044,[0,.39,.06],[k*.18,.56,.06]);}part(g,new T.OctahedronGeometry(.22),0x399fe5,0,0,.12);}
  function sphere(g,c,r=.55){ball(g,c,0,0,0,r,r,r,32);ball(g,white,-.22*r,.34*r,.83*r,.12*r,.21*r,.08*r);}
  window.renderActive=id=>{
    base.clear();const g=group(base);g.rotation.set(.13,-.22,-.04);
    if(id==='dash'||id==='sprint'){boot(g,id==='dash'?blue:0x3bbd76);for(let i=0;i<3;i++)cord(g,i%2?white:gold,.044,[-.94,-.48+i*.24,.06],[-.52,-.48+i*.24,.06]);if(id==='dash'){const h=group(g,.47,.33,.12);h.scale.setScalar(.54);arrow(h,gold);}else for(let i=0;i<3;i++)ball(g,white,.01+i*.16,.35+i*.12,-.07,.17,.075,.09,.4);}
    else if(id==='roll'){ring(g,gold,0,0,0,.60,.13);sphere(g,blue,.43);const h=group(g,0,.22,.28);h.scale.setScalar(.56);boot(h,white);const a=group(g,.48,.48,.12);a.rotation.z=-.86;a.scale.setScalar(.50);arrow(a,gold);}
    else if(id==='spinach')can(g);
    else if(id==='stealth'){ball(g,navy,0,.18,0,.48,.55,.25);shape(g,purple,[[-.54,.31],[0,.78],[.54,.31],[.38,-.55],[0,-.76],[-.38,-.55]],.18,.08);ball(g,navy,0,.21,.20,.27,.23,.08);for(let s of[-1,1])ball(g,cyan,s*.11,.23,.27,.055,.035,.027);cord(g,cyan,.045,[-.71,-.45,-.04],[-.37,-.53,-.04],[.21,-.39,-.04],[.72,-.45,-.04]);}
    else if(id==='shield'){shield(g,cyan,blue);const a=group(g,0,0,.28);a.scale.setScalar(.45);anchor(a,white);}
    else if(id==='invincible'){shield(g,gold,0x8a552d);const a=group(g,0,0,.28);star(a,white,.49);}
    else if(id==='rage'){flame(g,red);const h=group(g,.03,-.04,.30);h.scale.setScalar(.45);for(let i=0;i<4;i++)ball(h,0xffb084,(i-1.5)*.20,.24,0,.16,.24,.18);ball(h,0xf19567,0,-.13,0,.44,.30,.26);}
    else if(id==='wave')wave(g);
    else if(id==='whirl'){const a=group(g,0,0,.15);a.scale.setScalar(.58);anchor(a,gold);ring(g,blue,0,0,0,.69,.10,0);for(let j=0;j<3;j++){const h=group(g,Math.sin(j*pi*2/3)*.70,Math.cos(j*pi*2/3)*.70,.08);h.rotation.z=-j*pi*2/3;h.scale.setScalar(.32);arrow(h,cyan);}}
    else if(id==='heal'){ring(g,white,0,0,0,.65,.18);for(let i=0;i<4;i++){const a=i*pi/2;ball(g,red,Math.sin(a)*.65,Math.cos(a)*.65,0,.21,.21,.16);}const h=group(g,0,0,.14);h.scale.setScalar(.65);cross(h,red);}
    else if(id==='freeze')snow(g);
    else if(id==='lightning'){bolt(g);for(let s of[-1,1]){const h=group(g,s*.53,-.26*s,.08);h.scale.setScalar(.31);bolt(h,white);}}
    else if(id==='firetrail'){flame(g);for(let i=0;i<3;i++){const h=group(g,-.54-i*.12,-.22+i*.21,-.05);h.scale.setScalar(.30-i*.045);flame(h,0xef7331);}}
    else if(id==='poison'){ball(g,0x27694d,0,-.25,0,.53,.43,.32);ball(g,green,0,-.04,.02,.48,.34,.30);drum(g,0x2e8860,0,.31,0,.18,.19,.35,24);ring(g,gold,0,.46,0,.19,.045).rotation.x=pi/2;ball(g,wood,0,.58,0,.19,.11,.17);for(let i=0;i<4;i++)ball(g,0xadf770,.26*Math.sin(i*1.6),.73+i*.10,.08,.065);}
    else if(id==='decoy'){drum(g,wood,0,-.56,0,.29,.40,.19);drum(g,wood,0,-.05,0,.08,.08,.94);ball(g,navy,0,-.03,.03,.31,.38,.20);ball(g,0xf1aa7d,0,.48,0,.30,.29,.27);drum(g,white,0,.74,0,.35,.32,.18);ball(g,white,0,.81,0,.34,.10,.29);cord(g,wood,.10,[-.62,.10,0],[.62,.10,0]);}
    else if(id==='mine'){sphere(g,gray,.54);for(let i=0;i<8;i++){let a=i*pi/4;const h=group(g,Math.sin(a)*.53,Math.cos(a)*.53,0);h.rotation.z=-a;drum(h,navy,0,.07,0,.065,.12,.21,16);ball(h,gold,0,.20,0,.068);}ball(g,red,0,.08,.53,.15,.15,.09);ring(g,gold,0,.08,.57,.15,.03);}
    else if(id==='boulder'){part(g,new T.DodecahedronGeometry(.68,1),gray);for(let i=0;i<4;i++)part(g,new T.IcosahedronGeometry(.26,0),i%2?0xa7977a:0x5b6474,(i-1.5)*.25,.23*Math.sin(i*2),.42);for(let j=0;j<3;j++)cord(g,white,.039,[-.93,-.43+j*.25,-.08],[-.61,-.43+j*.25,-.08]);}
    else if(id==='magnet'){cord(g,red,.20,[-.43,.42,0],[-.43,-.18,0],[-.27,-.46,0],[.27,-.46,0],[.43,-.18,0],[.43,.42,0]);for(let s of[-1,1])ball(g,white,s*.43,.45,0,.20,.14,.19);for(let i=0;i<3;i++){let h=group(g,0,.53+i*.17,0);h.scale.setScalar(.32-i*.04);part(h,new T.OctahedronGeometry(.40),green);}}
    else if(id==='time'){clock(g,purple);const h=group(g,.39,-.38,.23);h.scale.setScalar(.29);anchor(h,gold);}
    else if(id==='harbor-market'){
      const roof=shape(g,0xc47d3c,[[-.82,.31],[0,.91],[.82,.31]],.46,.06);
      const block=(col,x,y,z,w,h,d)=>part(g,new T.BoxGeometry(w,h,d),col,x,y,z);
      block(wood,0,-.20,0,1.32,1.02,.50);block(0xffe0a1,0,-.13,.28,1.18,.87,.06);
      block(navy,0,-.22,.36,.64,.60,.08);block(wood,0,-.62,.35,1.57,.17,.64);
      for(let i=0;i<6;i++)block(i%2?red:white,(i-2.5)*.22,.31,.51,.21,.23,.47).rotation.x=-.22;
      const a=group(g,0,.56,.37);a.scale.setScalar(.24);anchor(a,white);
      for(let s of[-1,1]){block(wood,s*.74,-.49,.34,.31,.30,.31);block(gold,s*.74,-.36,.50,.025,.025,.014);}
      ball(g,green,.34,-.38,.53,.12,.10,.10);ball(g,gold,-.34,-.38,.53,.12,.10,.10);
    }
    const b=new T.Box3().setFromObject(g,true),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
    camera.position.set(center.x,center.y,10);camera.zoom=1.78/Math.max(size.x,size.y);camera.updateProjectionMatrix();r.render(scene,camera);
    return r.domElement.toDataURL();
  };
  return ACTIVE_SKILLS.map(s=>s.id).concat('harbor-market');
 });
 for(const id of keys){
   const bytes=Buffer.from((await p.evaluate(id=>renderActive(id),id)).split(',')[1],'base64');
   await sharp(bytes).resize(512,512).webp({quality:92,alphaQuality:100}).toFile('www/art/'+(id==='harbor-market'?id:'active-'+id)+'.webp');
 }
 console.log('21 original 3D alpha icons rendered');
},640,640)
