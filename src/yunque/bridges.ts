import * as T from 'three'
import {V,Vec,sin,cos,TAU} from '../forms'
import {Kit,blue,gilt,gold,amber,pale,marble,stone,slate,sides,crystal,decor,lantern} from '../qiyun/kit'
import {block} from './garden'

// All trims use the very same transported lateral frame as the stonework.
// In particular there is no axis-aligned straight bridge under the bends.
function bridge(b:Kit,path:Vec[],width:number,count:number,depth:number,spans:number,lamps=true){
 const line=new T.CatmullRomCurve3(path)
 const k=Math.min(1,width/12)
 function edge(t:number,side:number,lift:number){
   const p=line.getPointAt(t),dir=line.getTangentAt(t)
   const perp=V(-dir.z,0,dir.x).normalize()
   p.addScaledVector(perp,side);p.y+=lift
   return p
 }
 const N=count*spans,r=width/2
 const arch=(j:number)=>{
    const a=2*(j%count)/count-1
    return 2.1*k+depth*(1-Math.sqrt(Math.max(0,1-a*a)))
 }
 for(let j=0;j<N;j++){
   const a=j/N,c=(j+1)/N
   const p=(s:number,h:number)=>edge(a,s,h),q=(s:number,h:number)=>edge(c,s,h)
   const h=arch(j),l=arch(j+1)
   b.face(p(-r,0),p(r,0),q(r,0),q(-r,0),j%3?pale:marble)
   b.face(p(-r,-h),p(r,-h),q(r,-l),q(-r,-l),slate)
   const left=p(0,0),right=q(0,0),mid=left.clone().lerp(right,.5)
   const len=left.distanceTo(right)
   block(mid.x,mid.y-Math.min(h,l),mid.z,Math.max(width*.88,len),Math.min(h,l),Math.max(width*.88,len),true)
   for(const s of sides){
     const x=r*s
     b.face(p(x,-h),q(x,-l),q(x,0),p(x,0),stone)
     b.face(p(x*1.001,-h),q(x*1.001,-l),q(x*1.001,-l+.78*k),p(x*1.001,-h+.78*k),marble)
     b.bar(p(x,-h+.35*k),q(x,-l+.35*k),.175*k,gold)
     b.bar(p(x,-1.11*k),q(x,-1.11*k),.26*k,blue)
     b.bar(p(x,-.8*k),q(x,-.8*k),.12*k,gilt)
     b.bar(p(x*.61,.04),q(x*.61,.04),.063*k,gold)
     b.bar(p(x,.08),q(x,.08),.32*k,marble)
     for(const [u,t,co] of [[.67,.123,pale],[1.84,.171,marble],[1.99,.06,gilt]])
       b.bar(p(x,u*k),q(x,u*k),t*k,co)
     for(const v of j===N-1?[p,q]:[p]){
       const pt=v(x,0)
       b.post(pt.x,pt.y,pt.z,k*.37,2.4*k,pale,k*.27,6)
       b.post(pt.x,pt.y+2.24*k,pt.z,.43*k,.35*k,gold,k*.27,6)
       b.diamond(pt.x,pt.y+2.86*k,pt.z,.52*k,j%4?marble:crystal)
       if(lamps&&j%6===0){
         b.post(pt.x,pt.y,pt.z,.52*k,4.98*k,blue,.26*k)
         b.post(pt.x,pt.y+4.94*k,pt.z,.76*k,.58*k,gold,.34*k)
         b.diamond(pt.x,pt.y+6.37*k,pt.z,1.37*k,gilt)
         b.bar(v(x,4.28*k),v(x+s*2.04*k,4.78*k),k*.19,gold,k*.12)
         const w=v(x+s*1.85*k,4.58*k)
         lantern(b,w.x,w.y,w.z,.89*k)
       }
     }
   }
   if(j%count===0&&j>0){
     b.post(left.x,left.y-depth-6,left.z,r*.54,depth-1,gold,r*.71)
     b.post(left.x,left.y-depth-33,left.z,r*.31,28,marble,r*.56)
     b.diamond(left.x,left.y-depth-34,left.z,5.92*k)
     block(left.x,left.y-depth-33,left.z,r,depth+30,r,true)
   }
 }
}

function steps(b:Kit){
 const path=new T.CatmullRomCurve3([V(-182,239,115),V(-224,275,39),V(-210,315,-64),V(-260,362,-152),V(-367,415,-182),V(-439,466,-261),V(-405,510,-382),V(-465,566,-542)])
 for(let j=0;j<107;j++){
   if([11,12,29,30,31,53,55,68,81,82,95].includes(j))continue
   const t=j/106,pt=path.getPointAt(t),a=path.getTangentAt(t)
   const right=V(-a.z,0,a.x).normalize(),along=V(a.x,0,a.z).normalize()
   const large=j%9===0,w=large?10:6.6,h=large?3.3:1.5,d=large?4.1:2.21
   const p=(x:number,y:number,z:number)=>pt.clone().addScaledVector(right,x).addScaledVector(along,z).add(V(0,y,0))
   b.face(p(-w,0,d),p(w,0,d),p(w,0,-d),p(-w,0,-d),marble)
   b.face(p(-w,-h,d),p(w,-h,d),p(w,-h,-d),p(-w,-h,-d),stone)
   for(const s of sides){
     b.face(p(-w,0,d*s),p(w,0,d*s),p(w,-h,d*s),p(-w,-h,d*s),pale)
     b.face(p(w*s,0,d),p(w*s,0,-d),p(w*s,-h,-d),p(w*s,-h,d),blue)
     b.bar(p(-w,-.26,d*s),p(w,-.26,d*s),.135,gold)
     b.bar(p(.79*w*s,.04,-d),p(.79*w*s,.04,d),.09,gilt)
     if(large){
       const v=p(w*s,-h,0)
       b.post(v.x,v.y,v.z,.66,h+1.3,gold,.37)
       b.diamond(v.x,v.y-1.18,v.z,2.2)
     }
   }
   if(large)b.painted(p(-3.8,.04,-d),p(3.8,.04,-d),p(3.8,.04,d),p(-3.8,.04,d),decor.road)
   block(pt.x,pt.y-h,pt.z,Math.abs(right.x)*w*1.55+d,h,Math.abs(right.z)*w*1.55+d,true)
 }
}

export function causeways(b:Kit){
 // The straight landing begins precisely at the gate apron.
 bridge(b,[V(-139,211,138),V(-113,232,116),V(-62,258,98),V(-19,282,74),V(-2,297,39),V(-2,298.4,17.45)],19.94,18,28,2)
 bridge(b,[V(-2,298.42,-19.88),V(-1,299,-32),V(10,304,-53),V(36,309.6,-82),V(40,309,-119),V(40,307.39,-179)],20,18,23,2)
 bridge(b,[V(126,337.76,-256),V(158,345,-248),V(181,350,-212),V(198,349,-182)],9.7,24,13,1,false)
}
export function skyways(b:Kit){
 bridge(b,[V(-197,558,-489),V(-168,567,-486),V(-128,573,-490),V(-97,568,-502),V(-74,561.2,-519)],9,34,20,1,false)
 steps(b)
}
export function setting(b:Kit,x:number,y:number,z:number,r:number,d:number,h:number){
 // Separate vaults across the underside, with no circular support disc.
 const k=r/110
 for(let i=0;i<8;i++){
    const phi=TAU*(i+.5)/8
    const side=V(-sin(phi),0,cos(phi)),pts=[]
    for(let j=0;j<=18;j++){
      const t=j/18,u=1-.985*Math.pow(1-t,1.94)
      pts.push(V(x+r*u*cos(phi),y+h*(.69*t+.31*t**3),z+d*u*sin(phi)))
    }
    for(let j=1;j<pts.length;j++){
      const p=pts[j-1],q=pts[j]
      for(const s of sides){
        const dx=side.clone().multiplyScalar(s*k*2.9)
        b.bar(p.clone().add(dx),q.clone().add(dx),.51*k,gold)
      }
      b.bar(p,q,2.56*k,marble,2.56*k,8)
    }
    const end=pts[18],inset=V(x,end.y+4*k,z).lerp(end,.78)
    b.bar(end,inset,2.6*k,marble,4.25*k,8)
    b.post(end.x,end.y-4*k,end.z,1.58*k,4.82*k,gold,3.64*k)
    b.post(end.x,end.y+.78*k,end.z,3.69*k,.71*k,gilt,3.07*k)
    b.diamond(end.x,end.y+2.28*k,end.z,2.02*k)
    const pin=pts[17]
    b.diamond(pin.x,pin.y-2*k,pin.z,3.6*k,gold)
    const v=pts[i%2?6:9],drop=k*(i%2?18:27)
    b.post(v.x,v.y-drop,v.z,.235*k,drop,gilt)
    for(let n=1;n<4;n++)b.diamond(v.x,v.y-drop*n/4,v.z,.99*k,gold)
    b.diamond(v.x,v.y-drop,v.z,3.6*k)
 }
 b.shaft(x,y,z,[[-4*k,3*k],[0,9*k,gold],[2*k,13*k,blue],[3*k,13.4*k,gilt],[7*k,10*k,stone],[12*k,17*k,gold]])
 block(x,y-31*k,z,15*k,38*k,15*k,true)
 b.diamond(x,y-13*k,z,18*k)
 for(const s of sides){
    b.plume(x,y,z,k*s,-k,k*1.62,[[11,-2],[12,4],[10,10],[5,16],[4,22],[1.7,26]],gold,.045)
    b.plume(x,y,z,k*s,-k,.77*k,[[12,2],[15,5],[17,12],[16,15]],gilt)
 }
 b.post(x,y-38*k,z,.22*k,8*k,gilt)
 b.diamond(x,y-39*k,z,k*2.9,gilt)
}
