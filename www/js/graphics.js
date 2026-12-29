// Presets describe a rendering budget, never touch simulation parameters.
// All rendering batches are allocated once at startup, then only their budgets,
// intensities and canvas ratio change. One small phase per frame/interval.
export const GRAPHICS=Object.freeze([
  {name:'Low',desc:'Akıcı temel görünüm · en az GPU yükü',density:1.65,pixels:2_900_000,shadow:.39,soft:0,contact:0,light:0,fx:0},
  {name:'Medium',desc:'Yumuşak çift gölgeler · daha zengin ışık ve efektler',density:1.90,pixels:3_450_000,shadow:.35,soft:.21,contact:.12,light:.32,fx:1},
  {name:'High',desc:'Daha keskin görüntü · güçlü hacim, parçacıklar ve ışık izleri',density:2.20,pixels:4_300_000,shadow:.31,soft:.31,contact:.20,light:.66,fx:2},
  {name:'Ultra',desc:'En yüksek ayrıntı · zengin ışık, yumuşak gölge ve yoğun efektler',density:2.50,pixels:5_500_000,shadow:.28,soft:.39,contact:.28,light:1,fx:3},
].map(Object.freeze));
export const graphicsLevel=n=>Number.isFinite(+n)?Math.max(0,Math.min(3,Math.round(+n))):0;
const lerp=(a,b,t)=>a+(b-a)*t;
export class GraphicsTransition {
  constructor(apply,level=0){this.apply=apply;this.level=graphicsLevel(level);this.target=this.level;this.current={...GRAPHICS[this.level]};this.queue=[];this.index=0;this.started=0;}
  change(level,now=performance.now()){
    level=graphicsLevel(level);
    if(level===this.target && this.queue.length)return false;
    if(level===this.level && !this.queue.length)return false;
    this.target=level;this.index=0;this.started=now;
    const from={...this.current},to=GRAPHICS[level],n=4;
    // Shadow first even when decreasing quality. Then lighting, resolution,
    // followed by particle counts. Four small interpolation steps per phase.
    const phases=[['Gölge',['shadow','soft','contact']],['Işık',['light']],['Çözünürlük',['density','pixels']],['Efektler',['fx']]];
    this.queue=phases.flatMap(([label,keys])=>Array.from({length:keys[0]==='fx'?3:n},(_,j)=>{
      const t=(j+1)/(keys[0]==='fx'?3:n);
      return {label,values:Object.fromEntries(keys.map(k=>[k,k==='fx'?Math.round(lerp(from[k],to[k],t)):lerp(from[k],to[k],t)]))};
    }));
    this.total=this.queue.length;return true;
  }
  tick(now){
    if(!this.queue.length||now-this.started<90)return;
    const next=this.queue.shift();this.started=now;this.index++;
    Object.assign(this.current,next.values);
    this.apply(next.label,this.current,this.index/this.total);
    if(!this.queue.length)this.level=this.target;
  }
}
