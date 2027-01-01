import {expansion,newHeadwear,newRegalia,newSleeveDetails,portraitRefinements,portraitBootDetails} from './costume-expansion.js';
import {Sculpt,pi,tau,sin,cos,abs,mix,sample,clamp,sides,gold,brass,steel,cream,leather,sole} from './sculpt.js';
import {headwear,insignia} from './regalia.js';

const navy=0x1c2340,gunmetal=0x454459,ivory=0xfff9ef;
const fabrics=[
 // shirt, trousers, trim, sleeve, boot, headwear
 [0x191c2c,0x34598e,0xb92037,0xeee1d6,0x342931,ivory],
 [0x28515a,0x394630,0xb89465,0xe0cfb7,0x4c3025,0x53583a],
 [0x344265,0xb74a1e,0xd87435,0x526488,0x50332c,0xf39a21],
 [0x305f62,0x254b50,0xbd9865,0xd8c6ab,0x4a372d,0x244b57],
 [0x781729,0x2b2026,gold,0x8a1e30,0x44242a,0x261c26],
 [0x2c5692,0x26344d,0xffe3bb,0xffe3bb,0x54392e,0x264778],
 [0x252e60,0x242950,gold,steel,0x273052,0x354784],
 [0x891929,0x721b27,gold,0x881323,0x282034,0xac2022],
 [0x693997,0x573383,0x2bebff,steel,0x54327f,0x7145a5],
 [0xbf501e,0x54322b,0xa66a43,0x6d3922,0x50291d,ivory],
 [0x211c2d,0x211c30,0x99132c,0x970e24,0x241826,0x211c30],
 [0x4b576c,0x1d2948,gold,steel,0x384563,0x526074],
 [0x115548,0x54512b,0xf0cc80,0xe6cda7,0x63331c,ivory],
 [0x522379,0x527cb2,0x74cce2,0x6b3082,0x512675,0x612780],
 [0x09677a,0xf3ddbb,0xffd66f,0x1493a4,0x183348,0x088291]
];
const row=(y,w,d=w,z=0,x=0,l=1)=>[y,w,d,z,x,l];
function piping(b,c,r,y,w,d,z=0,tilt=0){
  b.line(c,r,Array.from({length:37},(_,i)=>{let a=i*tau/36;return [w*sin(a),y+tilt*sin(a),z+d*cos(a)]}),{axis:[0,1,0],steps:36});
}
function buckle(b,x,y,z,w=.139,h=.109,c=gold){
  b.patch(sole,[[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]],.019,c,.025);
  b.line(c,.012,[[x-.018,y,z+.03],[x+.046,y,z+.033],[x+w,y,z+.027]]);
}
function boot(b,id,s,[shirt,pants,trim,cuff,shoe],design){
  const tall=![0,2,8].includes(id),acro=id===13,frost=[5,9].includes(id);
  const h=tall?-.79:-1.12;
  const offset=([x,y,z,l])=>[x+s*(z*.205+.006),y,z,l];
  // A continuous last from heel counter to toe box with a raised welt,
  // narrower instep and inset outsole. Same pivot as the trouser leg.
  b.loft(sole,[row(-1.509,.204,.349,.091),row(-1.504,.262,.393,.094),row(-1.486,.269,.404,.095),
    row(-1.435,.269,.404,.095),row(-1.42,.256,.388,.095)],{shape:.74,warp:offset});
  b.loft(acro?cream:id===8?steel:id===6||id===11?gold:0x79543a,
    [row(-1.445,.269,.406,.095),row(-1.431,.275,.408,.095),row(-1.407,.268,.401,.095),row(-1.402,.249,.392,.095)],{shape:.74,warp:offset});
  b.loft(shoe,[row(-1.425,.255,.389,.096),row(-1.365,.257,.401,.103),row(-1.29,.252,.373,.095),
    row(-1.237,.219,.315,.047),row(-1.17,.181,.211,-.02),row(-1.082,.18,.187,-.025),
    row(tall?h-.11:-1.056,tall ? .212:.186,.195,-.022),row(tall?h:-1.03,.209,.198,-.015),row(tall?h+.028:-1.018,.159,.16,-.01)],
    {shape:.86,finish:.37,grain:.63,warp:offset});
  // Toe cap follows the last. Two rows of stitches follow the welt.
  const seam=[];
  for(let i=0;i<=32;i++){
    const a=(i-16)*.078;
    const [x,y,z]=offset([.229*sin(a),-1.247-.158*sin(a)**2,.049+.294*cos(a)+.037*sin(a)**2,1]);
    seam.push([x,y,z]);
  }
  b.line(acro?cream:[11,6].includes(id)?gold:sole,.008,seam,{steps:32,n:5});
  if(tall){
    const edge=frost?0xc5976d:id===13?cream:[3,6,10,11,14].includes(id)?gold:shoe;
    b.loft(shoe,[row(h-.135,.214,.204,-.016),row(h-.1,.247,.243,-.009),row(h,.251,.252,-.006),row(h+.025,.19,.184,-.012)],
      {warp:([x,y,z,l])=>[x,y+.012*cos(x*12),z,l]});
    piping(b,edge,frost ? .061:.017,h+.006,.252,.254,-.006);
    const lace=[1,5,9,13].includes(id);
    if(lace){
      for(let j=0;j<4;j++){
        const y=-1.195+.081*j,z=.212-j*.01;
        for(const k of sides){
          b.stud(gold,s*.042+k*.108,y,z-.041,.022,.022,.016);
          b.line(acro?cream:0xc1905a,.011,[[s*.042+k*.108,y,z-.024],[s*.042,y+.032,z+.02],[s*.042-k*.106,y+.07,z-.034]]);
        }
      }
    }else{
      for(const k of sides)b.line(edge,.012,[[s*.04+k*.10,-.84,.17],[s*.04+k*.074,-1.12,.167],[s*.05+k*.174,-1.27,.31],[s*.05+k*.2,-1.403,.345]]);
      if([4,12].includes(id))buckle(b,s*.062,-1.19,.249,.087,.058);
    }
    if(id===11||id===6){
      b.patch(id===11?brass:0x61718a,[[-.176,-.852,.133],[0,-.706,.226],[.176,-.852,.133],[.113,-1.154,.16],[0,-1.2,.20],[-.113,-1.154,.16]],.033,gold);
      b.stud(gold,.013,-.849,.251,.039);
    }
  }
  const low=tall?-.84:-1.203,flare=acro ? .295:tall ? .244:.297;
  const cloth=id===2?0xbf501d:pants;
  const profile=[row(low,.165,.155),row(low+.072,flare*.86,tall ? .208:.241,0,s*.011,.76),
    row(low+.157,flare*.93,.249,0,s*.012),row(low+.234,flare*.91,.247,0,s*.023),
    row(-.5,acro ? .321:.233,.244,.016,s*.024),row(-.332,acro ? .301:.241,.251,.01,s*.012),
    row(-.16,.25,.247,0,-s*.029),row(.041,.267,.267,0,-s*.061),row(.117,.146,.155)];
  const fold=([x,y,z,l],a,v)=>{
    const f=1.23*(sin(19*y+cos(a*2)*2)+.45*sin(32*y+2*sin(a*3)))*(.52+.48*cos(a*3+.8))*clamp((.05-y)*3);
    return [x+.014*f*sin(a),y,z+.019*f*cos(a),l*(.956+.092*f)];
  };
  b.loft(cloth,profile,{steps:28,warp:fold});
  if(design?.id==='ringmaster'||design?.id==='jester'){
   const pattern=design.id==='ringmaster'?cream:0x236c77;
   for(let j=0;j<7;j++)b.grid(pattern,5,26,(u,v)=>{
     const [y,w,d,z,x,l]=sample(profile,v),a=j*tau/7+(u-.5)*.20+(design.id==='jester'?.19*sin(v*5):0);
     return fold([x+(w+.004)*sin(a),y,z+(d+.004)*cos(a),l],a,v);
   },false);
  }
  if(design?.id==='samurai'||design?.id==='knight'){
   for(let j=0;j<3;j++){const y=-.77-j*.105;b.patch(design.id==='knight'?steel:0x8e302b,[[-.145,y,.205],[.145,y,.205],[.126,y-.092,.213],[-.126,y-.092,.213]],.035,gold,.009);}
  }
  if(!tall){
    b.loft(id===2?0xd45d28:id===8?shirt:pants,[row(low-.022,.255,.23),row(low,.298,.273,0,0,.78),row(low+.047,.31,.286),row(low+.169,.301,.28),row(low+.181,.275,.249)],
      {warp:([x,y,z,l],a)=>[x,y+s*x*.14+.012*cos(3*a),z,l]});
    piping(b,id===8?trim:cloth,.012,low+.144,.305,.282,0,s*.043);
  }
  if(acro){
    for(const k of sides)b.grid(cream,5,28,(u,v)=>{
      const [y,w,d,z,x,l]=sample(profile,v),a=k*(.699+.17*sin(v*4.5))+(u-.5)*.237;
      return fold([x+(w+.006)*sin(a),y,z+(d+.006)*cos(a),l],a,v);
    },false);
  }
  // The crease and inseam stay on the trouser surface as the leg swings.
  b.grid(id===2?0x8f3519:pants,4,26,(u,v)=>{
    const [y,w,d,z,x,l]=sample(profile,v),a=s*(1.419+.088*u);
    const p=fold([x+(w+.003)*sin(a),y,z+(d+.003)*cos(a),l],a,v);
    p[3]*=u===.5?1.26:.73;return p;
  },false);
  if(id===8||id===11){
    b.stud(gunmetal,.04*s,-.598,.239,.19,.195,.064);
    b.stud(steel,.04*s,-.598,.278,.154,.153,.06);
    b.oval(id===8?steel:gold,.013,.04*s,-.598,.305,.153,.153);
  }
}

function sleeve(b,id,[shirt,pants,trim,cuff]){
  const h=id===13?-.096:-.404,w=id===13 ? .24:[4,14,7].includes(id) ? .287:.244;
  const fabric=id===11?navy:shirt;
  b.loft(fabric,[row(h,.184),row(h+.049,w-.012),row((h+.14)*.51,id===13 ? .219:.234,id===13 ? .221:.246),row(.021,.234,.243),row(.116,.201,.207),row(.172,.133,.144),row(.195,0)],
    {warp:([x,y,z,l],a,v)=>[x,y+.009*sin(3*a+4*v),z,l]});
  b.loft(cuff,[row(h-.023,.176),row(h-.018,w-.025,w-.025,0,0,.67),row(h+.003,w),row(h+.059,w+.006),row(h+.132,w),row(h+.145,w-.028)],
    {warp:([x,y,z,l],a,v)=>[x,y+.011*sin(3*a+v),z,l]});
  if([4,6,7,10,11,13,14].includes(id)){
    piping(b,id===13?cream:gold,.011,h+.018,w+.004,w+.004);
    piping(b,id===13?brass:gold,.01,h+.11,w+.008,w+.008);
  }
  if([6,7,11,14].includes(id)){
    const metal=id===11?gunmetal:gold;
    b.loft(metal,[row(-.093,.258,.279),row(-.058,.289,.303),row(.057,.266,.291),row(.173,.185,.192),row(.22,0)],{finish:.88});
    piping(b,gold,.019,-.051,.285,.304);
    for(let j=0;j<14;j++){
      let a=j*tau/14;
      if(id===7||id===14)b.sweep(gold,[[.277*sin(a),-.04,.29*cos(a),.023],[.31*sin(a),-.191,.326*cos(a),.043],[.312*sin(a),-.214,.33*cos(a),.006]],{n:8});
      else b.stud(gold,.275*sin(a),.003,.3*cos(a),.018,.018,.018);
    }
  }
}

function jacket(b,id,[shirt,pants,trim,cuff,shoe,hat]){
  const acro=id===13,engineer=id===2,placket=[1,3,4,7,10,12,14].includes(id);
  b.loft(pants,[row(-.147,.093,.093),row(-.131,.301,.165),row(-.045,.446,.214),row(.099,.435,.284),row(.136,.242,.159)]);
  // The imported head already includes its own neck; do not add a second neck above the collar.
  const lengths={1:-.081,3:-.389,4:-.41,5:-.362,6:-.227,7:-.362,9:-.307,10:-.287,11:-.243,12:-.303,14:-.333};
  const hem=lengths[id]?? .045,r=.48+Math.max(0,-hem)*.425;
  const openNeck=id===0||acro;
  const jacketProfile=[row(hem,r-.07,.263),row(hem+.019,r,.352),row((hem+.146)*.5,(r+.485)*.5,.345),
    row(.171,.458,.316),row(.307,.473,.338),row(.573,.564,.385,.009),row(.728,.604,.39,.008),
    row(.861,.576,.341),row(.964,.386,.222),row(1.005,.205,.182),row(.981,.139,.15)];
  const jacketWarp=([x,y,z,l],a)=>{
    const f=clamp((.552-y)*4)*(.009*sin(a*7+4*y)+.006*cos(28*y+3*sin(a)));
    return [x+f*sin(a),y+.012*cos(4*a)*clamp((.11-y)*5),z+f*cos(a),l*(.96+f*5-.23*clamp((y-.805)*6))];
  };
  if(openNeck){
    // Cut the cloth at the V itself rather than letting two meshes intersect
    // in screen space. This is a continuous, rounded neckline edge.
    b.grid(shirt,64,56,(u,v)=>{
      const [y,w,d,z,x,l]=sample(jacketProfile,v);
      const opening=Math.min(.95,Math.asin(clamp(Math.max(0,(y-.781)*.65)/Math.max(.01,w))));
      const a=mix(opening,tau-opening,u);
      return jacketWarp([x+w*sin(a),y,z+d*cos(a),l],a);
    },false);
  }else b.loft(shirt,jacketProfile,{n:48,steps:38,warp:jacketWarp});
  // Neckerchief folded over the shoulders, with a double stitched border.
  if(id===0||acro){
    // The open V exposes the imported head's continuous, extended skin mesh.
    // No separate skin/chest triangles are layered above it.

    for(const s of sides){
      const path=[[s*.103,.972,-.228],[s*.39,.951,-.147],[s*.463,.941,.115],
        [s*.34,.886,.29],[s*.165,.812,.405],[0,.715,.414]];
      const edge=(u,t)=>{
        const [x,y,z]=sample(path,t);
        return [x-s*u*(.085+.043*sin(t*pi))*(1-t**4),y+.078*u,z-.044*u+.031*sin(pi*u),.77+.23*sin(pi*u)];
      };
      b.grid(acro?0x703c99:trim,7,28,edge,false,s===1);
      for(const u of [.03,.26])b.line(acro?0xffcd9f:0x78192c,u<.1 ? .014:.007,Array.from({length:20},(_,i)=>edge(u,i/19)),{steps:28});
    }
  }else if(placket||engineer||id===9){
    const collar=[4,12,14].includes(id)?cream:id===10?0xd6b09a:shirt;
    b.patch(collar,[[-.196,.987,.159],[0,.76,.397],[.196,.987,.159],[0,.962,.238]],.022);
    for(const s of sides){
      b.patch(collar,[[s*.03,.759,.433],[s*.104,1.038,.169],[s*(engineer ? .186:.311),.965,.205],[s*(engineer ? .188:.36),.832,.342]],.035,collar);
      if(!engineer&&id!==9)b.patch(shirt,[[s*.026,.755,.431],[s*.294,.986,.231],[s*.442,.914,.237],[s*.306,.803,.363],[s*.364,.767,.355],[s*.147,.491,.406]],.027,trim,.016);
    }
  }
  if(id===0||id===1||acro){
    for(const y of (acro?[.687]:[.38,.59])){
      for(const s of acro?sides:[1]){
        const x=acro?s*.206:.014,z=acro ? .39:y<.5 ? .375:.403;
        b.stud(sole,x,y-.009,z,.069,.073,.03);
        b.stud(gold,x,y,z+.019,.057,.062,.038);
      }
    }
  }
  if(!acro){
    const c=[0,5,8,10].includes(id)?0x302737:leather;
    b.loft(c,[row(.056,.458,.319),row(.066,.49,.355),row(.093,.494,.361),row(.215,.489,.356),row(.229,.477,.345),row(.232,.458,.316)]);
    for(const y of [.09,.209])piping(b,c,.007,y,.494,.359);
    for(const s of sides)b.patch(id===0?pants:c,[[s*.236,.047,.33],[s*.309,.047,.286],[s*.303,.239,.295],[s*.23,.239,.335]],.024);
    if(![7,9,10,11].includes(id))buckle(b,0,.15,.38,.122,.091,id===8?steel:gold);
  }
  if(placket||[5,6].includes(id)){
    for(const s of sides){
      const edge=[[s*.152,.56,.392],[s*.117,.247,.355],[s*.155,.054,.351],[s*(.179-hem*.28),hem+.025,.333]];
      b.line(trim,id===5 ? .054:.021,edge);
      if(hem<-.24){
        b.line(trim,id===5 ? .077:.018,Array.from({length:21},(_,i)=>{
          const a=mix(.47,pi,i/20);return [s*r*sin(a),hem+.028,.357*cos(a)];
        }));
        if(id!==5)b.stud(gold,s*.351,hem+.143,.302,.052);
      }
    }
  }
}
export function tailor(id,dye){
  const design=expansion[id-15],base=design?.base??id;
  const palette=[...(design?.p??fabrics[id])];
  if(!id&&dye[1]){palette[0]=dye[2];palette[1]=dye[3];palette[2]=dye[4];palette[5]=dye[5];}
  const coat=new Sculpt(),hat=new Sculpt();
  jacket(coat,base,palette);
  if(design){newHeadwear(hat,design);newRegalia(coat,design);portraitRefinements(coat,design);}else{headwear(hat,id,palette);insignia(coat,id,palette,{buckle,piping});}
  return {coat:coat.geo(),hat:hat.geo(),
    legs:sides.map(s=>{const b=new Sculpt();boot(b,base,s,palette,design);if(design)portraitBootDetails(b,design);
      for(let i=0;i<b.p.length;i+=3)b.p[i+1]-=s*b.p[i]*.094*clamp((-b.p[i+1]-.945)*3.7);
      return b.geo()}),
    arms:sides.map(()=>{const b=new Sculpt();sleeve(b,base,palette);if(design)newSleeveDetails(b,design);return b.geo()})};
}
