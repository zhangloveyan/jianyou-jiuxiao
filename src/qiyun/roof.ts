import {V,Vec,mix,sin,cos,TAU} from '../forms'
import {Kit,blue,ink,jade,lacquer,amber,gilt,gold,tile,edge,decor,chi,crown,sides,lantern} from './kit'

type Roof='eave'|'main'|'wing'|'gate'|'link'
export function roof(b:Kit,x:number,y:number,z:number,w:number,d:number,rise:number,k:number,kind:Roof){
 const lower=kind==='eave',ridge=lower?w*.351:kind==='main'?w*.242:kind==='gate'?w*.262:w*.205
 const cut=lower?d*.332:.001, lift=(kind==='main'?7.25:kind==='gate'?6.55:lower?6.05:4.9)*k
 const n=b.fine?10:6
 for(let face=0;face<4;face++){
   const front=face%2===0,s=face<2?1:-1
   const width=front?w:d
   const pt=(f:number,t:number,dy=0)=>{
     const a=mix(w*.5,ridge,t),h=mix(d*.5,cut,t)
     const r=Math.abs(f)**(front?4.8:3.2)
     const curve=t*(.32+.68*t)
     return V(x+(front?f:s)*a,y+rise*curve+lift*r*(1-t)**2.3+dy,z+(front?s:f)*h)
   }
   const cols=b.fine?(front?44:28):18
   let last=0
   for(let j=0;j<=n;j++){
     const t=j/n,index=b.p.length/3
     // Cap and fascia vertices must not interrupt the indexed rows of tile.
     for(let i=0;i<=cols;i++) b.point(pt(i*2/cols-1,t),tile)
     for(let i=1;i<=cols;i++){
       const f=i*2/cols-1
       if(j)b.quad(last+i-1,last+i,index+i,index+i-1)
       if(lower&&j===n&&i)b.face(pt(f,t),pt(f-2/cols,t),pt(f-2/cols,t,-rise),pt(f,t,-rise),blue)
       if(!j&&i){
         const g=f-2/cols
         b.face(pt(g,0),pt(f,0),pt(f,0,-1.53*k),pt(g,0,-1.53*k),ink)
         b.face(pt(f,0,-1.53*k),pt(g,0,-1.53*k),pt(g,.58,-1.5*k-rise*curve58),pt(f,.58,-1.5*k-rise*curve58),blue)
       }
     }
     last=index
   }
   for(const [off,r,c] of [[-.19,.27,gold],[-1.48,.196,gilt],[-.65,.066,amber]]){
     b.sweep(Array.from({length:cols+1},(_,j)=>pt(j*2/cols-1,0,off*k)),k*r,k*r,c,b.fine?8:4)
   }
   const count=Math.round(width/Math.max(.83,k)*(b.fine?.87:.3))
   for(let i=0;i<=count;i++){
     const a=2*i/count-1,corner=i===0||i===count
     if(corner&&front)continue
     const r=k*(corner?.48:b.fine?.167:.115)
     const path=Array.from({length:n+1},(_,j)=>pt(a,j/n,corner?.3*k:0))
     b.sweep(path,r,r*(corner?.74:front?.43:.026),corner?gold:(!lower&&i%12===0)?edge:0x3e83a3,corner?8:4)
     if(corner||!b.fine)continue
     const start=pt(a,0,-.28*k),end=pt(a,0,-.28*k)
     if(front)end.z+=s*.42*k;else end.x+=s*.42*k
     b.bar(start,end,.226*k,jade,.254*k,6)
     b.bar(end,end.clone().add(V(front?0:s*.075*k,0,front?s*.075*k:0)),.153*k,gold,.105*k,6)
     if(i%2===0){
       const q=pt(a,0,-1.05*k)
       b.box(q.x,q.y,q.z,k*(front?.51:.7),.48*k,k*(front?.7:.51),gold)
       b.box(q.x+(front?0:s*.254*k),q.y,q.z+(front?s*.254*k:0),.27*k,.27*k,.27*k,amber)
       b.bar(pt(a,0,-1.67*k),pt(a,.49,-1.83*k-rise*.32),.125*k,0x72543b,.19*k,4)
     }
   }
   if(!front)continue
   for(const side of sides){
     const q=pt(side,0)
     b.plume(q.x,q.y-.18*k,q.z,side*k,k,k*.48,[[-1.8,-.6],[.12,.08],[1.29,1.35],[1.17,2.26]],gilt)
     b.plume(q.x,q.y-.06*k,q.z,side*k,k,k*.35,[[-2.18,-.4],[-.29,1.1],[.75,1.29]],gold)
     if(kind!=='link'){
       b.post(q.x-side*k,q.y-2.54*k,q.z-s*.85*k,.064*k,1.56*k,gold)
       lantern(b,q.x-side*k,q.y-2.31*k,q.z-s*.85*k,.84*k)
     }
     for(let j=0;j<(b.fine?5:2);j++){
       const a=pt(side,.046+j*.042),r=k*(1-j*.1)
       b.bar(a,a.clone().add(V(-.3*r,1.44*r,0)),.405*r,gold,.12*r,5)
       b.oval(a.x,a.y+1.05*r,a.z,.5*r,.33*r,.34*r,gilt,6,3)
     }
   }
 }
 if(lower)return
 for(const [dy,r,c] of [[-.14,.99,ink],[.62,.48,gold],[.25,.21,gilt]]){
   const pts=Array.from({length:29},(_,i)=>V(x+ridge*(i/14-1),y+rise+dy*k+k*(Math.abs(i/14-1)**6)*.8,z))
   b.sweep(pts,r*k,r*k,c,8)
 }
 for(const s of sides)chi(b,x+ridge*s,y+rise+1.35*k,z,k*(kind==='main'?1.13:.9),s)
 if(kind==='main'||kind==='gate')crown(b,x,y+rise+.88*k,z,k*(kind==='main'?1.41:1.14))
 else b.diamond(x,y+rise+1.31*k,z,1.17*k,gilt)
}
const curve58=.58*(.32+.68*.58)

// Outward-stepping cantilever bracket sets and a gilded cloud-painted beam.
// The slab sits inside the silhouette so the underside also works in flight.
export function brackets(b:Kit,x:number,y:number,z:number,w:number,d:number,k:number,n:number,m:number,full=true){
  b.box(x,y-1.82*k,z,w+1.26*k,3.7*k,d+1.26*k,blue)
  b.box(x,y-.56*k,z,w+6.7*k,1.64*k,d+6.7*k,ink)
  b.box(x,y-3.8*k,z,w+1.72*k,.245*k,d+1.72*k,gold)
  for(const side of sides)for(const front of [true,false]){
     const p=front?n:m
     const at=(u:number,v:number,depth:number)=>V(x+(front?u:side*depth),y+v,z+(front?side*depth:u))
     const v=(front?d:w)/2,r=(front?w:d)
     const box=(u:number,h:number,l:number,a:number,f:number,g:number,c:number)=>{
       const q=at(u,h*k,v+l*k)
       b.box(q.x,q.y,q.z,k*(front?a:g),k*f,k*(front?g:a),c)
     }
     for(let j=0;j<=p;j++){
        const u=r*(j/p-.5)
        box(u,-4.027,.14,1.86,.46,1.67,amber)
        box(u,-3.59,.39,2.12,.54,1.82,jade)
        box(u,-2.93,.72,2.66,.51,2.27,gold)
        box(u,-2.34,1.13,3.54,.72,3.1,blue)
        box(u,-1.57,2.6,1.58,.57,3.45,lacquer)
        if(j<p&&front)b.panel(x+u+r/(2*p),y-2.57*k,z+side*(v+.81*k),r/p,1.95*k,decor.frieze,side)
        if(!b.fine)continue
        box(u,-2.82,1.65,.88,.81,1.8,ink)
        box(u,-2.73,2.58,.54,.43,.18,gilt)
        for(const a of sides){
           box(u+a*k*1.4,-1.77,1.73,.86,.42,1.96,gold)
           box(u+a*k*1.4,-1.24,1.97,1.08,.74,2.27,jade)
           box(u+a*k*1.42,-.85,2.1,1.33,.19,2.5,gilt)
           const e=at(u,-4.78*k,v+1*k),t=at(u+a*2.6*k,-2.23*k,v+.96*k)
           if(full)b.bar(e,t,.26*k,gold,.57*k,4)
           b.bar(at(u+a*k*.64,-3.89*k,v+.78*k),at(u+a*k*.64,-.48*k,v+4.66*k),.26*k,amber,.41*k,4)
        }
     }
  }
}
