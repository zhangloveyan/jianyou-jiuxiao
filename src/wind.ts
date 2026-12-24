import * as T from 'three'
import {env,rng,TAU,V,sin,cos,smooth,clamp,damp,atmosphere} from './forms'
import type {Pilot} from './flight'

// Positions are left in world space, including after banking or leaving the surface.
export function windAndWater(scene:T.Scene){
 const rand=rng(812),n=52,m=8
 const history=Array.from({length:n},()=>({x:0,z:0,w:0,dir:0}))
 const wings=[-1,1].map(sign=>{
    const g=new T.PlaneGeometry(1,1,m,n-1)
    const mesh=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:env,transparent:true,side:T.DoubleSide,depthWrite:false,
      vertexShader:`varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:atmosphere+`varying vec2 coord;
      void main(){
       vec2 p=vec2(coord.x,1.-coord.y);
       float wave=n2(p*vec2(13.,26.)-time*vec2(1.7,3.8));
       float foam=n2(p*vec2(31.,67.)-time*vec2(.9,4.7));
       float crest=smoothstep(.28,.88,p.x)*(wave+foam*.55);
       float k=sin(p.x*3.14159)*smoothstep(.0,.09,p.y)*(1.-smoothstep(.24,1.,p.y));
       vec3 c=mix(vec3(.045,.59,.72),vec3(.88,1.,1.),crest+.41*foam);
       gl_FragColor=vec4(c*mix(vec3(1.),vec3(.53,.86,1.),night),k*(.54+crest*.59));
      }`
    }))
    mesh.frustumCulled=false;mesh.renderOrder=4;mesh.material.forceSinglePass=true;scene.add(mesh)
    return {mesh,sign,p:g.attributes.position}
 })
 const count=720,geo=new T.BufferGeometry()
 const spray=new T.Float32BufferAttribute(new Float32Array(count*3),3)
 const bright=new T.Float32BufferAttribute(new Float32Array(count),1)
 geo.setAttribute('position',spray);geo.setAttribute('opacity',bright)
 const drops=new T.Points(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute float opacity;varying float a;
   void main(){a=opacity;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(39.*opacity/max(.1,-p.z),1.,11.);}`,
   fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(.62,.94,1.,a*(1.-smoothstep(.19,.99,r)));}`
 }))
 drops.renderOrder=6;drops.frustumCulled=false;scene.add(drops)
 const data=Array.from({length:count},()=>({v:V(),p:V(),life:0}))
 const flicker=Float32Array.from(data,(_,i)=>.39+.58*sin(i*74)**2)
 let last=0,spawn=0,cur=0,water=0,dry=true
 drops.visible=false
 for(const {mesh} of wings)mesh.visible=false
 // Peripheral eddies, advected away from the rider as she breaks the cloud layer.
 const gust=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:false,uniforms:{...env,power:{value:0},braking:{value:0},roll:{value:0}},
   vertexShader:`varying vec2 v;void main(){gl_Position=vec4(position.xy,0.,1.);v=position.xy;}`,
   fragmentShader:atmosphere+`uniform float power,braking,roll;varying vec2 v;
    void main(){
      vec2 p=v*vec2(1.2,1.)+vec2(roll*.14,0.);
      float d=length(p);
      vec2 u=vec2(d*4.-time*3.5,atan(p.y,p.x)*3.2);
      float f=n2(u)+.32*n2(u*2.9+time*.6)+.18*n2(u*7.);
      float veil=smoothstep(.23,1.38,d+.72*f-.29);
      float brake=exp(-abs(d-.94+braking*.51)*34.)*braking;
      vec3 c=mix(vec3(.94,.978,1.),vec3(.21,.4,.63),night);
      gl_FragColor=vec4(c,clamp(power*veil*(.51+.28*f)+.29*brake,0.,.86));
    }`
 }))
 gust.frustumCulled=false;gust.renderOrder=25;scene.add(gust)
 return (f:Pilot,t:number,dt:number,power:number)=>{
    const at=f.pos
    gust.material.uniforms.power.value=power
    gust.material.uniforms.roll.value=f.bank
    gust.material.uniforms.braking.value=f.brake
    gust.visible=power+f.brake>.015
    const speed=clamp(f.speed/43)
    const w=smooth(.037,.84,speed)*(1-smooth(1.22,8.4,at.y))
    // Once the last wake and droplet have expired, high-altitude flight
    // doesn't need the 720 particle simulation or any buffer uploads.
    if(!w&&dry)return 0
    if(dry||Math.hypot(history[0].x-at.x,history[0].z-at.z)>15){
       for(const p of history){p.w=0;p.x=at.x;p.z=at.z}
       for(const d of data)d.life=0
    }
    dry=false
    last+=dt
    if(last>.015){history.unshift(history.pop()!);last%=.015}
    const head=history[0]
    head.x=at.x;head.z=at.z;head.dir=f.dir.x;head.w=w
    const visible=history.some(e=>e.w>.008)
    for(const {sign,mesh,p} of wings){
       mesh.visible=visible
       if(!mesh.visible)continue
       for(let j=0;j<n;j++){
          const s=j/(n-1),h=history[j]
          const rise=h.w*Math.pow(Math.max(0,sin(Math.PI*Math.pow(s,.65))),2)
          for(let i=0;i<=m;i++){
            const u=i/m,noise=.71+.18*sin(t*7-s*42+sign)+.16*sin(84*s+u*6-t*13)
            const d=sign*(.067+h.w*(.44+s*10.6+u*(1+s*4.5)))
            const y=.044+rise*(1.86+f.speed*.017)*Math.pow(u,1.92)*noise
            p.setXYZ(j*(m+1)+i,h.x+d*cos(h.dir),y,h.z+d*sin(h.dir))
          }
       }
       p.needsUpdate=true
    }
    water=damp(water,w,6,dt)
    spawn+=dt*(w*1040+water*180)
    for(;spawn>=1;spawn--){
       const e=data[cur++%count],s=rand()<.5?-1:1,a=f.dir.x,u=rand()
       e.p.set(at.x+.23*s*cos(a),.15+rand()*.3,at.z+.23*s*sin(a))
       const k=s*(2+u*9),v=f.speed*(.03+rand()*.38)
       e.v.set(k*cos(a)+v*sin(a),2+rand()*7,k*sin(a)-v*cos(a))
       e.life=.46+rand()*.52
    }
    let active=0
    for(let i=0;i<count;i++){
       const e=data[i]
       if(e.life<=0)continue
       e.v.y-=dt*18;e.p.addScaledVector(e.v,dt);e.life-=dt
       if(e.p.y<0||e.life<=0){e.life=0;continue}
       spray.setXYZ(active,e.p.x,e.p.y,e.p.z)
       bright.setX(active++,clamp(e.life*2.7)*flicker[i])
    }
    drops.visible=active>0
    if(active){
       geo.setDrawRange(0,active)
       spray.clearUpdateRanges();bright.clearUpdateRanges()
       spray.addUpdateRange(0,active*3);bright.addUpdateRange(0,active)
       spray.needsUpdate=bright.needsUpdate=true
    }else if(!visible&&!w&&water<.001){dry=true;water=0;spawn=0}
    return water
 }
}
