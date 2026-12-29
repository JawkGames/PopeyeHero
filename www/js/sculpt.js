import * as T from '../lib/three.module.js';

export const {sin,cos,abs,sqrt,PI:pi}=Math, tau=2*pi;
export const mix=(a,b,t)=>a+(b-a)*t, clamp=x=>Math.min(1,Math.max(0,x));
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const gold=0xffc554, brass=0xb17435, steel=0xa0a9b6, leather=0x65372a, sole=0x281d26, cream=0xffedcd;
export const sides=[-1,1];
const metals=new Set([gold,brass,steel,0x61718a,0x454459,0xcb8148,0xffdf89,0xd2a26e]);
const colors=new Map();
function color(c){
  if(!colors.has(c))colors.set(c,new T.Color(c));
  return colors.get(c);
}

// Nonuniform design stations along a seam, interpolated in local coordinates.
export function sample(rows,t){
  const n=rows.length-1,x=clamp(t)*n,i=Math.min(n-1,Math.floor(x)),u=x-i;
  const a=rows[Math.max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,n)];
  return b.map((v,j)=>v+.5*u*(c[j]-a[j]+u*(2*a[j]-5*v+4*c[j]-d[j]+u*(3*(v-c[j])+d[j]-a[j]))));
}

// One indexed batch per rigid bone. Finish and microstructure share the UV
// channel, so changing between cloth, leather and brass needs no draw split.
export class Sculpt {
  p=[]; c=[]; f=[]; idx=[];
  grid(col,n,m,fn,wrap=true,flip=false,finish=metals.has(col)?1:0,grain=.65){
    const base=this.p.length/3,w=n+(wrap?0:1),tint=color(col);
    for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
      const [x,y,z,light=1]=fn(i/n,j/m);
      this.p.push(x,y,z);this.c.push(tint.r*light,tint.g*light,tint.b*light);
      this.f.push(finish,grain);
      if(j<m&&i<n){
        const a=base+j*w+i,b=base+j*w+(i+1)%w;
        if(flip)this.idx.push(a,a+w,b,b,a+w,b+w);
        else this.idx.push(a,b,a+w,b,b+w,a+w);
      }
    }
  }
  // [height, half width, half depth, depth offset, lateral offset, shade]
  loft(col,rows,{n=32,steps=(rows.length-1)*2,shape=1,warp,finish,grain}={}){
    const sp=x=>Math.sign(x)*Math.pow(abs(x),shape);
    this.grid(col,n,steps,(u,v)=>{
      const [y,w,d,z=0,x=0,l=1]=sample(rows,v),a=u*tau;
      const p=[x+sp(sin(a))*w,y,z+sp(cos(a))*d,l];
      return warp?warp(p,a,v):p;
    },true,false,finish,grain);
  }
  // Variable-radius sweep with parallel transport. A width or depth of zero
  // tapers the ends of cloth ties, fingers and ornamental reliefs.
  sweep(col,rows,{n=10,steps=(rows.length-1)*3,axis=[1,0,0],shape=1,finish,grain,warp}={}){
    const pts=Array.from({length:steps+1},(_,i)=>sample(rows,i/steps));
    let x=V(...axis),z;
    this.grid(col,n,steps,(u,v)=>{
      const k=Math.round(v*steps),[a,b,c,w,d=w,l=1]=pts[k];
      if(!u){
        const y=V(...pts[Math.min(steps,k+1)]).sub(V(...pts[Math.max(0,k-1)])).normalize();
        if(abs(x.dot(y))>.999)x=abs(y.z)<.9?V(0,0,1):V(0,1,0);
        z=x.clone().cross(y).normalize();x=y.cross(z).normalize();
      }
      const angle=u*tau,sp=t=>Math.sign(t)*Math.pow(abs(t),shape);
      const s=sp(sin(angle))*w,t=sp(cos(angle))*d;
      const p=[a+x.x*s+z.x*t,b+x.y*s+z.y*t,c+x.z*s+z.z*t,l];
      return warp?warp(p,angle,v):p;
    },true,false,finish,grain);
  }
  line(col,r,pts,opts={}){
    this.sweep(col,pts.map(([x,y,z])=>[x,y,z,r]),{n:7,steps:Math.max(4,pts.length*2),...opts});
  }
  stud(col,x,y,z,w,h=w,d=.5*w,opts={}){
    this.grid(col,opts.n||14,opts.m||8,(u,v)=>{
      const a=tau*u,b=pi*(v-.5);
      return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b),.84+.2*v];
    },true,false,opts.finish,.25);
  }
  oval(col,r,x,y,z,w,h,opts={}){
    this.line(col,r,Array.from({length:29},(_,i)=>[x+w*sin(tau*i/28),y+h*cos(tau*i/28),z]),{axis:[0,0,1],steps:28,...opts});
  }
  // Convex inset plaque, raised corners and a soft bevel.
  patch(col,pts,h=.018,trim=0,r=.012){
    const center=[0,1,2].map(k=>pts.reduce((s,p)=>s+p[k],0)/pts.length);
    const edge=pts.flatMap((p,i)=>[.1,.9].map(t=>p.map((a,j)=>mix(a,pts[(i+1)%pts.length][j],t))));
    const flip=pts.reduce((s,[x,y],i)=>s+x*pts[(i+1)%pts.length][1]-y*pts[(i+1)%pts.length][0],0)<0;
    this.grid(col,edge.length,4,(u,v)=>{
      const p=edge[Math.round(u*edge.length)],k=[0,.045,.14,.55,1][v*4];
      return [mix(p[0],center[0],k),mix(p[1],center[1],k),mix(p[2],center[2],k)+h*[0,.76,.95,1,1][v*4],.66+.34*clamp(v*4)];
    },true,flip);
    if(trim)this.line(trim,r,[...edge,edge[0]].map(([x,y,z])=>[x,y,z+h*.52]),{axis:[0,0,1]});
  }
  geo(){
    const g=new T.BufferGeometry();
    for(const [name,data,size] of [['position',this.p,3],['color',this.c,3],['uv',this.f,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(this.idx);g.computeVertexNormals();contact(g);
    return g;
  }
}

// Keep the game's lighting. Add a broad studio reflection on polished edges,
// cloth grain in object space and a warm grazing light on skin.
export function studioMaterial(){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    const vars='varying vec2 finish; varying vec3 localP;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfinish=uv; localP=position;');
    shader.fragmentShader=vars+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float polish=max(finish.x,0.0), skin=max(-finish.x,0.0);
        roughnessFactor=mix(0.64,0.31,polish);
        vec3 cell=fract(floor(localP*235.0)*vec3(.1031,.11369,.13787));
        cell+=dot(cell,cell.yzx+19.19);
        float grain=fract((cell.x+cell.y)*cell.z)-.5;
        // Fade weave as the projected thread width falls below one pixel.
        vec3 pixel=fwidth(localP);
        float detail=1.-smoothstep(.003,.016,max(pixel.x,max(pixel.y,pixel.z)));
        float weave=sin(dot(localP,vec3(404.,155.,186.)))*sin(dot(localP,vec3(-288.,474.,119.)));
        diffuseColor.rgb*=1.+detail*finish.y*(grain*.23+weave*.058*(1.-skin));`)
      .replace('#include <opaque_fragment>',`
        float edge=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
        vec3 refl=reflect(-normalize(vViewPosition),normal);
        float lightbox=smoothstep(.84,.99,dot(refl,normalize(vec3(-.54,.65,.6))));
        float band=pow(max(0.,1.-abs(refl.y-.25)),7.);
        outgoingLight+=polish*(vec3(.11)+.84*diffuseColor.rgb)*(lightbox+band*.52+edge*.52);
        outgoingLight+=edge*(vec3(.066,.069,.085)+skin*vec3(.22,.06,.01));
        outgoingLight+=skin*diffuseColor.rgb*vec3(.135,.063,.042);
        #include <opaque_fragment>`);
  };
  return mat;
}

// Local contact shading stays attached to the moving part. Trace short
// hemisphere rays through a coarse voxelisation once at wardrobe change.
// Smooth the result along triangle edges without crossing material seams.
const rays=[];
for(let i=0;i<24;i++){
  const y=(i+.5)/12-1,r=sqrt(1-y*y),a=2.399963*i;
  rays.push([r*cos(a),y,r*sin(a)]);
}
function contact(g){
  const {position,normal,color}=g.attributes,n=position.count,idx=g.index.array;
  const p=position.array,N=normal.array,C=color.array;
  g.computeBoundingBox();
  const {min,max}=g.boundingBox,k=39;
  const w=Math.ceil(k*(max.x-min.x))+14,h=Math.ceil(k*(max.y-min.y))+14,d=Math.ceil(k*(max.z-min.z))+14;
  const grid=new Uint8Array(w*h*d),xy=w*h,pts=new Float32Array(p.length);
  for(let j=0;j<p.length;j+=3){
    const x=pts[j]=7+k*(p[j]-min.x),y=pts[j+1]=7+k*(p[j+1]-min.y),z=pts[j+2]=7+k*(p[j+2]-min.z);
    grid[(x|0)+w*(y|0)+xy*(z|0)]=1;
  }
  let ao=new Float32Array(n),tmp=new Float32Array(n),weight=new Float32Array(n);
  for(let i=0;i<n;i++){
    const j=i*3,x=pts[j],y=pts[j+1],z=pts[j+2];
    let sum=0;
    for(let u=0;u<rays.length;u++){
      const dir=rays[u],dx=dir[0],dy=dir[1],dz=dir[2];
      const f=dx*N[j]+dy*N[j+1]+dz*N[j+2];
      if(f<.24)continue;
      for(let t=1.61;t<5;t+=1.04){
        if(grid[((x+t*dx)|0)+w*((y+t*dy)|0)+xy*((z+t*dz)|0)]){
          sum+=f*(1.21-.178*t);break;
        }
      }
    }
    ao[i]=Math.max(.33,1-.155*sum);
  }
  for(let pass=0;pass<2;pass++){
    weight.fill(0);tmp.fill(0);
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2],v=ao[a]+ao[b]+ao[c];
      tmp[a]+=v;tmp[b]+=v;tmp[c]+=v;weight[a]+=3;weight[b]+=3;weight[c]+=3;
    }
    for(let i=0;i<n;i++)if(weight[i])ao[i]=tmp[i]/weight[i];
  }
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)C[3*i+j]*=ao[i];
}
