import * as T from 'three'
import {V,smooth,mix,env} from './forms'

import type {SwordId} from './swords'

// Sample a short wake in metres, not a fixed number of displayed frames.
// The head is attached to the tip of the hollow pommel, never to the grip.
export function wake(scene:T.Scene,cam:T.Camera){
 const n=24,geo=new T.BufferGeometry(),indices:number[]=[]
 const coords=new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage)
 const st=new T.BufferAttribute(new Float32Array(n*4),2).setUsage(T.DynamicDrawUsage)
 for(let i=2;i<2*n;i+=2)indices.push(i-2,i-1,i,i-1,i+1,i)
 geo.setIndex(indices);geo.setAttribute('position',coords);geo.setAttribute('uv',st)
 const power={value:0},fire={value:0},heat={value:0}
 const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   blending:T.AdditiveBlending,uniforms:{power,time:env.time,fire},
   vertexShader:`varying vec2 v;
     void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`
     varying vec2 v;uniform float power,time,fire;
     void main(){
       float z=v.y, d=abs(v.x+.115*sqrt(z)*sin(14.*z-5.*time));
       float thread=abs(d-.43-.16*sin(10.*z-4.*time));
       float core=exp(-26.*d),glow=exp(-3.9*d);
       vec3 color=vec3(.048,.84,.79)*glow+vec3(.61,.99,.88)*core;
       color+=vec3(.74,.78,.43)*exp(-40.*thread)*.49*smoothstep(.0,.28,z);
       if(fire>.5){
         float c=abs(v.x+.18*sqrt(z)*sin(21.*z-7.*time)+.071*sin(43.*z-9.*time));
         color=vec3(1.,.16,.022)*exp(-4.2*c)+vec3(1.,.65,.21)*exp(-17.*c);
         color+=vec3(1.,.35,.054)*exp(-35.*thread)*.66*smoothstep(.0,.18,z);
       }
       gl_FragColor=vec4(color,power*(1.-z)*(1.-z));
     }`
 })
 const mesh=new T.Mesh(geo,mat);mesh.name='剑尾流光'
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;scene.add(mesh)
 // A small, fixed pool of cinders. Every cinder follows a world-space
 // sample along the same arc as the ribbon, even during hard turns.
 const count=18,ash=new T.BufferGeometry()
 const sparks=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 ash.setAttribute('position',sparks)
 const embers=new T.Points(ash,new T.ShaderMaterial({
   vertexShader:`uniform float time;varying float glow;varying mat2 twist;
     void main(){
       float id=float(gl_VertexID);
       float age=fract(.61803*id+time*(1.4+fract(id*.782)));
       glow=(1.-age)*smoothstep(0.,.12,age);
       float angle=.32*sin(2.4*id)-.14;
       twist=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
       gl_PointSize=clamp((9.+13.*fract(.477*id))*projectionMatrix[1].y/max(1.,-gl_Position.z),2.,8.);
     }`,
   fragmentShader:`varying float glow;varying mat2 twist;uniform float heat;
     void main(){
       vec2 uv=twist*(gl_PointCoord-.5)*vec2(1.,2.76);
       float d=dot(uv,uv);
       gl_FragColor=vec4(mix(vec3(1.,.26,.019),vec3(1.,.91,.47),exp(-16.*d)),
         heat*glow*(1.-smoothstep(.0,.24,d)));
     }`,
   uniforms:{heat,time:env.time},transparent:true,depthWrite:false
 }))
 embers.name='焚霄 · 余烬';embers.frustumCulled=false;embers.visible=false;embers.renderOrder=7;scene.add(embers)
 function select(id:SwordId){
   fire.value=id==='fenxiao'?1:0
   embers.visible=fire.value===1&&heat.value>.01
 }
 const path=Array.from({length:n},()=>V()),dir=V(),width=V(),toCam=V()
 function update(pos:T.Vector3,right:T.Vector3,speed:number,dt:number,brake:number,calm:boolean,focus:number){
   // Draw over the shared world depth in portrait mode, as part of the
   // sharp foreground. When there is no portrait pass, use the world layer.
   mesh.layers.set(focus>.002?1:0);embers.layers.mask=mesh.layers.mask
   const boost=smooth(23,58,speed)
   power.value=smooth(.7,14,speed)*(.55+.41*boost)*(1-.82*brake)
   if(!mesh.visible||speed<.7||path[0].distanceTo(pos)>8)for(const p of path)p.copy(pos)
   mesh.visible=power.value>.005
   heat.value=calm?0:smooth(25,51,speed)*(1-brake)*1.45
   embers.visible=heat.value>.01&&fire.value===1
   if(!mesh.visible)return
   if(dt>0)for(let i=n-1;i>0;i--)path[i].copy(path[i-1])
   path[0].copy(pos)
   const reach=(.43+.07*speed+4*boost)*(1-.78*brake)
   let dist=0
   for(let i=0;i<n;i++){
     const p=path[i]
     if(i)dist+=p.distanceTo(path[i-1])
     const f=Math.min(1,dist/reach)
     dir.subVectors(path[Math.min(i+1,n-1)],path[Math.max(0,i-1)])
     width.crossVectors(dir,toCam.subVectors(cam.position,p))
     if(width.lengthSq()<1e-6)width.copy(right)
     width.setLength((.05+.085*boost)*mix(.54,1,smooth(0,.26,f)))
     for(let j=0;j<2;j++){
       const s=2*j-1
       coords.setXYZ(2*i+j,p.x+s*width.x,p.y+s*width.y,p.z+s*width.z)
       st.setXY(2*i+j,s,f)
     }
     if(f>=1||i===n-1){geo.setDrawRange(0,i*6);break}
   }
   if(heat.value>.01&&fire.value===1){
     for(let i=0;i<count;i++){
       const age=(.61803*i+env.time.value*(1.4+(i*.782)%1))%1
       const index=age*Math.min(6,2.4/Math.max(.01,path[0].distanceTo(path[1])))
       const k=Math.floor(index),delta=index-k
       const offset=(.039+.26*age)*Math.sin(i*4.77)
       const p=dir.copy(path[k]).lerp(path[k+1],delta).addScaledVector(right,offset)
       sparks.setXYZ(i,p.x,p.y+(.17+.18*Math.cos(i*11.26))*age,p.z)
     }
     sparks.needsUpdate=true
   }
   coords.needsUpdate=st.needsUpdate=true
 }
 return {update,select}
}
