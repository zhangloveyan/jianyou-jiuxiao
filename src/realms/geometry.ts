import * as T from 'three'
import {V,type Vec,TAU,blend,smooth} from '../forms'
import {Kit,gold,gilt,crystal} from '../qiyun/kit'
const {sin,cos,pow,abs,min,max,PI}=Math,both=[-1,1]
export type Lights=[Vec,number,number][]
type Knots=(number[]|Vec)[]
export const vx=V(1,0,0),vy=V(0,1,0),vz=V(0,0,1)
export const ice=0xa4ebf8,opal=0x56c2cc,deep=0x236578,glint=0xffefae
export const step=<U>(n:number,fn:(t:number,i:number)=>U)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export const curve=(pts:Knots,n=30)=>new T.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?V(p[0],p[1],p[2]):p),false,'catmullrom',.44).getPoints(n)
export const stroke=(b:Kit,points:Knots,w:number,c:number,end=.025,bulge=0,n=20)=>b.sweep(curve(points,n),w,end,c,5,bulge)
export const line=(b:Kit,points:Vec[],w:number,c:number)=>{for(let j=1;j<points.length;j++)b.bar(points[j-1],points[j],w,c,w,5)}
export function polygon(b:Kit,points:number[][],z:number,d:number,c:number,side=c){
 let f=points.map(([x,y])=>V(x,y,z+d/2)),r=points.map(([x,y])=>V(x,y,z-d/2))
 for(let j=0;j<points.length;j++){
   const t=(j+1)%points.length
   b.face(f[j],f[t],r[t],r[j],side)
   if(j>0&&t>0)for(const p of [f,r])b.i.push(b.point(p[0],c),b.point(p[j],c),b.point(p[t],c))
 }
}
export function cut(b:Kit,x:number,y:number,z:number,w:number,h:number,d:number,q:number,c:number,side=c){
 const a=w*.5,v=h*.5,m=min(q,a*.95,v*.95)
 polygon(b,[[-a+m,v],[a-m,v],[a,v-m],[a,-v+m],[a-m,-v],[-a+m,-v],[-a,-v+m],[-a,v-m]].map(([u,t])=>[x+u,y+t]),z,d,c,side)
}
export function lozenge(b:Kit,x:number,y:number,z:number,w:number,h:number,d:number,c:number,c2=c){
 polygon(b,[[x,y+h],[x+w,y],[x,y-h],[x-w,y]],z,d,c,c2)
}
export function torc(b:Kit,o:Vec,u:Vec,v:Vec,r:number,w:number,c:number,a=0,l=TAU,n=64){
 b.sweep(step(n,f=>o.clone().addScaledVector(u,r*cos(a+l*f)).addScaledVector(v,r*sin(a+l*f))),w,w,c,6)
}
export function fireflies(parent:T.Group,list:Lights,opacity=.75){
 if(!list.length)return
 const p=[],cols=[],size=[]
 for(const [v,w,c] of list){p.push(...v.toArray());size.push(w);cols.push((c>>16)/255,(c>>8&255)/255,(c&255)/255)}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('rgb',new T.Float32BufferAttribute(cols,3));geo.setAttribute('r0',new T.Float32BufferAttribute(size,1))
 const m=new T.Points(geo,new T.ShaderMaterial({
 vertexShader:`attribute vec3 rgb;attribute float r0;varying vec3 C;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(r0*1000.*length(modelMatrix[0].xyz)/max(.1,-q.z),1.,380.);C=rgb;}`,
 fragmentShader:`varying vec3 C;void main(){vec2 p=abs(gl_PointCoord*2.-1.);float d=length(p);float a=exp(-5.*d)+.77*exp(-21.*d)+.21*exp(-min(p.x,p.y)*55.-3.*d);gl_FragColor=vec4(C,a*(1.-smoothstep(.65,1.,d))*${opacity.toFixed(3)});}`,
 transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 parent.add(m);m.renderOrder=4;return m
}
// Layered, slender strokes for a feather's barbs and the canted ends of a beam.
export function vane(b:Kit,center:(t:number)=>Vec,across:(t:number)=>Vec,A:number,B:number,col:number,tip:number,edge=0,n=26,m=6,profile=.7){
 let prev=0
 for(let i=0;i<=n;i++){
    let f=i/n,w=pow(max(.00001,sin(f*PI)),profile)*(.55+.85*(1-f))
    const p=center(f),u=across(f).normalize(),dir=center(min(f+.005,1)).sub(center(max(f-.005,0))).normalize()
    const normal=V().crossVectors(dir,u).normalize(),start=b.p.length/3
    for(let j=0;j<m;j++){
       const a=TAU*j/m,v=cos(a),q=p.clone().addScaledVector(u,A*v*w).addScaledVector(normal,B*sin(a)*w)
       let dye=blend(col,tip,smooth(.08,1.1,f))
       if(edge!==0)dye=blend(dye,edge,.73*smooth(.64,.999,abs(v)))
       b.point(q,dye)
    }
    if(i)b.connect(prev,start,m)
    prev=start
 }
}
export function spike(b:Kit,pts:Knots,v:Vec,w:number,h:number,c1:number,c2:number,c3=0){
 const arc=new T.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?V(p[0],p[1],p[2]):p),false,'catmullrom',.53)
 vane(b,t=>arc.getPoint(t),()=>v.clone(),w,h,c1,c2,c3,19,8)
}
export function stela(b:Kit,x:number,y:number,z:number,p:number,w:number,h:number,c:number){
 const d=(pts:number[][],r:number)=>line(b,pts.map(([u,v])=>V(x+u*w,y+v*h,z)),r,c)
 const k=min(w,h)*.052
 d([[0,.49],[0,.21],[-.27,.1],[0,-.02],[.27,.1],[0,.21]],k*1.4)
 d([[0,-.02],[0,-.5]],k*1.25)
 for(let s of both){
    d([[s*.4,.42],[s*.4,.29],[s*.12,.18]],k)
    if(p%2)d([[s*.35,.03],[s*.35,-.08],[s*.1,-.18],[s*.35,-.24],[s*.35,-.36]],k)
    else d([[s*.4,.04],[s*.4,-.17],[s*.16,-.23],[s*.16,-.34],[s*.38,-.39]],k)
    if(p%3)d([[s*.29,.49],[s*.11,.43],[s*.11,.29]],k*.84)
    if(p%4)d([[s*.37,-.48],[s*.23,-.46],[s*.05,-.38]],k*.84)
 }
}
export function tassel(b:Kit,x:number,y:number,z:number,len:number,k:number,col=crystal){
 b.bar(V(x,y,z),V(x,y-len*.48,z),k*.13,gold)
 b.diamond(x,y-len*.43,z,k*1.38,gold)
 b.diamond(x,y-len*.59,z,k*1.88,col)
 for(let j=-1;j<=1;j++){
   b.bar(V(x+j*k*.37,y-len*.66,z),V(x+j*k*.77,y-len+abs(j)*len*.083,z),k*.26,j===0?gilt:opal,k*.07)
 }
}
