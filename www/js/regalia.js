import {pi,tau,sin,cos,abs,mix,sample,clamp,sides,gold,brass,steel,cream,leather,sole} from './sculpt.js';

function emblem(b,c,x,y,z,r){
  const stroke=(w,...path)=>b.line(c,w*r,path.map(([a,d])=>[x+a*r,y+d*r,z]));
  b.oval(c,.065*r,x,y+.65*r,z,.18*r,.18*r);
  stroke(.083,[0,.53],[0,-.72]);stroke(.07,[-.38,.31],[.38,.31]);
  stroke(.086,[-.7,-.23],[-.43,-.58],[0,-.74],[.43,-.58],[.7,-.23]);
  for(const s of sides)stroke(.078,[s*.43,-.27],[s*.7,-.21],[s*.71,-.46]);
}
function gem(b,x,y,z,r,c){
  b.stud(brass,x,y,z,r,r,r*.36);
  b.oval(gold,r*.119,x,y,z+r*.25,r*.88,r*.88);
  b.stud(c,x,y,z+r*.31,r*.687,r*.687,r*.385,{finish:.62});
}
function clothTail(b,col,x,y,z,s,length){
  const path=[[x,y,z,.026,.024],[x+s*.19,y+.025,z-.064,.079,.029],[x+s*.33,y-.03,z-.12,.105,.033],
    [x+s*.54,y-.097,z-.19,.089,.026],[x+s*length,y-.012,z-.233,.001,.001]];
  b.sweep(col,path,{axis:[0,1,0],warp:([a,h,d,l],angle,v)=>[a,h,d+.023*sin(3*angle)*sin(v*pi),l]});
}
function tricorn(b,id,c){
  const edge=id===14?0xffe187:gold;
  b.loft(c,[[.66,.433,.424],[.751,.524,.485],[.883,.532,.491],[1.031,.39,.374],[1.094,0,0]]);
  const rim=(a,v)=>{
    const peak=.5+.5*cos(3*a),r=.46+(.251+.083*peak)*sin(v*2.01);
    return [r*sin(a),.697+(.189+.245*peak)*v*v+.037*cos(a*2),r*cos(a),.68+.35*v];
  };
  b.grid(c,84,12,(u,v)=>rim(u*tau,v));
  for(const t of [1,.89])b.line(edge,t===1 ? .021:.007,Array.from({length:85},(_,i)=>rim(i*tau/84,t)),{steps:84,axis:[0,1,0]});
  b.loft(id===4?0xa12227:c,[[.591,0,0],[.575,.22,.211],[.567,.377,.363],[.623,.452,.434],[.701,.482,.476],[.758,.456,.439]],{n:48,steps:18});
  if(id===4)for(const k of [0,1])clothTail(b,0xa42124,-.38,.655-.113*k,-.13,-1,.481-k*.084);
  if(id===14)gem(b,0,1.009,.761,.099,0x12c8dc);
}
function helmet(b,id,c){
  const dive=id===3,cosmic=id===8,edge=cosmic?steel:gold;
  // Helmet shell cut away about a forward-facing oval, with a deep gasket.
  const p=(a,v)=>{
    const angle=mix(.845,pi,v),r=sin(angle);
    return [.618*r*sin(a),.482+.687*r*cos(a),-.038+.713*cos(angle),.87+.13*cos(a)];
  };
  b.grid(c,56,22,(u,v)=>p(tau*u,v),true,false,.64);
  for(const [k,r] of [[0,.043],[.049,.016]]){
    b.line(k?cosmic?0x20faff:brass:edge,r,Array.from({length:61},(_,i)=>p(tau*i/60,k)),{steps:60,axis:[0,0,1]});
  }
  for(let j=0;j<20;j++){
    const [x,y,z]=p(tau*j/20,.021);b.stud(edge,x,y,z+.035,.017,.017,.015);
  }
  for(const s of sides){
    const x=s*.597;
    b.sweep(edge,[[x*.91,.489,-.034,.214],[x,.489,-.034,.223],[x*1.084,.489,-.034,.196],
      [x*1.091,.489,-.034,.152],[x*1.09,.489,-.034,0]],{axis:[0,1,0],n:28});
    b.stud(cosmic?0x14cbfd:sole,x*1.09,.489,-.034,.017,.146,.146);
    if(!cosmic)for(const k of [-1,0,1]){
      const r=k ? .109:.14;
      b.line(brass,.013,[[x*1.12,.489-r,k*.082-.034],[x*1.12,.489+r,k*.082-.034]]);
      b.line(brass,.013,[[x*1.12,.489+k*.082,-r-.034],[x*1.12,.489+k*.082,r-.034]]);
    }
  }
  b.loft(edge,[[-.063,.268,.251],[-.042,.387,.327],[.012,.392,.335],[.044,.361,.314]]);
  if(dive)b.loft(brass,[[1.102,.192,.194],[1.143,.186,.188],[1.188,.121,.118],[1.19,0,0]]);
}
export function headwear(b,id,[shirt,pants,trim,cuff,shoe,cap]){
  if(id===1){
    // Compact dock patrol cap: olive fabric, low crown and short dark visor.
    const c=cap;
    b.loft(c,[[.67,.389,.397,0],[.72,.448,.442,0],[.82,.466,.449,-.03],[.91,.437,.420,-.06],[.987,.28,.29,-.081],[1.014,0,0,-.09]],{n:48,steps:22});
    b.loft(0x29342c,[[.661,0,0],[.663,.40,.39],[.697,.445,.435],[.76,.453,.442],[.775,.446,.435]],{n:48,steps:12});
    const visor=(u,v)=>{const a=(u-.5)*2.34;return[(.441+.038*v)*sin(a),.695-.063*v*cos(a)+.015*v*v*sin(a)**2,(.435+.15*v*cos(a))*cos(a)]};
    b.grid(sole,48,10,visor,false,true,.5);b.line(0x716044,.013,Array.from({length:49},(_,j)=>visor(j/48,1)),{steps:48});
    emblem(b,gold,0,.84,.444,.09);return;
  }
  if(id===3){
    // Vintage open-faced dive cap. Small raised goggles sit ABOVE eyebrows;
    // the helmet does not encircle the jaw or hide the sailor's face.
    b.loft(cap,[[.665,.392,.399,0],[.72,.455,.447,0],[.84,.47,.45,-.034],[.94,.37,.37,-.065],[1.02,.12,.13,-.075],[1.023,0,0,-.075]],{n:48,steps:24});
    b.loft(leather,[[.67,0,0],[.67,.392,.397],[.715,.45,.443],[.76,.459,.443]],{n:48,steps:15});
    for(const side of sides){b.stud(brass,side*.165,.89,.432,.142,.129,.054);b.oval(gold,.019,side*.165,.89,.474,.119,.109);b.stud(0x243e43,side*.165,.89,.479,.097,.087,.034,{finish:.92});}
    b.line(leather,.030,[[-.055,.893,.484],[0,.924,.502],[.055,.893,.484]]);
    b.line(leather,.034,Array.from({length:41},(_,i)=>{const a=i*tau/40;return[.461*sin(a),.825,.439*cos(a)-.035]}),{axis:[0,1,0],steps:40});return;
  }
  if([8,11].includes(id))return helmet(b,id,cap);
  if([4,14].includes(id))return tricorn(b,id,cap);
  const acro=id===13,tall=id===10,hard=id===2||id===7,winter=id===5;
  // The winter hat's front sits above the brow; its ear flaps and
  // chin fur remain at their original face-fitting positions.
  const tilt=([x,y,z,l])=>[x,y+(hard||winter ? .015:.137)*x+(winter ? .10:-.044)*z,z,l];
  const dome=hard||acro||winter;
  const rows=tall?[[.66,.413,.406,0],[.735,.429,.419,0],[.912,.386,.375,-.033],[1.133,.447,.438,-.071],[1.159,.421,.414,-.067],[1.16,0,0,-.067]]:
    dome?[[.616,.413,.409,0],[.71,.482,.469,0],[.83,.456,.447,-.028],[.947,.382,.378,-.049],[1.034,.254,.254,-.065],[1.073,0,0,-.065]]:
    [[.692,.398,.395,0],[.754,.465,.462,0],[.805,.517,.514,-.018],[.911,.561,.526,-.044],[.994,.502,.477,-.064],[1.054,.354,.346,-.081],[1.079,0,0,-.081]];
  b.loft(cap,rows,{n:48,warp:tilt,finish:hard ? .42:0});
  const band=acro?cap:tall?trim:id===1?leather:winter?cream:sole;
  // Close the underside of the sweatband. Raising the brim must not
  // reveal the hollow shell or bright ragged scalp through the rim.
  b.loft(band,[[.658,0,0],[.641,.23,.225],[.636,.422,.416],[.672,.467,.456],[.758,.493,.481],[.796,.478,.461]],{n:48,warp:tilt,steps:20});
  if(!tall&&!dome){
    for(const s of sides)b.stud(gold,s*.431,.753+.062*s,.228,.029,.029,.021);
    b.line(cap,.009,Array.from({length:45},(_,i)=>{const a=i*tau/44;return tilt([.562*sin(a),.915,.529*cos(a)-.044,1])}),{axis:[0,1,0],steps:44});
  }
  if(acro){
    for(let i=0;i<2;i++){
      b.line(i?0x9d59b5:cream,.011,Array.from({length:31},(_,j)=>{const a=(j-15)*.13;return tilt([.486*sin(a),.69+.063*i+.023*sin(3*a),.477*cos(a),1])}));
      clothTail(b,i?0x682987:0x9d50ad,-.36,.71-i*.092,-.147,-1,.501+i*.129);
    }
    return;
  }
  if(winter){
    wool(b,cream,Array.from({length:25},(_,i)=>{const a=(i-12)*.115;return [.447*sin(a),.69+.115*cos(a),.464*cos(a)-.018]}),.093);
    for(const s of sides)b.sweep(cap,[[s*.4,.734,.017,.123,.172],[s*.47,.531,-.05,.106,.189],[s*.47,.292,-.082,.107,.18],[s*.467,.19,-.095,.069,.148],[s*.451,.132,-.104,0,0]],{axis:[1,0,0]});
    wool(b,cream,[[-.217,-.048,.337],[-.124,-.111,.407],[0,-.134,.433],[.124,-.112,.413],[.211,-.056,.343]],.078);
    return;
  }
  const peak=tall||id===7;
  const brim=(a,v)=>{
    const t=peak?1:cos(a*1.21),w=peak ? .28:.199;
    return tilt([(.462+v*(peak?w:.057))*sin(a),.683-.052*v*t+.018*sin(v*pi)+.053*v*v*sin(a)**2,(.461+v*w*t)*cos(a),1]);
  };
  const angle=u=>(u-.5)*(peak?tau:2.56);
  b.grid(hard?cap:sole,48,8,(u,v)=>brim(angle(u),v),false,true,.49);
  b.line(hard?gold:sole,.014,Array.from({length:49},(_,i)=>brim(angle(i/48),1)),{steps:48});
  b.line(gold,.011,Array.from({length:25},(_,i)=>{const a=(i-12)*.108;return tilt([.493*sin(a),.726,.485*cos(a),1])}));
  if(id===2){
    for(const s of sides)gem(b,s*.17,.811,.451,.145,0x2ae0ff);
    b.line(leather,.027,[[-.075,.813,.482],[0,.854,.504],[.075,.813,.482]]);
  }
  if([1,9,10].includes(id))emblem(b,gold,0,.901,.509,.142);
  if(id===6)for(const s of sides)for(let j=0;j<3;j++){
    b.sweep(gold,[[s*.344,.781,.341,.022,.023],[s*.517,.823+j*.056,.292,.058,.04],[s*.66,.871+j*.091,.227,.043,.034],[s*(.723+.038*j),.941+.113*j,.198,.001,.001]],{axis:[0,1,0]});
  }
  if(id===7){
    for(let i=-2;i<=2;i++){
      let a=i*.73;b.line(gold,.016,[[.485*sin(a),.711,.477*cos(a)],[.443*sin(a),.896,.411*cos(a)-.026],[0,1.086,-.05]]);
    }
    gem(b,0,.856,.468,.16,0xff4809);
    flame(b,0,.861,.589,.132);
  }
}

// A flat, stitched leather or fabric strap. The thin edge seams follow its
// centre line and curve over the chest, rather than passing through it.
function strap(b,col,width,path,thread=brass){
  const edge=(u,v)=>{
    const [x,y,z]=sample(path,v),p=sample(path,v-.01),q=sample(path,v+.01);
    const a=Math.atan2(q[1]-p[1],q[0]-p[0]),d=width*(u-.5);
    return [x-d*sin(a),y+d*cos(a),z+.009*sin(u*pi),.78+.24*sin(u*pi)];
  };
  b.grid(col,6,24,edge,false,true,.17);
  for(const u of [.055,.945])b.line(thread,.005,Array.from({length:21},(_,i)=>edge(u,i/20)),{steps:22});
}
function flame(b,x,y,z,r){
  for(const s of [-1,1,0]){
    const a=x+s*r*.263;
    b.sweep(s?0xff9719:0xffeb4d,[[a,y-.62*r,z,.06*r,.04*r],[a,y-.23*r,z,.34*r,.16*r],
      [a+s*.11*r,y+.19*r,z,.26*r,.14*r],[a-s*.26*r,y+(.81-.32*abs(s))*r,z,.14*r,.09*r],
      [a+s*.042*r,y+(1.23-.53*abs(s))*r,z,.001,.001]],{axis:[1,0,0],finish:.45});
    z+=r*.059;
  }
}
function mantle(b,c,trim,len,spread,style){
  const tide=style===14,royal=style===7;
  const cloth=(u,v)=>{
    const a=mix(-1.98,1.98,u),flute=sin(a*9+v*.79);
    const r=.564+(.077+spread)*v+.061*flute*v+.114*sin(pi*v);
    const hem=tide ? .172*cos(a*4+.6):.061*cos(7*a);
    return [r*sin(a),.896-len*v+hem*v*v-.093*cos(a),-.104-(.245+.52*v+.091*flute)*cos(a)-v*.27,
      .77+.189*flute+.117*cos(a*4)];
  };
  b.grid(c,80,22,cloth,false,false,royal ? .21:.05);
  for(const u of [0,1])b.line(trim,.019,Array.from({length:19},(_,i)=>cloth(u,i/18)));
  for(const v of [.957,1])b.line(trim,v===1 ? .019:.008,Array.from({length:85},(_,i)=>cloth(i/84,v)),{steps:84});
}
function wool(b,col,path,r){
  // Deterministic ripples break up the edges of sheepskin trim.
  b.sweep(col,path.map(p=>[...p,r,r]),{steps:path.length*9,n:16,axis:[0,0,1],grain:1.45,
    warp:([x,y,z],a,v)=>{
      const f=sin(5*a+v*13)*cos(v*98-a)+.47*sin(v*129+a*4);
      return [x+.005*f,y+.006*f,z+.005*f,.94+.11*f];
    }});
}
function pouch(b,x,y,z,w,h,col){
  const corners=[[-1,-.83],[-.86,-1],[.81,-1],[1,-.79],[1,.97],[-1,.97]];
  b.patch(col,corners.map(([u,v])=>[x+w*u,y+h*v,z]),.055,0x48241c,.012);
  b.patch(col,[[-1,.94],[1,.94],[.94,.25],[0,-.011],[-.94,.25]].map(([u,v])=>[x+u*w,y+h*v,z+.054]),.024,brass,.007);
  b.stud(gold,x,y+.24*h,z+.083,.031);
}
function tank(b,x,c,edge){
  const z=-.565;
  b.loft(c,[[.027,.016,.016,z,x],[.052,.132,.132,z,x],[.163,.172,.172,z,x],
    [.841,.172,.172,z,x],[.925,.141,.141,z,x],[.973,.072,.072,z,x],[1.018,.056,.056,z,x],[1.036,0,0,z,x]],{finish:.54,n:24});
  for(const y of [.187,.718,.998]){
    const r=y>.92 ? .085:.186;
    b.loft(edge,[[y-.036,r-.016,r-.016,z,x],[y-.024,r,r,z,x],[y+.03,r,r,z,x],[y+.042,r-.018,r-.018,z,x]],{n:20});
  }
}
export function insignia(b,id,[shirt,pants,trim],{buckle,piping}){
  const diagonal=[[-.39,.934,.265],[-.245,.762,.415],[.028,.53,.469],[.334,.268,.321],[.451,.096,.209]];
  if(id===0){
    // Back flap and the two rolled edges of the red sailor collar.
    b.patch(trim,[[-.347,.924,-.216],[-.35,.628,-.349],[0,.541,-.413],[.35,.628,-.349],[.347,.924,-.216]],-.021);
    for(const s of sides)b.line(0x691729,.012,[[0,.563,-.44],[s*.332,.642,-.375],[s*.336,.911,-.244]]);
    return;
  }
  if(id===1){
    // Brass toggles, raised piping, utility pockets and a rope loop as in new port guard portrait.
    for(const k of [0,1,2]){const y=.64-k*.151;b.line(gold,.022,[[-.075,y,.425],[0,y,.45],[.075,y,.425]]);for(const side of sides)b.stud(brass,side*.095,y,.43,.035,.033,.024);}
    for(const side of sides)pouch(b,side*.28,.125,.339,.118,.093,shirt);
    b.line(gold,.019,[[-.42,.11,.25],[-.51,.052,.25],[-.50,-.15,.24],[-.43,-.20,.27],[-.37,-.06,.335]],{steps:30,n:8});
  }
  if(id===2){
    b.patch(pants,[[-.387,.202,.25],[-.299,.645,.352],[0,.662,.408],[.299,.645,.352],[.387,.202,.25],[0,.241,.355]],.039,pants,.016);
    for(const s of sides){
      strap(b,pants,.13,[[s*.295,.993,.158],[s*.307,.957,.279],[s*.298,.868,.365],[s*.274,.728,.414],[s*.261,.548,.431]]);
      buckle(b,s*.278,.731,.437,.084,.062);
      b.stud(gold,s*.26,.586,.464,.027);
    }
    pouch(b,0,.429,.44,.166,.105,pants);
    pouch(b,-.476,.003,.231,.178,.181,leather);
    b.line(steel,.022,[[-.517,.13,.302],[-.556,.303,.277],[-.497,.361,.264]]);
  }
  if(id===3||id===8){
    for(const s of sides){
      tank(b,s*.469,id===3?0xcb8148:shirt,id===3?brass:trim);
      strap(b,sole,.133,[[s*.442,.876,.124],[s*.31,.763,.387],[s*.143,.646,.433],[0,.623,.457]],steel);
      if(id===3){
        const hose=[[s*.466,.911,-.563],[s*.407,.991,.016],[s*.394,.832,.363],[s*.443,.497,.324],[s*.318,.423,.398],[s*.131,.594,.491]];
        b.sweep(sole,hose.map(p=>[...p,.057,.057]),{steps:99,n:11,warp:([x,y,z],a,v)=>[x,y,z,.62+.43*cos(181*v)]});
      }
    }
    if(id===3){
      // Brass collar and a circular pressure gauge with needle.
      b.loft(brass,[[.967,.192,.17],[.985,.256,.222],[1.015,.252,.219],[1.031,.212,.185]],{n:36,steps:12,finish:.7});
      gem(b,0,.627,.447,.143,0xdec69a);b.line(sole,.016,[[0,.627,.516],[.055,.70,.519]]);
      b.stud(gold,0,.627,.551,.02);
    }else gem(b,0,.627,.447,.184,0x28ecfe);

  }
  if(id===4||id===9||id===12){
    strap(b,leather,.145,diagonal);
    if(id===9)strap(b,0x572819,.125,diagonal.map(([x,y,z])=>[-x,y,z-.037]));
    b.patch(leather,[[-.12,.55,.495],[0,.676,.493],[.126,.55,.494],[0,.417,.484]],.027,gold,.019);
    if(id===4){
      b.loft(0xb01b20,[[.073,.459,.331],[.089,.49,.378],[.183,.497,.38],[.222,.451,.333]],
        {warp:([x,y,z,l],a,v)=>[x,y+.029*sin(a*2+v),z+.014*sin(v*15),l]});
      for(const s of sides){
        for(let j=0;j<4;j++)b.stud(gold,s*.246,.292+j*.131,.365,.034,.037,.027);
        b.sweep(0xb81e25,[[.185,.173,.373,.069,.039],[.253,.036,.382,.064,.039],[.26+s*.064,-.189,.392,.072,.034],[.25+s*.091,-.443+s*.075,.438,.095,.024]],{axis:[1,0,0]});
      }
    }
  }
  if(id===5||id===9){
    for(const s of sides){
      wool(b,trim,[[0,.704,.426],[s*.287,.858,.348],[s*.513,.914,.148],[s*.53,.929,-.189],[s*.343,.906,-.322],[0,.92,-.354]],id===5 ? .117:.156);
      if(id===9){
        for(let j=0;j<13;j++){
          const x=s*(.171+.036*j),y=.779+.066*sin(.76*j);
          b.sweep(j%3?0x8e4a28:0x69321e,[[x,.929,.322,.057,.066],[x+s*.066,y,.33,.059,.063],[x+s*.154,y-.112,.242,.002,.002]],{n:8});
        }
        gem(b,s*.29,.839,.423,.095,brass);
      }
    }
    if(id===5){
      
      for(let i=0;i<3;i++){
        const y=.315+.149*i,z=.372+.031*i;
        b.line(leather,.034,[[-.142,y,z],[0,y,z+.017],[.142,y,z]]);
        b.sweep(gold,[[-.058,y,z+.022,.049],[.058,y,z+.022,.049]]);
      }
    }else{
      b.patch(steel,[[-.129,.086,.389],[-.129,.211,.389],[.125,.211,.389],[.125,.086,.389]],.055,steel);
      b.line(steel,.036,[[0,.172,.414],[0,-.121,.426]]);
      pouch(b,-.312,.133,.323,.091,.088,leather);
    }
  }
  if(id===6){
    b.patch(gold,[[-.038,.792,.416],[.158,.792,.402],[.036,.59,.429],[-.128,.59,.421]],.021,brass,.008);
    b.patch(gold,[[-.118,.609,.432],[.167,.609,.416],[-.102,.275,.385]],.019,brass,.008);
    b.patch(gold,[[-.021,.209,.417],[.042,.209,.417],[.007,.158,.418],[.046,.158,.417],[-.034,.084,.417],[0,.145,.417],[-.045,.142,.417]],.009);
    for(const s of sides)b.line(gold,.017,[[s*.443,.856,.248],[s*.359,.552,.317],[s*.214,.486,.364],[s*.105,.232,.362]]);
  }
  if([7,10,14].includes(id)){
    mantle(b,id===7?shirt:id===14?0x178ca0:0x75112e,id===10?0x2c1526:trim,id===7?1.73:1.992,id===14 ? .52:.391,id);
    if(id===10){
      for(const s of sides){
        b.grid(0x8f1124,12,20,(u,v)=>[s*(.124+.617*u)*(.746+.254*v),.789+.494*v+.069*sin(pi*u),mix(.307,-.397,u)-.174*v,.78+.18*v],false);
        b.line(sole,.025,[[s*.123,1.281,.138],[s*.473,1.35,-.17],[s*.746,1.281,-.571]]);
      }
      gem(b,0,.738,.446,.101,0xbe1637);gem(b,0,.149,.397,.119,sole);emblem(b,gold,0,.149,.489,.093);
    }
    if(id===7){
      for(const s of sides)gem(b,s*.323,.715,.378,.103,0xff5211);
      gem(b,0,.149,.394,.135,0xff4509);flame(b,0,.151,.497,.098);
      for(let i=0;i<2;i++)b.line(gold,.017,[[-.32,.695,.413],[0,.554-i*.086,.437],[.32,.695,.413]]);
    }
    if(id===14){
      for(let j=-3;j<=3;j++){
        const a=.29*j;
        b.sweep(cream,[[0,.613,.459,.021],[.135*sin(a),.607+.119*cos(a),.48,.034],[.175*sin(a),.611+.165*cos(a),.47,.013]],{n:8});
      }
      for(const s of sides)for(let i=0;i<2;i++)for(let j=0;j<=10;j++){
        const t=j/10;
        b.stud(cream,s*(.213+.387*t),.805-(.162+i*.075)*sin(pi*t),.419-.234*t,.021,.021,.022,{n:8,m:5});
      }
    }
  }
  if(id===11){
    b.patch(shirt,[[-.401,.761,.301],[0,.852,.385],[.401,.761,.301],[.326,.356,.318],[0,.294,.371],[-.326,.356,.318]],.072,gold,.018);
    emblem(b,gold,0,.589,.492,.204);
    for(const s of sides)for(let i=0;i<4;i++)b.stud(gold,s*(.342+i*.015),.427+i*.082,.376,.018);
    for(let i=0;i<3;i++)b.line(0xb8733f,.027,Array.from({length:29},(_,j)=>{const a=(j-14)*.108,t=23*a+i*tau/3;return [.511*sin(a),.146+.037*cos(t),.376*cos(a)+.029*sin(t)]}));
    b.patch(0x254269,[[-.133,.066,.377],[.133,.066,.377],[.145,-.293,.373],[0,-.409,.383],[-.145,-.293,.373]],.032,gold);
  }
  if(id===12){
    pouch(b,-.528,-.248,.284,.237,.241,leather);emblem(b,gold,-.518,-.305,.386,.135);
    b.line(gold,.013,[[.263,.178,.357],[.411,.034,.366],[.348,-.054,.391]]);
    gem(b,.351,-.126,.367,.139,cream);
    b.patch(0x9e1925,[[.298,-.179,.464],[.377,-.05,.463],[.371,-.154,.465]],.011);
    b.sweep(cream,[[-.463,.876,-.376,.113],[-.356,.66,-.421,.109],[.224,-.121,-.423,.109]],{n:20});
  }
  if(id===13){
    // Wave embroidery, ruched sash, hanging ends and a pair of long silk tails.
    const wave=[[.149,.337],[.198,.439],[.156,.499],[.073,.482],[.073,.429],[.109,.434]];
    for(const s of sides){
      const path=wave.map(([x,y])=>[x*s,y+(s>0 ? .081:0),.405-.114*x]);
      b.sweep(trim,[[s*-.219,.291,.304,.003,.003],[0,.361,.396,.024,.014],...path.map((p,j)=>[...p,.035-.004*j,.014])],{axis:[0,1,0]});
    }
    for(let j=0;j<3;j++){
      const col=j===1?0x733483:0x401657;
      b.loft(col,[[-.043,.439,.338],[-.031,.501,.379],[.013,.494,.383],[.04,.47,.354]],{warp:([x,y,z,l],a)=>[x,y+.073+j*.049+.022*sin(a*2+j),z,l]});
    }
    for(const s of sides){
      const path=[[-.16,.14,.396+.012*s],[-.261,.041,.389+.014*s],[-.357,-.118,.344+.032*s],[-.668,-.328,.224+.041*s],[-.902,-.42+s*.093,.138],[-1.041,-.694+s*.148,.087]];
      strap(b,s>0?0x773789:0x431861,.143,path,0xac6bb4);
    }
  }
}
