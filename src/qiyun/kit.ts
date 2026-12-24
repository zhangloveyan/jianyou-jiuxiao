import * as T from 'three'
import {Batch,V,Vec,TAU,cos,sin} from '../forms'

export const jade=0x246380, blue=0x193e59, ink=0x112941, night=0x0e2032, lacquer=0x335575
export const gilt=0xffda82, gold=0xe6a447, amber=0xaa6327, pale=0xf9edda, marble=0xefe9e2, stone=0xb8c5d7, slate=0x8397ad
export const light=0xffca62, crystal=0x22ebff, tile=0x1f526f, edge=0x6c939b
export const sides=[-1,1]
export const decor={name:0,door:1,screen:2,cloud:3,frieze:4,wing:5,flag:6,road:7,sword:8,ceiling:9,tile:10,wall:11}
const kind=new Map<number,number>([[gold,1],[amber,1],[gilt,1],[pale,2],[marble,2],[stone,2],[slate,2],[light,3],[crystal,4],[tile,5],[edge,5]])
// One interleaved surface atlas for the reliefs, separate channels for moving
// textiles and for the specular response of jade, gilt bronze and glazed tile.
export class Kit extends Batch{
  uv:number[]=[]
  finish:number[]=[]
  constructor(public fine:boolean){super()}
  vertex(x:number,y:number,z:number,color:number){
    this.uv.push(0,0);this.finish.push(kind.get(color)??0)
    return super.vertex(x,y,z,color)
  }
  painted(a:Vec,b:Vec,c:Vec,d:Vec,index:number,flutter=0){
    const f=this.p.length/3
    this.face(a,b,c,d,pale)
    for(let j=0;j<4;j++){
      this.uv[(f+j)*2]=((index%4)+(j===0||j===3?.004:.996))/4
      this.uv[(f+j)*2+1]=1-(Math.floor(index/4)+(j<2?.996:.004))/3
      this.finish[f+j]=6+flutter
    }
  }
  panel(x:number,y:number,z:number,w:number,h:number,id:number,dir=1){
    const a=w*.5*dir,b=h*.5
    this.painted(V(x-a,y-b,z),V(x+a,y-b,z),V(x+a,y+b,z),V(x-a,y+b,z),id)
  }
  bar(a:Vec,b:Vec,r:number,c:number,t=r,n=6){
    if(a.distanceToSquared(b)>.0000001)this.rod(a,b,r,c,t,n)
  }
  // A continuous tapered sweep avoids the visible segmented pipes of the original ridges.
  sweep(path:Vec[],start:number,end:number,color:number,n=6,bulge=0){
    const axis=V(),right=V(),up=V(),unit=V(0,0,1)
    let id=0
    if(Math.abs(path[1].clone().sub(path[0]).normalize().z)>.87)unit.set(1,0,0)
    for(let j=0;j<path.length;j++){
      const q=path[j],f=j/(path.length-1),r=Math.max(.001,start+(end-start)*f+bulge*sin(Math.PI*f))
      axis.subVectors(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)]).normalize()
      right.crossVectors(axis,unit).normalize()
      if(right.lengthSq()<.01)right.set(0,1,0)
      up.crossVectors(right,axis).normalize()
      const next=this.p.length/3
      for(let k=0;k<n;k++)this.point(q.clone().addScaledVector(right,cos(k*TAU/n)*r).addScaledVector(up,sin(k*TAU/n)*r),color)
      if(j)this.connect(id,next,n)
      id=next
    }
  }
  plume(x:number,y:number,z:number,dx:number,dy:number,w:number,p:number[][],c=gold,end=.02){
    const knots=p.map(([a,b])=>V(x+a*dx,y+b*dy,z))
    const path=new T.CatmullRomCurve3(knots).getPoints((p.length-1)*(this.fine?4:2))
    this.sweep(path,w*.48,end*w,c,this.fine?7:4,w*.6)
  }
  diamond(x:number,y:number,z:number,r:number,c=crystal){
    const p=(i:number)=>V(x+.465*r*cos(i*TAU/6),y+r*.12,z+.465*r*sin(i*TAU/6))
    for(let i=0;i<6;i++)for(const s of sides){
      const j=this.point(p(i),c)
      this.point(p(i+1),c);this.vertex(x,y+s*r,z,c)
      this.i.push(j,j+1,j+2)
    }
  }
  // Constant-radius shaft with separately shaded caps.
  shaft(x:number,y:number,z:number,profile:number[][],n=16){
    for(let k=1;k<profile.length;k++){
      const [a,r]=profile[k-1],[b,t,c]=profile[k]
      const lo=this.ring(x,y+a,z,r,r,n,c),hi=this.ring(x,y+b,z,t,t,n,c)
      this.connect(lo,hi,n)

    }
  }
  buffer(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('dye',new T.Uint8BufferAttribute(this.c,4,true))
    g.setAttribute('finish',new T.Uint8BufferAttribute(this.finish,1))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}
export function crown(b:Kit,x:number,y:number,z:number,k:number){
  for(const side of sides){
    const s=k*side
    for(const [a,t] of [[1,1],[.67,.88],[1.17,.51]]){
      b.plume(x,y,z,s*a,k*t,.31*k,[[0,0],[1.6,1.1],[3.96,2.03],[4,3.45],[2.27,5.49]],gilt)
      if(b.fine)b.plume(x,y,z-.1*k,s*a,k*t,.13*k,[[0,0],[1.55,.78],[3.96,1.8],[4.31,3.4],[2.33,5.38]],amber)
    }
    b.plume(x,y,z,s,k,.43*k,[[0,0],[.8,1.58],[2.33,1.98],[1.67,1.15],[1.36,1.39]],gold,.18)
  }
  b.diamond(x,y+3.52*k,z,1.65*k)
  b.diamond(x,y+5.83*k,z,.62*k,gilt);b.diamond(x,y+1.19*k,z,.78*k,gold)
  b.post(x,y+5.04*k,z,.074*k,1.97*k,gilt,.014*k)
}
// Paired swept dragon ridge ends. The nose faces the outer eave.
export function chi(b:Kit,x:number,y:number,z:number,k:number,side:number){
  const a=side*k,draw=(p:number[][],w:number,c:number,end=0)=>b.plume(x,y,z,a,k,k*w,p,c,end)
  draw([[-3,.02],[-1,.18],[.32,.77],[1.04,1.94],[.7,2.95],[1.16,3.68],[2.6,3.8]],1.08,gold,.13)
  draw([[.2,2.4],[1.37,3.76],[2.6,3.98],[3.6,4.6],[3.36,4.87]],.56,gilt,.4)
  draw([[.63,3.1],[-.5,3.79],[-1.72,4.53],[-2.53,5.78]],.43,gilt)
  draw([[1.6,3.93],[1.61,4.58],[.33,5.02],[-.47,5.96]],.38,gold)
  draw([[.18,.87],[2.19,1.6],[3.61,.9],[3.76,0],[3.24,-.2]],.78,gold,.34)
  for(const d of sides){
    b.plume(x,y,z+d*k*.76,a,k,k*.23,[[3.2,.2],[2,1.34],[.3,1.1],[.23,.19],[1.46,.04],[1.9,.63],[1.19,.71]],gilt,.29)
    b.oval(x+1.53*a,y+4.06*k,z+d*k*.49,k*.23,k*.18,k*.15,ink,6,4)
    b.plume(x,y,z+d*k*.36,a,k,k*.18,[[.4,4.39],[1.2,4.68],[2.9,4.37],[4.45,5.22],[4.72,5.83]],gold)
    b.plume(x,y,z+d*k*.35,a,k,k*.16,[[1.45,3.36],[2.75,3.4],[3.55,3.7],[3.99,3.39]],amber)
    b.plume(x,y,z+d*k*.66,a,k,k*.16,[[.14,1.96],[-.47,3.34],[-1.94,3.8],[-3.27,5.3]],gilt)
  }
}
export function lantern(b:Kit,x:number,y:number,z:number,k:number){
  const n=b.fine?8:5
  b.post(x,y-2.1*k,z,.63*k,1.55*k,light,.65*k,n)
  b.post(x,y-.64*k,z,1.04*k,.57*k,gold,.26*k,n)
  b.post(x,y-2.34*k,z,.34*k,.35*k,gold,.86*k,n)
  if(b.fine)for(let j=0;j<6;j++){
    const a=j*TAU/6;b.post(x+.63*k*cos(a),y-2.02*k,z+.63*k*sin(a),.052*k,1.5*k,amber,.052*k,5)
  }
  b.diamond(x,y-2.6*k,z,k*.4,gilt)
  b.post(x,y-3.91*k,z,.112*k,1.1*k,0xc96227,.063*k,5)
}
export function column(b:Kit,x:number,y:number,z:number,r:number,h:number){
  const rings=b.fine?(r>1?20:12):8
  b.box(x,y+.19*r,z,2.84*r,.38*r,2.84*r,stone)
  b.shaft(x,y,z,[[r*.37,r*1.36],[.54*r,1.36*r,gold],[.75*r,1.22*r,pale],[1.05*r,1.26*r,marble],[1.18*r,r,gold],[h-1.14*r,r*.93,pale],[h-.92*r,1.18*r,gold],[h-.52*r,1.23*r,marble],[h,1.17*r,gilt]],rings)
  if(b.fine){
    for(const a of [1.43*r,h-1.52*r])b.post(x,y+a,z,r*(a>h/2?.96:1.016),.049*r,gilt,undefined,rings)
    if(r<.6)return
    for(const d of sides)for(const s of sides){
      if(r<1&&d<0)continue
      for(const [base,sgn] of [[h-1.32*r,-1],[1.37*r,1]]){
        const points=[[.03,2.48],[.12,1.17],[.33,.96],[.51,.76],[.51,.57],[.38,.5],[.27,.6],[.32,.71],[.39,.7]]
        b.sweep(points.map(([a,q])=>V(x+r*s*a,y+base+q*r*sgn,z+d*r*(.048+(sgn<0?.94:1)*Math.sqrt(1-a*a)))),r*.028,r*.022,gold,5,r*.058)
        if(r>1.15){
          b.diamond(x,y+base+1.98*r*sgn,z+d*r*(sgn<0?.974:1.012),.31*r,gold)
          const a=V(x+.62*r*s,y+base+.26*r*sgn,z+.81*r*d)
          b.bar(a,V(x+.62*r*s,y+base+.55*r*sgn,z+.81*r*d),r*.054,gilt,r*.083,5)
        }
      }
    }
  }
}
