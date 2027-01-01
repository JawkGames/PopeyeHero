// Fifteen new costumes: individually designed around the existing anatomical
// rig. Palette, actual hat silhouette, cloth, relief, armor and accessories
// are authored per theme, not just swapped colors.
import {pi,tau,sin,cos,sides,gold,steel,brass,cream,leather,sole} from './sculpt.js';
const sweep=(b,c,rows,opts)=>b.sweep(c,rows.map(([x,y,z,w,d=w,l=1])=>[x,y,z,w,d,l]),opts);
const row=(y,w,d=w,z=0,x=0)=>[y,w,d,z,x];
export const expansion=[
 {id:'explorer',base:1,p:[0x58683d,0x77794a,0xb98b50,0x8c945a,0x503b24,0x6c6540],accent:0xa5d766},
 {id:'nomad',base:12,p:[0xc8a77b,0x9f8158,0xbe6c35,0xe3c79b,0x795139,0xd4b98f],accent:0x944e2d},
 {id:'clockwork',base:4,p:[0x542237,0x32303a,0xc59547,0xd6c3a1,0x392b27,0x4a3429],accent:0xe2b152},
 {id:'knight',base:11,p:[0x334b8b,0x28365f,0xc9aa52,0x9aa8b6,0x6b737e,0x8394ae],accent:0x315db1},
 {id:'samurai',base:1,p:[0x4e2525,0x283a4b,0xe5a84a,0x8e241f,0x2d2930,0x9c2525],accent:0xcb483a},
 {id:'wizard',base:4,p:[0x56338a,0x222f59,0xbbbac6,0x6e54a4,0x33334b,0x62339b],accent:0xc4a75d},
 {id:'coral',base:13,p:[0x157a7d,0x258c88,0xe8874a,0x7a6141,0x967548,0x496349],accent:0xf58b5c},
 {id:'ranger',base:4,p:[0x714a32,0xa9894c,0xca9a54,0x815334,0x5b3e2c,0x86573c],accent:0x32a3a5},
 {id:'lumberjack',base:1,p:[0x842b28,0x414d37,0x4f3025,0xe3c4a0,0x614330,0x6d292d],accent:0x282b2d},
 {id:'jester',base:13,p:[0x306d71,0x7e3334,0xffce55,0x2c8390,0x2e5e68,0x8c303b],accent:0x8e303d},
 {id:'aurora',base:5,p:[0x16545d,0x215b68,0xb6e0d8,0xa3d9cf,0x614633,0x244b69],accent:0x68c6bd},
 {id:'pharaoh',base:14,p:[0xe4d4ad,0xc7ab76,0xe6b746,0xe8be5f,0x8e743f,0x244584],accent:0x205cb5},
 {id:'smith',base:1,p:[0x3c454b,0x343135,0xa66238,0x697381,0x4b342c,0x393637],accent:0xe77b40},
 {id:'astral',base:4,p:[0x2b3b81,0x242c57,0xc0c9d7,0x4c6399,0x344266,0x293e7a],accent:0x5cc6de},
 {id:'ringmaster',base:4,p:[0x8f202a,0x292b37,0xe8b64b,0xb62833,0x303545,0x9c2639],accent:0xf9e2b3},
];
const rim=(b,c,y,w,d,z=0,r=.015)=>b.line(c,r,Array.from({length:41},(_,i)=>[w*sin(i*tau/40),y,z+d*cos(i*tau/40)]),{axis:[0,1,0],steps:40});
function star(b,c,x,y,z,r,points=5){b.patch(c,Array.from({length:points*2},(_,i)=>{const a=i*pi/points,t=i%2?r*.43:r;return [x+t*sin(a),y+t*cos(a),z];}),.021);}
function jewel(b,x,y,z,r,c){b.stud(brass,x,y,z,r,r,r*.3);b.oval(gold,.018,x,y,z+.025,r*.82,r*.82);b.stud(c,x,y,z+.035,r*.67,r*.67,r*.34,{finish:.75});}
function gear(b,x,y,z,r){
 b.oval(gold,.023,x,y,z,r*.76,r*.76);
 for(let i=0;i<10;i++){const a=i*tau/10;b.patch(brass,[[x+(r*.76)*sin(a-.11),y+(r*.76)*cos(a-.11),z],[x+r*sin(a-.10),y+r*cos(a-.10),z],[x+r*sin(a+.10),y+r*cos(a+.10),z],[x+r*.76*sin(a+.11),y+r*.76*cos(a+.11),z]],.018,gold,.006);}
 b.stud(steel,x,y,z,.034,.034,.028);
 for(let i=0;i<4;i++){const a=i*tau/4;b.line(brass,.016,[[x,y,z],[x+r*.72*sin(a),y+r*.72*cos(a),z]],{steps:4});}
}
function crown(b,p,theme){
 const c=p[5],trim=p[2];
 if(theme==='nomad'){
   b.loft(c,[row(.66,.39,.40),row(.75,.48,.45),row(.93,.49,.47,-.04),row(1.10,.28,.30,-.07),row(1.13,0,0,-.07)],{n:46,steps:24});
   for(let i=0;i<5;i++){
    const h=.71+i*.081;b.line(i%2?0xe4d1b0:0xc6a77e,.059,Array.from({length:45},(_,j)=>{const a=j*tau/44;return [(i===4?.39:.466)*sin(a),h+.045*sin(a+.6*i),(i===4?.39:.448)*cos(a)-.03];}),{axis:[0,1,0],steps:44});
   }sweep(b,c,[[-.36,.79,-.17,.075,.033],[-.52,.61,-.32,.09,.04],[-.63,.43,-.36,.05,.023],[-.67,.26,-.40,0]],{axis:[0,0,1]});return;
 }
 if(theme==='wizard'||theme==='jester'){
   b.loft(c,[row(.65,.39,.39),row(.72,.46,.44),row(.84,.45,.42,-.04),row(.94,.32,.34,-.06)],{n:40,steps:18});
   rim(b,trim,.72,.46,.44);
   if(theme==='wizard'){
     b.loft(c,[row(.72,.47,.46),row(.82,.39,.36),row(1,.30,.29,-.03),row(1.21,.19,.17,-.04,-.13),row(1.38,.11,.09,-.06,-.30),row(1.32,.06,.05,-.08,-.44),row(1.24,0,0,-.09,-.48)],{n:40,steps:24});
     b.loft(c,[row(.70,.56,.54),row(.74,.60,.57),row(.79,.46,.44)],{warp:([x,y,z,l])=>[x,y+.07*cos(Math.atan2(x,z)),z,l]});
     star(b,gold,-.48,1.19,-.06,.085);
     star(b,trim,.07,.98,.34,.12);
   }else for(const s of sides){
     sweep(b,s<0?0x1f727c:0x8e303d,[[s*.18,.88,-.03,.23,.25],[s*.34,1.13,-.04,.21,.22],[s*.51,1.19,-.05,.15,.15],[s*.63,1.07,-.03,.08,.09],[s*.65,.92,.03,.025,.025]],{axis:[0,0,1],n:24,steps:24});b.stud(gold,s*.65,.89,.04,.077,.08,.077);
   }return;
 }
 if(theme==='pharaoh'){
   b.loft(c,[row(.68,.40,.41),row(.77,.48,.45),row(1.05,.38,.4,-.035),row(1.13,0,0,-.045)],{n:48,steps:28});
   for(const s of sides)b.grid(c,18,18,(u,v)=>[s*(.38+.24*v+.055*sin(u*pi)),.97-.56*v,-.30+.67*u-.08*v],false,s===1);
   for(let i=0;i<5;i++)for(const s of sides){const v=i/5;b.line(gold,.032,Array.from({length:13},(_,j)=>[s*(.38+.24*v+.055*sin(j*pi/12)),.94-.56*v,-.30+.67*j/12-.08*v]));}
   for(let j=0;j<4;j++){
    const y=.79+j*.068,w=.475-j*.027,d=.442-j*.024;
    b.grid(gold,36,3,(u,v)=>{const a=u*tau;return [w*sin(a),y+v*.026,d*cos(a)-.014]},true,false,.65);
   }
   rim(b,gold,.76,.48,.45);jewel(b,0,.88,.47,.096,0x2e8ed6);return;
 }
 if(theme==='samurai'||theme==='knight'){
   b.loft(c,[row(.68,.405,.42),row(.78,.48,.47),row(.94,.42,.42,-.04),row(1.10,.1,.10,-.07),row(1.12,0,0,-.07)],{n:44,steps:22,finish:.9});
   rim(b,gold,.76,.48,.47);
   for(const s of sides)if(theme==='samurai'){
     for(let i=0;i<3;i++)b.patch(0x902b27,[[s*.42,.78-i*.095,.20],[s*(.55+i*.045),.75-i*.095,.17],[s*(.59+i*.045),.67-i*.095,-.19],[s*.43,.68-i*.095,-.2]],.035,gold,.013);
     sweep(b,gold,[[s*.06,.93,.42,.085,.035],[s*.24,1.07,.37,.11,.035],[s*.37,1.23,.30,.055,.025],[s*.49,1.25,.24,0]],{axis:[0,0,1],n:12});
   }else{
     b.line(steel,.034,[[s*.44,.77,.11],[s*.45,.71,.32],[s*.30,.84,.44]]);
     sweep(b,0x315db1,[[s*.03,1.06,-.06,.085,.10],[s*.09,1.24,-.13,.09,.12],[s*.16,1.30,-.26,.07,.09],[s*.25,1.21,-.34,0]],{axis:[0,0,1]});
   }
   if(theme==='samurai'){
     b.sweep(gold,[[-.42,1.12,.37,.033,.035],[-.28,.99,.44,.078,.040],[0,.94,.48,.105,.045],[.28,.99,.44,.078,.040],[.42,1.12,.37,.033,.035]],{axis:[0,0,1],steps:30,n:16,finish:.92});
     jewel(b,0,.99,.46,.086,0xc92725);
   }else star(b,gold,0,.87,.46,.075);
   return;
 }
 if(theme==='coral'||theme==='astral'){
   b.loft(c,[row(.68,.40,.40),row(.73,.47,.46),row(.83,.46,.44),row(.88,.40,.40)],{n:42,steps:18,finish:theme==='astral'?1:0});rim(b,trim,.75,.49,.46);
   for(const s of sides)for(let i=0;i<4;i++){
     const a=s*(.28+.36*i),x=.46*sin(a),z=.43*cos(a);
     if(theme==='coral'){
      const col=i%2?0xf49c66:0xdc643e;sweep(b,col,[[x,.83,z,.037],[x+s*.057,.97,z-.025,.045],[x+s*.096,1.11,z-.050,.023],[x+s*.13,1.14,z-.05,0]],{axis:[0,0,1]});b.line(col,.033,[[x,.91,z],[x-s*.08,1.02,z+.01]]);
     }else star(b,gold,x,.98+.06*sin(i),z,.062);
   }
   if(theme==='coral'){b.patch(cream,[[-.12,.87,.45],[.12,.87,.45],[.20,1.09,.43],[.10,1.19,.39],[-.10,1.19,.39],[-.2,1.09,.43]],.06,gold);for(let j=-3;j<=3;j++)b.line(0xedb980,.011,[[0,.87,.52],[j*.048,1.15,.48]]);}
   else {
    for(const s of sides)sweep(b,gold,[[s*.025,.85,.48,.060,.04],[s*.18,.95,.46,.085,.05],[s*.23,1.10,.41,.05,.025],[s*.16,1.24,.39,0]],{axis:[0,0,1]});
    jewel(b,0,.87,.48,.067,0x72dffc);
   }return;
 }
 const tall=theme==='ringmaster',wide=theme==='ranger'||theme==='explorer'||theme==='clockwork';
 b.loft(c,tall?[row(.70,.40,.41),row(.74,.46,.44),row(1.14,.43,.40,-.03),row(1.17,.43,.4,-.03),row(1.18,0,0,-.03)]:
    [row(.68,.40,.40),row(.76,.47,.46),row(.91,.44,.42,-.03),row(1.06,.29,.29,-.06),row(1.10,0,0,-.06)],{n:46,steps:23});
 if(wide||tall)b.loft(c,[row(.67,.44,.43),row(.69,wide?.65:.55,wide?.63:.54,-.02),row(.73,wide?.67:.57,wide?.64:.55,-.02),row(.77,.47,.46)],
   {warp:([x,y,z,l])=>[x,y+(theme==='ranger'?.18:theme==='clockwork'?.20:.035)*Math.pow(Math.abs(x)/.66,2)+.015*z,z,l]});
 else if(theme==='lumberjack'||theme==='aurora'){
   rim(b,cream,.71,.45,.46,0,.07);
   if(theme==='aurora'){b.loft(cream,[row(.69,.43,.44),row(.78,.49,.47),row(.86,.474,.445),row(.89,.41,.40)],{n:38,steps:20,grain:1.55});for(const side of sides)sweep(b,cream,[[side*.42,.76,-.02,.08,.105],[side*.47,.60,-.04,.091,.13],[side*.47,.43,-.06,.054,.09],[side*.45,.41,-.06,0]],{axis:[0,0,1]});star(b,0x75d4c6,0,.84,.43,.08,6);}
   if(theme==='lumberjack')for(let i=0;i<4;i++)b.line(0x2d2529,.018,Array.from({length:37},(_,j)=>{const a=j*tau/36,r=.445-.028*i;return[r*sin(a),.78+i*.065,r*cos(a)-.02]}),{axis:[0,1,0],steps:36});
   if(theme==='lumberjack')for(const s of sides)sweep(b,cream,[[s*.43,.77,-.01,.075,.11],[s*.48,.63,-.07,.095,.15],[s*.50,.48,-.10,.065,.10],[s*.48,.46,-.12,0]],{axis:[0,1,0]});
 }else if(theme==='smith'){
   for(const s of sides){b.stud(brass,s*.17,.87,.445,.13,.12,.045);b.oval(gold,.021,s*.17,.87,.477,.105,.10);b.stud(0x394c55,s*.17,.87,.483,.083,.079,.034,{finish:1});}
 }
 rim(b,theme==='ranger'?leather:trim,.77,.47,.46,0,.027);
 if(theme==='clockwork'){
   for(const side of sides){b.stud(brass,side*.15,.87,.45,.116,.111,.049);b.oval(gold,.018,side*.15,.87,.487,.095,.091);b.stud(0x354c50,side*.15,.87,.49,.076,.075,.027,{finish:.85});}
   b.line(leather,.034,[[-.05,.865,.49],[0,.89,.50],[.05,.865,.49]]);
 }
 if(theme==='ranger'||theme==='ringmaster')star(b,gold,0,.92,.432,.1);
 if(theme==='ringmaster')sweep(b,cream,[[-.34,.92,.15,.085,.017],[-.5,1.16,.0,.08,.021],[-.62,1.24,-.12,.05,.014],[-.68,1.27,-.19,0]],{axis:[0,0,1]});
 if(theme==='explorer')b.line(leather,.024,[[-.33,.79,.35],[0,.78,.47],[.33,.79,.35]]);
}
function front(b,c,x,y,z=.43,w=.18,h=.20){b.patch(c,[[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]],.03,gold,.008);}
function mantle(b,c,trim,len=.95){
 b.grid(c,38,20,(u,v)=>{const a=(u-.5)*3.6,r=.52+.16*v+.09*sin(a*6)*v;return [r*sin(a),.83-len*v+.05*cos(a*6)*v,-.10-r*cos(a)];},false,true);
 for(const u of [0,1])b.line(trim,.018,Array.from({length:17},(_,i)=>{const a=(u-.5)*3.6,v=i/16,r=.52+.16*v+.09*sin(a*6)*v;return [r*sin(a),.83-len*v+.05*cos(a*6)*v,-.10-r*cos(a)];}));
}
export function newHeadwear(b,design){crown(b,design.p,design.id);}
export function newRegalia(b,design){
 const {id,p,accent}=design,trim=p[2];
 if(id==='explorer'){
   for(const s of sides){front(b,0x67744a,s*.22,.56,.37,.135,.105);b.patch(trim,[[s*.08,.64,.41],[s*.34,.64,.40],[s*.31,.55,.43],[s*.12,.55,.43]],.018);b.line(leather,.042,[[s*.35,.92,.16],[s*.35,.75,.34],[s*.26,.17,.38]]);}
   sweep(b,0x95856c,[[-.48,.70,-.34,.13,.15],[0,.77,-.40,.15,.15],[.50,.77,-.35,.14,.14]],{axis:[0,1,0],n:20});jewel(b,-.22,.13,.44,.08,cream);
 }else if(id==='nomad'){
   for(let i=0;i<3;i++)b.line(0xcaaa7e,.046,[[-.43,.84-i*.06,.33],[-.17,.76-i*.06,.43],[.19,.82-i*.06,.40],[.43,.86-i*.06,.26]]);
   mantle(b,accent,trim,.87);for(let j=0;j<6;j++)b.line(trim,.013,[[-.54,-.28+j*.09,.05],[-.35,-.22+j*.09,.33],[.04,-.13+j*.09,.40]]);
 }else if(id==='clockwork'){
   mantle(b,p[0],gold,1.03);gear(b,.21,.57,.44,.17);gear(b,-.25,.18,.40,.09);b.line(gold,.013,[[.28,.29,.418],[.18,.14,.45],[-.14,.12,.41],[-.24,.18,.42]]);jewel(b,-.24,.19,.44,.069,cream);
 }else if(id==='knight'){
   mantle(b,accent,gold,1.05);
   b.patch(0x7284a2,[[-.39,.70,.33],[0,.88,.38],[.39,.70,.33],[.29,.28,.38],[0,.22,.43],[-.29,.28,.38]],.05,gold,.022);
   b.patch(accent,[[-.20,.68,.437],[.20,.68,.437],[.19,.36,.44],[0,.24,.45],[-.19,.36,.44]],.035,gold,.015);
   star(b,gold,0,.52,.48,.12);for(const s of sides)for(let j=0;j<3;j++)front(b,steel,s*.27,.07-j*.11,.35,.17,.06);
 }else if(id==='samurai'){
   for(let i=0;i<6;i++){
     const y=.74-i*.12;b.patch(i%2?0x922b27:0xaf3d30,[[-.38,y,.36],[.38,y,.36],[.36,y-.101,.39],[-.36,y-.101,.39]],.043,brass,.012);for(const s of sides)b.line(gold,.012,[[s*.15,y,.414],[s*.15,y-.10,.42]]);
   }
   for(let n=0;n<3;n++)b.line(cream,.025,[[-.45,.15+n*.025,.34],[0,.13+n*.025,.42],[.45,.15+n*.025,.34]]);
 }else if(id==='wizard'||id==='astral'){
   mantle(b,p[0],trim,1.13);
   for(const side of sides){
    b.grid(p[0],24,20,(u,v)=>{const a=side*(.14+u*1.75),r=.57+.13*v+.055*sin(a*6)*v;return [r*sin(a),-.06-.47*v+.04*cos(a*3),r*.66*cos(a),.93+.08*sin(a*8)];},false,side<0);
    for(const v of [0,1])b.line(trim,.019,Array.from({length:26},(_,j)=>{const a=side*(.14+j/25*1.75),r=.57+.13*v+.055*sin(a*6)*v;return [r*sin(a),-.06-.47*v+.04*cos(a*3),r*.66*cos(a)];}));
   }
   b.patch(p[3],[[-.44,.91,.25],[0,.72,.43],[.44,.91,.25],[.34,.61,.38],[0,.53,.45],[-.34,.61,.38]],.028,trim,.019);
   jewel(b,0,.69,.47,.102,accent);
   for(const s of sides)for(let j=0;j<4;j++)star(b,trim,s*(.14+.12*(j%2)),.40-j*.16,.41,.03+j*.009, id==='astral'?4:5);
 }else if(id==='coral'){
   for(let i=0;i<12;i++){const a=i*2.399, x=.30*sin(a),y=.48+.25*cos(a);b.stud(i%3?0xe2874c:cream,x,y,.42,.062,.055,.035);}
   for(const s of sides)sweep(b,0xef975c,[[s*.31,.67,.31,.04],[s*.45,.81,.31,.053],[s*.53,.91,.30,.03],[s*.60,.94,.25,0]],{axis:[0,0,1]});
   jewel(b,0,.16,.42,.10,0xe8aa60);for(const s of sides)b.line(0x4e964a,.035,[[s*.13,.17,.43],[s*.23,-.03,.40],[s*.26,-.15,.39]]);
 }else if(id==='ranger'){
   mantle(b,p[0],trim,.91);b.patch(accent,[[-.28,.96,.24],[.28,.96,.24],[.21,.77,.39],[0,.69,.43],[-.21,.77,.39]],.055);
   star(b,gold,.26,.70,.42,.105);for(let i=0;i<3;i++)b.stud(brass,-.30+i*.10,.13,.42,.049,.075,.044);
 }else if(id==='lumberjack'){
   // plaid with cloth bands following the jacket front, real stitching and suspenders.
   for(let i=0;i<4;i++){const y=.32+i*.145;b.line(accent,.040,[[-.41,y,.326],[-.22,y,.38],[0,y,.398],[.22,y,.38],[.41,y,.326]]);}
   for(const s of sides){for(let j=1;j<3;j++)b.line(accent,.036,[[s*j*.14,.88,.27],[s*j*.15,.70,.378],[s*j*.145,.39,.383],[s*j*.15,.23,.35]]);b.line(leather,.049,[[s*.32,.94,.16],[s*.29,.68,.40],[s*.24,.18,.39]]);b.stud(gold,s*.25,.30,.425,.054,.065,.025);}
 }else if(id==='jester'){
   for(let j=0;j<4;j++)for(const s of sides){const x=s*.20,y=.70-j*.16;b.patch(j%2===0?accent:0x184d64,[[x,y+.09,.42],[x+.10,y,.42],[x,y-.09,.42],[x-.10,y,.42]],.012,trim,.007);}
   for(let i=0;i<16;i++){const a=i*tau/16;b.stud(cream,.34*sin(a),.96-.04*cos(a*3),.31*cos(a),.083,.055,.071);}
   for(let i=0;i<3;i++)b.stud(gold,0,.70-i*.19,.44,.045);
 }else if(id==='aurora'){
   mantle(b,0x244b69,trim,.76);
   for(const s of sides){b.line(cream,.063,[[s*.14,.98,.15],[s*.37,.84,.30],[s*.27,.72,.42]]);for(let j=0;j<3;j++)b.line(accent,.024,[[s*.32,.80-j*.035,.31],[s*.13,.74-j*.045,.405],[0,.64-j*.04,.43]]);}
   for(let i=0;i<3;i++){b.patch(leather,[[-.14,.69-i*.17,.42],[.14,.69-i*.17,.42],[.14,.64-i*.17,.42],[-.14,.64-i*.17,.42]],.02,brass);}
 }else if(id==='pharaoh'){
   for(let i=0;i<3;i++){const w=.27+i*.09;b.line(i%2?accent:gold,.046,Array.from({length:25},(_,k)=>{const a=(k-12)*.11;return [w*sin(a),.89-(.095+i*.075)*cos(a),.10+w*cos(a)];}));}
   b.patch(accent,[[-.16,.14,.41],[.16,.14,.41],[.14,-.35,.36],[-.14,-.35,.36]],.025,gold,.019);jewel(b,0,.13,.47,.107,0x1a71c4);
 }else if(id==='smith'){
   b.patch(0x573829,[[-.35,.75,.39],[.35,.75,.39],[.39,-.26,.34],[-.39,-.26,.34]],.045,brass,.016);
   for(const s of sides){b.line(leather,.043,[[s*.34,.92,.15],[s*.24,.74,.42]]);b.oval(gold,.017,s*.24,.73,.45,.045,.056);}
   b.line(accent,.019,[[-.22,.42,.454],[-.08,.60,.455],[0,.46,.455],[.10,.55,.455],[.25,.41,.455]]);
   front(b,p[4],0,.06,.43,.22,.12);
 }else if(id==='ringmaster'){
   mantle(b,p[0],gold,1.05);
   for(const s of sides){b.patch(gold,[[s*.43,.88,.28],[s*.59,.83,.20],[s*.52,.74,.24],[s*.38,.78,.31]],.055,brass);for(let i=0;i<5;i++)b.line(gold,.018,[[s*(.40+i*.035),.81,.31-i*.015],[s*(.40+i*.035),.72,.32-i*.015]]);}
   b.patch(accent,[[-.12,.96,.32],[.12,.96,.32],[.085,.72,.43],[-.085,.72,.43]],.025);
   for(const s of sides)b.patch(0xb52b36,[[0,.81,.46],[s*.16,.87,.45],[s*.16,.75,.45]],.035,gold,.007);
   for(let j=0;j<3;j++)b.stud(gold,0,.62-j*.15,.44,.042);
 }
}
export function newSleeveDetails(b,design){
 if(design.id==='samurai'||design.id==='knight'){
   const p=design.p,c=design.id==='knight'?steel:0x9d322a;
   b.loft(c,[row(-.175,.243,.27),row(-.12,.285,.30),row(.035,.277,.29),row(.14,.186,.20)],{n:36,steps:12,finish:.72});
   for(let j=0;j<3;j++)rim(b,gold,-.15+j*.084,.266,.284,0,.015);
   if(design.id==='knight')b.loft(steel,[row(-.08,.27,.28),row(.005,.33,.32),row(.09,.29,.29),row(.17,.18,.18)],{n:36,steps:16,finish:.9});
   else for(let i=0;i<2;i++)b.loft(0x9d322a,[row(-.10-i*.09,.275,.285),row(-.065-i*.09,.31,.32),row(-.025-i*.09,.277,.286)],{n:28,steps:8,finish:.62});
   for(let j=0;j<4;j++){const a=j*tau/4;b.stud(brass,.28*sin(a),-.08,.296*cos(a),.019,.019,.019);}
 }else if(design.id==='coral'){
   for(let j=0;j<6;j++){const a=j*tau/6,x=.249*sin(a),z=.249*cos(a);sweep(b,0xf68e55,[[x,-.05,z,.045],[x*1.17,.05,z*1.17,.043],[x*1.32,.13,z*1.3,.027],[x*1.43,.23,z*1.43,0]],{n:12,axis:[0,1,0]});b.line(0xeb9059,.026,[[x*1.20,.085,z*1.20],[x*1.38,.16,z*1.38],[x*1.60,.185,z*1.51]]);}
 }else if(design.id==='jester'){
   for(let j=0;j<4;j++){const a=j*tau/4;b.grid(j%2?0x96383f:0x25798a,12,12,(u,v)=>{const angle=a+u*pi/2,w=.24+.05*sin(v*pi);return [w*sin(angle),-.10+.25*v,w*cos(angle)];},false);}
 }else if(design.id==='ringmaster'){
   b.loft(gold,[row(-.085,.243,.25),row(-.06,.29,.30),row(.045,.283,.29),row(.09,.23,.24)],{n:36,steps:12,finish:.85});
   for(let j=0;j<11;j++){const a=j*tau/11;b.line(gold,.014,[[.275*sin(a),-.05,.278*cos(a)],[.297*sin(a),-.14,.30*cos(a)]]);}
 }else if(design.id==='aurora'){
   rim(b,0xc0e7dd,-.40,.251,.253,0,.047);
 }else if(design.id==='lumberjack'){
   for(let j=0;j<3;j++)rim(b,design.accent,-.31+j*.09,.225,.24,0,.024);
 }
}

function splitHem(b,c,trim,length,width=.63,depth=.45){
 for(const side of sides){
  const surface=(u,v)=>{const a=side*(.17+u*2.12),w=.46+(width-.46)*v,d=.335+(depth-.335)*v;
    return [w*sin(a),.105-length*v+.025*sin(a*4)*v,d*cos(a)-.045*v,1+.09*sin(10*a)*v];};
  b.grid(c,34,18,surface,false,side<0);
  for(const u of [0,1])b.line(trim,.015,Array.from({length:19},(_,j)=>surface(u,j/18)),{steps:18});
  b.line(trim,.018,Array.from({length:35},(_,j)=>surface(j/34,1)),{steps:34});
 }
}
export function portraitRefinements(b,d){
 const {id,p,accent}=d,trim=p[2];
 // Long split tails stay behind/alongside the legs, leaving a front opening for walking.
 const tails={nomad:[0x9c6947,.51,.63,.43],clockwork:[p[0],.66,.63,.46],knight:[0x3152a2,.47,.62,.42],samurai:[0x862b2b,.37,.61,.45],wizard:[p[0],.69,.69,.47],coral:[p[0],.50,.64,.47],ranger:[p[0],.65,.64,.45],aurora:[p[0],.49,.60,.43],pharaoh:[0xe5d6b6,.47,.57,.43],astral:[p[0],.67,.66,.45],ringmaster:[p[0],.66,.63,.43]};
 if(tails[id]){const [c,len,w,z]=tails[id];splitHem(b,c,trim,len,w,z);}
 const rivet=(x,y,z,c=brass)=>b.stud(c,x,y,z,.025,.025,.018);
 const stitch=(c,pts)=>b.line(c,.008,pts,{steps:12,n:5});
 if(id==='explorer'){
   // Slanted leather bag with flap and buckle; collar trim.
   front(b,leather,-.40,.075,.34,.15,.158);front(b,0x8f623d,-.40,.14,.39,.148,.07);rivet(-.40,.095,.42);
   for(const s of sides)stitch(cream,[[s*.12,.95,.25],[s*.22,.85,.39],[s*.31,.77,.40]]);
 }else if(id==='nomad'){
   jewel(b,-.29,.76,.43,.079,gold);
   for(let i=0;i<3;i++)b.line(0x936b49,.017,[[-.41,-.05+i*.057,.33],[0,-.11+i*.057,.42],[.41,-.05+i*.057,.33]]);
 }else if(id==='clockwork'){
   for(const s of sides){b.patch(gold,[[s*.37,.91,.23],[s*.56,.86,.20],[s*.51,.76,.26],[s*.35,.81,.31]],.043,brass,.014);for(let i=0;i<5;i++)b.line(gold,.014,[[s*(.39+i*.022),.81,.30],[s*(.40+i*.022),.72,.32]]);}
   jewel(b,.17,.13,.45,.101,cream);b.line(sole,.012,[[.17,.13,.51],[.215,.18,.51]]);
 }else if(id==='knight'){
   for(const s of sides)for(let j=0;j<4;j++)rivet(s*.26,.61-j*.085,.45);
   for(const s of sides)star(b,gold,s*.28,-.07,.40,.065,4);
 }else if(id==='samurai'){
   for(let j=0;j<4;j++)b.line(cream,.024,[[-.28,.12+j*.023,.41],[0,.074+j*.023,.45],[.28,.12+j*.023,.41]]);
   for(const s of sides)for(let j=0;j<3;j++)front(b,j%2?0x8b2d2c:0xa14133,s*.29,-.035-j*.084,.35,.16,.038);
 }else if(id==='wizard'){
   for(const s of sides)for(let j=0;j<4;j++)star(b,0xbcc9ec,s*(.28+.05*(j%2)),.31-j*.16,.42,.04,5);
   jewel(b,-.23,.11,.456,.085,0x4c86dd);
 }else if(id==='coral'){
   for(const s of sides)for(let j=0;j<5;j++){const y=.54-j*.087,x=s*(.08+.045*(j%2));b.line(0x5ab2aa,.014,[[x-.055,y,.435],[x,y-.045,.45],[x+.055,y,.435]]);}
   jewel(b,0,.61,.49,.094,0xffe0b2);
 }else if(id==='ranger'){
   for(const s of sides)stitch(0xd7a568,[[s*.36,.72,.27],[s*.39,.37,.38],[s*.43,.07,.36],[s*.40,-.30,.31]]);
   star(b,gold,.26,.67,.456,.105);
 }else if(id==='lumberjack'){
   for(let j=0;j<3;j++)b.line(0xb24842,.024,[[-.37,.43-j*.12,.36],[0,.43-j*.12,.405],[.37,.43-j*.12,.36]]);
   for(const s of sides)rivet(s*.24,.35,.433,gold);
 }else if(id==='jester'){
   for(const s of sides)for(let i=0;i<3;i++)b.stud(gold,s*(.22+i*.075),-.12,.33,.047,.048,.043);
   for(let i=0;i<10;i++){const a=i*tau/10;b.stud(cream,.30*sin(a),.90-.04*cos(a),.32*cos(a),.076,.057,.065);}
 }else if(id==='aurora'){
   for(const s of sides)for(let j=0;j<3;j++)star(b,0x8af2cf,s*(.20+j*.036),.32-j*.19,.418,.052,6);
   for(const s of sides)b.line(cream,.055,[[s*.13,.95,.19],[s*.36,.85,.28],[s*.29,.74,.36],[s*.08,.70,.44]]);
 }else if(id==='pharaoh'){
   for(let j=0;j<3;j++)b.line(gold,.027,[[-.27,.82-j*.065,.32],[0,.75-j*.065,.45],[.27,.82-j*.065,.32]]);
   b.line(gold,.023,[[0,.04,.45],[0,-.23,.43]]);b.oval(gold,.021,0,.02,.461,.052,.063);
   b.line(gold,.018,[[-.08,-.06,.45],[.08,-.06,.45]]);
 }else if(id==='smith'){
   for(const s of sides)front(b,0x4c3027,s*.21,-.08,.42,.11,.085);
   for(const s of sides)for(let j=0;j<3;j++)rivet(s*.33,.56-j*.17,.43);
 }else if(id==='astral'){
   for(const s of sides)for(let j=0;j<4;j++)star(b,gold,s*(.22+.066*(j%2)),.36-j*.18,.43,.049,4);
   star(b,gold,0,.72,.50,.14,4);jewel(b,0,.72,.512,.065,0x5cc6de);
 }else if(id==='ringmaster'){
   for(const s of sides){b.patch(cream,[[0,.81,.46],[s*.14,.862,.459],[s*.14,.754,.459]],.028,gold,.008);
   for(let j=0;j<3;j++)b.line(gold,.015,[[s*.31,.61-j*.17,.423],[s*.41,.65-j*.17,.38],[s*.36,.68-j*.17,.41]]);}
 }
}
export function portraitBootDetails(b,d){
 if(d.id==='samurai'||d.id==='knight'){
  for(let j=0;j<3;j++)front(b,d.id==='samurai'?0x9d322a:steel,0,-1.11+j*.103,.233,.13,.037);
 }else if(d.id==='jester'){
  // Rounded gilded boot tip with a bell, no detached foot.
  b.stud(d.accent,0,-1.27,.43,.15,.089,.15);b.stud(gold,0,-1.185,.46,.046,.046,.042);
 }else if(d.id==='pharaoh'){
  for(let j=0;j<3;j++)rim(b,gold,-1.12+j*.07,.20,.22,0,.015);
 }else if(d.id==='astral'){
  star(b,gold,0,-1.10,.24,.082,4);jewel(b,0,-1.10,.264,.041,0x5cc6de);
 }
}
