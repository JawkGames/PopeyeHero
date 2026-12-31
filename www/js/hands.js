import * as T from '../lib/three.module.js';
import {Sculpt,sin,cos,pi,abs,clamp,gold,brass,leather,cream} from './sculpt.js';

export const flesh=0xf6b38b;
const skin={finish:-1,grain:.38}, ink=0x302739;
// Local +X is the back of the hand and +Z the index side. The entire
// sculpt is mirrored by its rig parent, including wrist rotation and ink.
export function hand(id,left){
  const b=new Sculpt();
  // Extensor ridge, elbow taper, a narrow wrist, then the palm heel.
  const profile=[
    [-.856,0,0,0,0,.61],[-.835,.112,.162,-.003,.016,.67],
    [-.794,.154,.207,.004,.018,.82],[-.716,.162,.222,0,.009,1],
    [-.65,.157,.204,-.004,.005,.96],[-.589,.153,.171,-.008,0,.91],
    [-.535,.18,.19,-.007,.003,.97],[-.445,.24,.245,-.005,.019,1],
    [-.324,.299,.287,0,.032,1.04],[-.19,.311,.294,.008,.037,1],
    [-.083,.272,.257,.006,.029,1],[-.008,.213,.198,0,.011,.97],
    [.081,.171,.169,0,0,.96],[.161,.153,.157,0,0,1],
    [.267,.174,.183,.012,0,1],[.349,.19,.193,.018,0,1.02],
    [.448,.172,.178,.009,0,.99],[.54,.185,.186,0,0,.93],
    [.652,.189,.195,0,0,.86],[.724,.112,.123,0,0,.81],[.759,0,0,0,0,.7]
  ];
  b.loft(flesh,profile,{...skin,n:40,steps:60,warp:([x,y,z,l],a,t)=>{
    const ridge=Math.exp(-((y+.35)**2)/.042)*(.007*cos(3*a+.8)+.005*cos(4*a-2*t));
    return [x+sin(a)*ridge,y,z+cos(a)*ridge,l*(1+.035*cos(2*a))];
  }});
  // Four curled digits. The proximal pads grow from staggered knuckles.
  // Each finger turns twice around the grip, with a shaded inside crease.
  for(let i=0;i<4;i++){
    const z=[.158,.051,-.057,-.155][i],r=[.059,.062,.057,.049][i],
      y=[.009,-.022,-.009,.038][i],x=[-.005,.004,.001,-.016][i];
    const curve=[
      [.075,-.684,z*.88,.041,.011,.89],[.109,-.751,z*.97,r,.047,.99],
      [.106,-.818,z,r,.066,1.06],[.083,-.865,z,r*.98,.065,1.08],
      [.026,-.894,z*.99,r*.93,.052,.91],[-.043,-.899,z*.985,r*.974,.057,.984],
      [-.096,-.887,z*.98,r*.93,.05,.936],[-.135,-.847,z*.96,r*.94,.052,.93],
      [-.159,-.79,z*.94,r*.92,.049,.88],[-.163,-.75,z*.93,r*.82,.041,.79],
      [-.146,-.704,z*.92,r*.64,.03,.63],[-.121,-.69,z*.9,0,0,.6]];
    b.sweep(flesh,curve.map(([a,c,d,w,h,l],j)=>[a+x,c+y*clamp(j/3),d,w,h,l]),
      {...skin,axis:[0,0,1],n:18,steps:34,shape:.82,
        warp:([a,c,d,l],angle,t)=>[a,c,d,l*(1-.34*Math.pow(abs(sin(angle)),6)*clamp(t*7))]});
  }
  // Opposed thumb crossing the first two fingers, broad thenar pad, nail.
  b.sweep(flesh,[[-.062,-.565,.048,.042,.04,.82],[-.113,-.627,.087,.085,.084,.94],
    [-.141,-.689,.133,.099,.077,1],[-.173,-.752,.151,.082,.074,1],
    [-.201,-.82,.149,.078,.068,1.02],[-.195,-.899,.114,.076,.062,.98],
    [-.153,-.938,.063,.064,.056,.96],[-.131,-.943,.029,.051,.041,.89],
    [-.112,-.945,.004,0,0,.77]],{...skin,n:20,steps:28,axis:[1,0,0]});
  b.stud(0xfbc1a2,-.163,-.989,.074,.036,.009,.036,{finish:-1});
  // Project tattoo strokes onto the interpolated forearm surface.
  function tattoo(u,v){
    const y=-.266+.80*v+.442*u, a=pi/2+(.8*u-.442*v)/.305-.038;
    let j=1;while(profile[j][0]<y)j++;
    const p=profile[j-1],q=profile[j],t=(y-p[0])/(q[0]-p[0]);
    const val=i=>p[i]+(q[i]-p[i])*t;
    const bump=Math.exp(-((y+.35)**2)/.042)*(.007*cos(3*a+.8)+.005*cos(4*a-2*(j-1+t)/20));
    return [val(4)+sin(a)*(val(1)+bump+.006),y,val(3)+cos(a)*(val(2)+bump+.006)];
  }
  const mark=(r,ps)=>b.line(ink,r,ps.map(([u,v])=>tattoo(u,v)),{n:7,steps:ps.length*3});
  mark(.014,[[0,.094],[0,0],[0,-.114]]);
  mark(.011,[[-.072,.05],[0,.05],[.072,.05]]);
  mark(.011,Array.from({length:17},(_,j)=>[.03*sin(j*pi/8),.126+.03*cos(j*pi/8)]));
  mark(.014,[[-.119,-.031],[-.082,-.079],[0,-.116],[.082,-.079],[.119,-.031]]);
  for(const s of [-1,1])mark(.011,[[s*.123,-.067],[s*.122,-.024],[s*.078,-.037]]);
  if(id===13){
    for(let j=0;j<6;j++){
      const y=-.709+.037*j,w=[.235,.226,.214,.202,.196,.211][j],col=j===4?0x693484:cream;
      b.loft(col,[[-.034,w*.83,w,0,0,.69],[-.021,w*.86,w+.005,0,0,1],[.017,w*.86,w+.006,0,0,1],[.024,w*.8,w,0,0,.76]],
        {warp:([x,h,z,l],a)=>[x,y+h+.021*sin(a+j*.73),z,l]});
    }
  }
  if(id===6||((id===9||id===11)&&!left)){
    const w=id===6 ? .066:.172;
    for(const k of [0,1,2]){
      const y=-.592+(k===2?w:0),r=.185+(k===2?w*.47:0)+(k ? .011:0),h=k ? .016:w;
      const rt=r+(k?0:w*.47);
      b.loft(k?gold:id===9?leather:id===6?brass:0x61718a,
        [[y-.01,r-.023,r-.023],[y,r,r],[y+h,rt,rt],[y+h+.009,rt-.025,rt-.025]]);
    }
    if(id!==6)for(let j=0;j<10;j++)b.stud(gold,.238*sin(j*.628),-.497,.238*cos(j*.628),.02,.02,.02);
  }
  const geo=b.geo();
  const {position,normal}=geo.attributes;
  // Ease dorsal knuckle normals into the back of the hand. The flexion
  // creases on the opposing side keep their original sharper normals.
  for(let i=0;i<40*61+4*18*35;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(x<.06||y>-.698||y<-.902)continue;
    const t=clamp((x-.06)*12)*clamp((-y-.698)*12)*clamp((y+.902)*16);
    const n=new T.Vector3().fromBufferAttribute(normal,i);
    n.lerp(new T.Vector3(.97,-clamp((-y-.76)*9),z*2.4).normalize(),t*.86).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  const first=40*30,end=40*61;
  const restP=position.array.slice(first*3,end*3),restN=normal.array.slice(first*3,end*3);
  const pt=new T.Vector3(),up=new T.Vector3(0,1,0),rot=new T.Quaternion(),q=new T.Quaternion(),previous=new T.Quaternion();let bent=false;position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  // Skin only the rings of the elbow. The two sides have independent pose
  // buffers. Leave all rigid digits and the tattoo in wrist coordinates.
  geo.userData.bend=fore=>{
    q.copy(fore.quaternion).invert();
    pt.copy(up).applyQuaternion(q);
    if(left)pt.x*=-1;
    q.setFromUnitVectors(up,pt);
    if(bent&&previous.equals(q))return;previous.copy(q);bent=true;
    for(let i=first;i<end;i++){
      const j=(i-first)*3;
      if(i%40===0){
        const t=clamp((restP[j+1]+.083)/.334);
        rot.identity().slerp(q,t*t*(3-2*t));
      }
      pt.fromArray(restP,j).applyQuaternion(rot).toArray(position.array,i*3);
      pt.fromArray(restN,j).applyQuaternion(rot).toArray(normal.array,i*3);
    }
    for(const attr of [position,normal]){
      attr.clearUpdateRanges();attr.addUpdateRange(first*3,(end-first)*3);attr.needsUpdate=true;
    }
  };
  return geo;
}
