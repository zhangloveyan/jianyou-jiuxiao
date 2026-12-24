import * as T from 'three'
import {V,clamp,mix,smooth,cos,sin} from './forms'

const links=22, rows=links*3, cols=6
const temp=V(), delta=V(), far=V(), down=V(), direction=V(), normal=V(), axis=V(0,1,0)
type Air={wind:number,flow:number,brake:number,shift:number}
const vtx=`
varying vec2 coord;
varying vec3 normalV,view;
void main(){
 coord=uv;
 normalV=normalMatrix*normal;
 vec4 p=modelViewMatrix*vec4(position,1.);
 view=-p.xyz;
 gl_Position=projectionMatrix*p;
}`
const frag=`
varying vec2 coord;
varying vec3 normalV,view;
float thread(float d,float w){
 float aa=max(fwidth(d)*.63,.0015);
 return 1.-smoothstep(w-aa,w+aa,abs(d));
}
void main(){
 float u=abs(coord.x*2.-1.),v=coord.y;
 vec3 n=normalize(normalV);
 float rim=1.-abs(dot(n,normalize(view)));
 float sheen=pow(abs(dot(n,normalize(vec3(.33,.77,.45)))),3.);
 float edge=thread(u-.935,.059)+.73*thread(u-.77,.015);
 float loop=abs(fract(5.1*v+.08)-.5);
 float leaf=thread(u-.65*sin(loop*6.28318),.028)*smoothstep(.78,.87,v);
 float inlay=clamp(edge+leaf,0.,1.);
 vec3 silk=mix(vec3(.158,.613,.677),vec3(.839,.991,.994),smoothstep(.11,.94,v));
 silk*=.77+.22*sheen+.16*rim;
 silk+=.037*cos(u*9.)+.111*thread(u-.1,.011);
 vec3 gold=mix(vec3(.743,.444,.143),vec3(1.,.909,.597),.44+.48*sheen);
 float alpha=mix(.80,.63,v)+rim*.1+inlay*.2;
 gl_FragColor=vec4(mix(silk,gold,inlay),min(.985,alpha));
 #include <colorspace_fragment>
}`

// Two independent narrow silk strips sewn to the back of the belt.
// Each has inextensible links and a soft rest shape in the local wind field.
export function streamers(hips:T.Bone,bones:Map<string,T.Bone>){
 const material=new T.ShaderMaterial({vertexShader:vtx,fragmentShader:frag,side:T.DoubleSide,
   transparent:true,depthWrite:false,forceSinglePass:true})
 const strips=[-1,1].map(s=>{
   const geo=new T.BufferGeometry(),idx:number[]=[],uv:number[]=[]
   const xyz=new T.BufferAttribute(new Float32Array((rows+1)*(cols+1)*3),3).setUsage(T.DynamicDrawUsage)
   for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
     uv.push(j/cols,i/rows)
     if(i*j){const n=i*(cols+1)+j;idx.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1)}
   }
   geo.setAttribute('position',xyz);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
   const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=2
   mesh.name=s<0?'腰后轻纱 · 左':'腰后轻纱 · 右';hips.add(mesh)
   const step=(s<0?1.105:1.155)/links
   const cuff=['Elbow','Wrist','Fingers'].map(n=>bones.get(n+(s<0?'L1':'1'))!)
   const hand=cuff.map(()=>V())
   const atHand=V(),ab=V()
   function garmentSide(p:T.Vector3){
     // Smooth one-sided exclusion keeps the ribbon on the waist side even
     // as the wrist sweeps across the panel between consecutive ticks.
     for(let k=0;k<2;k++){
       const a=hand[k]
       ab.subVectors(hand[k+1],a)
       const u=clamp(((p.y-a.y)*ab.y+(p.z-a.z)*ab.z)/Math.max(1e-6,ab.y*ab.y+ab.z*ab.z))
       atHand.copy(a).addScaledVector(ab,u)
       const d2=(p.y-atHand.y)**2+(p.z-atHand.z)**2
       const gap=k===0?.104-.017*u:.089
       if(d2<gap*gap*3.3){
          const offset=(p.x-atHand.x)*s+gap*Math.sqrt(Math.max(0,1-d2/(gap*gap*3.3)))
          if(offset>0)p.x-=s*offset*(1-smooth(1.05,3.25,d2/(gap*gap)))
       }
     }
   }
   const p=Array.from({length:links+1},()=>V()),last=p.map(()=>V()),goal=p.map(()=>V())
   let first=true,previous=1/90
   const renderPoints=p.map(()=>V())
   const display=new T.CatmullRomCurve3(renderPoints,false,'catmullrom',.5)
   let correction=0
   const weight=(i:number)=>smooth(0,4.5,i)*(1-smooth(8,19,i))
   function stepFrame(t:number,dt:number,air:Air){
     const {wind,flow,shift,brake}=air
     const yaw=-.28+.19*shift
     for(let i=0;i<cuff.length;i++){
       const v=hand[i].copy(cuff[i].position)
       let o=cuff[i].parent!
       while(o!==hips){v.applyQuaternion(o.quaternion).add(o.position);o=o.parent!}
     }
     goal[0].set(s*.089,.055,.077)
     for(let i=1;i<=links;i++){
       const u=(i-.5)/links,g=smooth(.04,.75,u)
       const phase=(s<0?4.65:5.11)*t-9.27*u+s*1.46+.325*sin(1.83*t)
       const wake=.82*sin(phase)+.18*sin(t*3.32-5.52*u-.41*s)
       const lift=.502+.758*flow+.132*sin(u*Math.PI)-.193*u-.135*brake
          +(.195+.449*g)*wake*(.39+.61*wind)+.012*s
       const spring=1-smooth(.02,.32,u)
       const lateral=s*(.159+.21*spring+.106*sin(5.1*u+.53*s)-.061*g)
          +(.075+.319*g)*sin(3.64*t-7.06*u+1.32*s)*(.37+.63*wind)-.17*shift*(.32+u)
       const bend=mix(lift,1.13+.16*wind,.76*spring)
       direction.set(lateral,-cos(bend),sin(bend)).normalize().applyAxisAngle(axis,yaw)
       goal[i].copy(goal[i-1]).addScaledVector(direction,step)
     }
     if(first){p.forEach((v,i)=>{v.copy(goal[i]);last[i].copy(v)});first=false}
     // This plays live, with variable frame intervals. Bound each Verlet
     // step and rescale the previous displacement when the frame cap changes.
     const count=Math.ceil(dt*90),h=dt/Math.max(1,count)
     for(let j=0;j<count;j++){
       p[0].copy(goal[0])
       for(let i=1;i<=links;i++){
         const u=i/links
         temp.copy(p[i])
         delta.subVectors(p[i],last[i]).multiplyScalar(Math.exp(-(10-3*u)*h)*h/previous)
         p[i].add(delta).addScaledVector(direction.subVectors(goal[i],p[i]),h*h*(715-558*u))
         last[i].copy(temp)
       }
       previous=h
       for(let iter=0;iter<7;iter++){
         for(let i=1;i<=links;i++){
           const a=p[i-1],b=p[i]
           if(i<links)b.lerp(temp.lerpVectors(a,p[i+1],.5),.031)
           delta.subVectors(b,a)
           delta.multiplyScalar(1-step/Math.max(.0001,delta.length()))
           if(i>1)a.addScaledVector(delta,.5)
           b.addScaledVector(delta,i===1?-1:-.5)
           // Soft back clearance below the shoulder, with a hard floor at
           // the sword. This stops free ends from whipping forward on brake.
           temp.copy(b).sub(p[0]).applyAxisAngle(axis,-yaw)
           const u=i/links
           temp.z=Math.max(temp.z,Math.min(.18,.67*step*i))
           temp.x=s*Math.max(temp.x*s,.046*smooth(0,.28,u))
           temp.y=Math.max(temp.y,.052-hips.position.y-p[0].y)
           b.copy(temp).applyAxisAngle(axis,yaw).add(p[0])
         }
       }
     }
     let required=0
     for(let i=1;i<=12;i++){
        garmentSide(temp.copy(p[i]))
        required=Math.max(required,(p[i].x-temp.x)*s/Math.max(.43,weight(i)))
     }
     // Respond to the current wrist rather than retaining a film strip of
     // future poses. Relax gradually on release and avoid stretching the silk.
     correction=Math.max(required,correction*Math.exp(-dt*9))
     for(let i=0;i<=links;i++){
       const v=renderPoints[i].copy(p[i])
       v.x-=s*correction*weight(i)
       if(i){
         const last=renderPoints[i-1]
         v.sub(last).setLength(step).add(last)
       }
     }
     for(let i=0;i<=rows;i++){
       const u=i/rows
       display.getPoint(u,temp)
       direction.subVectors(display.getPoint(Math.min(1,u+.004),far),display.getPoint(Math.max(0,u-.004),down)).normalize()
       const twist=.31+s*(.295+.49*u)+(.158+.775*u)*sin(3.31*t+s-5.55*u)*(.45+.55*flow)
       normal.set(1,0,0).addScaledVector(direction,-direction.x).normalize().applyAxisAngle(direction,twist)
       down.crossVectors(normal,direction)
       const width=.0245*(.57+.43*smooth(0,.14,u))*(1-.70*smooth(.883,1,u))
       for(let j=0;j<=cols;j++){
         const x=j*2/cols-1
         far.copy(temp).addScaledVector(normal,x*width).addScaledVector(down,width*.134*x*x)
           .addScaledVector(direction,-.024*Math.abs(x)*smooth(.943,1,u))
         // Evaluate the blade floor in rider space, including bank and
         // the height of the jade setting under the back folds.
         tempInSword.copy(far).applyQuaternion(hips.quaternion).add(hips.position)
         if(tempInSword.y<.121&&Math.abs(tempInSword.x)<.32){
            tempInSword.y=.121
            far.copy(tempInSword).sub(hips.position).applyQuaternion(undo)
         }
         xyz.setXYZ(i*(cols+1)+j,far.x,far.y,far.z)
       }
     }
     xyz.needsUpdate=true;geo.computeVertexNormals()
   }
   return {mesh,stepFrame,reset(){first=true;correction=0}}
 })
 let visible=false
 function show(yes:boolean){
   if(yes&&!visible)for(const s of strips)s.reset()
   visible=yes
   for(const s of strips)s.mesh.visible=yes
 }
 show(false)
 const tempInSword=V(),undo=new T.Quaternion()
 function update(t:number,dt:number,air:Air){
   if(!visible)return
   undo.copy(hips.quaternion).invert()
   for(const s of strips)s.stepFrame(t,dt,air)
 }
 return {show,update}
}
