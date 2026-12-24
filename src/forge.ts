import * as T from 'three'
import {env,TAU,cos,sin,mix,clamp} from './forms'

// Draft in 2 mm units. The rider faces -Z, the sole sits at y=.014.
const scale=.002
export const stationZ=(u:number)=>(u-795)*scale
export const surface={metal:0,inlay:1,jewel:2,cord:3,blade:4}
export type Knot=[number,number,number,number] // station, transverse offset, height, half-width
type Param=(i:number,j:number)=>number

// All castings, edges, wraps and stones go into one indexed draw per sword.
export function smith(coarse:boolean){
 const pos:number[]=[],attrs:number[]=[],uv:number[]=[],idx:number[]=[]
 function put(u:number,x:number,h:number,c:number,k=0,a=0,b=0){
    const i=pos.length/3
    pos.push(scale*x,scale*(h-6.5),stationZ(u))
    attrs.push((c>>16)/255,(c>>8&255)/255,(c&255)/255,k)
    uv.push(a,b)
    return i
 }
 // Stitch consecutive sections. Closed loops share normals across the seam.
 function surfaceGrid(n:number,m:number,point:Param,wrap=false,reverse=false){
    let prev:number[]=[]
    for(let i=0;i<=n;i++){
      const row=Array.from({length:m},(_,j)=>point(i,j))
      if(i)for(let j=0;j<(wrap?m:m-1);j++){
         const k=(j+1)%m,a=prev[j],b=row[j],c=row[k],d=prev[k]
         if(reverse)idx.push(a,c,b,a,d,c)
         else idx.push(a,b,c,a,c,d)
      }
      prev=row
    }
 }
 // Catmull-Rom centre lines with varying width. Sections are transported in
 // the plane of the guard, preserving the sharp ends of feathers and scrolls.
 function stroke(path:Knot[],side:number,col:number,depth=1,steps=4,sides=7,kind=surface.metal){
   if(coarse){steps=Math.max(1,Math.floor(steps*.5));sides=4}
   const curve=new T.CatmullRomCurve3(path.map(([u,x,h])=>new T.Vector3(u,x,h)),false,'catmullrom',.48)
   const n=(path.length-1)*steps
   const line=curve.getPoints(n),radii=path.map(p=>p[3])
   let dx=0,du=0,w=0
   surfaceGrid(n,sides,(i,j)=>{
     if(!j){
       const l=line[Math.max(0,i-1)],r=line[Math.min(n,i+1)]
       const d=Math.hypot(r.x-l.x,r.y-l.y)||1
       dx=(r.x-l.x)/d;du=(l.y-r.y)/d
       const k=Math.min(path.length-2,Math.floor(i/steps)),t=i/steps-k
       w=Math.max(.035,mix(radii[k],radii[k+1],t))
     }
     const a=j/sides*TAU,p=line[i]
     return put(p.x+du*cos(a)*w,side*(p.y+dx*cos(a)*w),p.z+sin(a)*w*depth,col,kind,p.x,cos(a))
   },true,side>0)
 }
 // Lathed parts. The grip and the ferrules share an axis, not a stack of
 // disconnected cylinders. The recessed thread follows a shallow helix.
 function lathe(rows:number[][],segments=32,kind=0){
   surfaceGrid(rows.length-1,segments,(i,j)=>{
     const [u,r,c]=rows[i],t=j/segments*TAU
     return put(u,cos(t)*r,sin(t)*r,c,kind,u,j/segments)
   },true,true)
 }

 function finish(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('finish',new T.Float32BufferAttribute(attrs,4))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
   return geo
 }
 function triangle(a:number,b:number,c:number,reverse=false){
   if(reverse)idx.push(a,c,b)
   else idx.push(a,b,c)
 }
 return {put,surfaceGrid,stroke,lathe,triangle,finish}
}

export function forgedSword(name:string,makeGeometry:(coarse?:boolean)=>T.BufferGeometry,
 shader:{vertexShader:string,fragmentShader:string},inGame:boolean){
 const speed={value:0},planted={value:0}
 const mesh=new T.Mesh(makeGeometry(),new T.ShaderMaterial({
    uniforms:{time:env.time,sun:env.sun,night:env.night,sunset:env.sunset,rain:env.rain,speed,planted},
    ...shader,side:T.DoubleSide
 }))
 mesh.name=name
 const detailed=mesh.geometry,flight=inGame?makeGeometry(true):detailed
 return {mesh,update:(air:number,qinglan:boolean)=>{
   speed.value=clamp(air);planted.value=qinglan?1:0
 },detail:(close:boolean)=>{mesh.geometry=close?detailed:flight}}
}
