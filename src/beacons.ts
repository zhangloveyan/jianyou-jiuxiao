import {gateScale as k,atGate} from './realms/layout'
import * as T from 'three'
import {Batch,V,Vec,gold,gilt,env,rng,group,sin,cos,TAU,clamp,smooth,bronze,ivory} from './forms'
import {gateAt} from './land'
import {Journey,tower,stone} from './story'
import {Pilot} from './flight'
import {whaleEye} from './skyfolk'
import {palace} from './palace'

// A single draw call for the warm cores, halos and star-like highlights of the lanterns.
function motes(parent:T.Object3D,count:number,color:number){
 const values=new T.Float32BufferAttribute(new Float32Array(count*3),3)
 const sizes=new T.Float32BufferAttribute(new Float32Array(count),1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',values);geo.setAttribute('size',sizes)
 const mat=new T.ShaderMaterial({
    uniforms:{dye:{value:new T.Color(color).convertLinearToSRGB()},opacity:{value:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float size;varying float a;
     void main(){vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       gl_PointSize=clamp(size*1160./max(1.,-p.z),1.,170.);
       a=step(.001,size)*smoothstep(.05,2.,-p.z);}`,
    fragmentShader:`uniform vec3 dye;uniform float opacity;varying float a;void main(){
       vec2 p=abs(gl_PointCoord-.5)*2.;float r=length(p);
       float k=exp(-5.*r)+exp(-r*12.)+.32*exp(-min(p.x,p.y)*26.-r*4.);
       gl_FragColor=vec4(dye,opacity*a*k*(1.-smoothstep(.78,1.,r)));}`
 })
 const m=new T.Points(geo,mat);m.renderOrder=8;m.frustumCulled=false;parent.add(m)
 let dirty=false
 return {m,set(i:number,x:number,y:number,z:number,size:number){
    dirty=true
    values.setXYZ(i,x,y,z);sizes.setX(i,size)
 },update(alpha=1){m.visible=alpha>.002;mat.uniforms.opacity.value=alpha
    if(m.visible&&dirty){values.needsUpdate=sizes.needsUpdate=true;dirty=false}}}
}
function thunder(scene:T.Scene){
 const b=new Batch(),r=rng(825)
 for(let j=0;j<7;j++){
    let a=V(-524+r()*186-83,480,r()*148+70)
    for(let k=0;k<24;k++){
      const c=a.clone().add(V((r()-.47)*21,-7-r()*6,(r()-.5)*9))
      b.rod(a,c,.32,ivory,.18,4)
      if(r()<.17)b.rod(c,c.clone().add(V((r()-.55)*37,-r()*29,6)),.21,ivory,.007,4)
      a=c
    }
 }
 const mat=new T.MeshBasicMaterial({color:0x81d9ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const mesh=b.mesh(scene,mat)
 return (s:Journey,calm:boolean)=>{
    const a=s.memory
    mesh.visible=s.storm>.01&&!calm
    mat.opacity=s.storm*(.12+.78*Math.exp(-((a-1)**2)*13)+.83*Math.exp(-((a-4)**2)*11))
 }
}
export function beacons(scene:T.Scene,whale:T.Group){
 const b=new Batch(),rand=rng(14),bolt=thunder(scene)
 const memoryWhale=whale.clone()
 scene.add(memoryWhale)
 memoryWhale.scale.setScalar(.12);memoryWhale.rotation.y=-1.27
 // Bell and pavilion. The gallery is open so that the bronze bell can swing.
 const anchor=group(scene,224,366,-187),bell=group(anchor)
 b.post(0,-4.6,0,2.62,4.36,0x986132,1.87,28)
 b.oval(0,-.39,0,1.88,1.12,1.88,bronze,22)
 for(const y of [-4.66,-4.28,-1.1]){
    const r=y< -2?2.69:2.12
    b.post(0,y,0,r,.16,gold,r,28)
 }
 for(let i=0;i<20;i++){
   const a=i*TAU/20
   b.rod(V(2.59*cos(a),-4.35,2.59*sin(a)),V(1.98*cos(a),-.89,1.98*sin(a)),.033,gilt,.066)
 }
 b.oval(0,-4.92,0,.38,.68,.38,gold)
 b.mesh(bell)
 for(const x of [-4.3,4.3])for(const z of [-4.3,4.3]){
   b.post(x,-7,z,.31,8,0x823525)
   b.post(x,-.4,z,.38,1,gold)
 }
 b.box(0,.9,0,10,.42,10,bronze)
 b.post(0,1.01,0,9.2,3.82,0x244356,1.32,8)
 b.post(0,.89,0,9.31,.24,gilt,9.24,8)
 b.post(0,4.84,0,.71,4.7,gold,.02,10)
 b.mesh(anchor)
 // Small corbelled lamp houses on both sides of the whale's saddle.
 const bulbs=new T.InstancedMesh(new T.OctahedronGeometry(1.34,1),new T.MeshBasicMaterial({color:0xffdb82}),12)
 bulbs.frustumCulled=false
 whale.add(bulbs)
 const locs:Vec[]=[]
 for(let i=0;i<12;i++){
   const z=-70+11.5*Math.floor(i/2),y=25.48
   const x=(i%2?1:-1)*9.8*Math.sqrt(1-((z+41)/44)**2)
   b.post(x,y,z,.24,7.4,gold,.14,7)
   b.post(x,y+4.91,z,1.45,.34,bronze,1.5,8)
   b.post(x,y+7.32,z,2.25,1.12,0x26465a,.17,6)
   b.post(x,y+8.35,z,.26,1.33,gilt,.01)
   locs.push(V(x,y+6.18,z))
 }
 b.mesh(whale)
 const lamp=motes(whale,124,0xffb446),harbour=motes(scene,130,0xffb751)
 const shine=motes(scene,128,0xffd675),road=motes(scene,122,0x8ffafa)
 const stormLight=motes(scene,105,0x7dcaff)
 const frame=motes(scene,344,0xffc45a),pupils=motes(whale,2,0xffb446)
 const lightRing=new T.Mesh(new T.RingGeometry(.978,1,126),new T.MeshBasicMaterial({color:0xffdb85,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(lightRing);lightRing.position.set(224,364,-187);lightRing.rotation.x=Math.PI*.5
 const ring2=lightRing.clone();ring2.rotation.x=.33;scene.add(ring2)
 const guide=new T.Group();scene.add(guide)
 const border=new T.MeshBasicMaterial({color:0xffdb76,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 for(const s of [-1,1]){
    b.box(118*s,0,0,.86,237,.86,gilt);b.box(0,118*s,0,237,.86,.86,gilt)
    b.box(115*s,0,0,.21,231,.21,gilt);b.box(0,115*s,0,231,.21,.21,gilt)
    for(const k of [-1,1])for(let j=0;j<3;j++){
      const q=109-3*j
      b.box(s*q,k*(q-11),0,.88,22,.8,gold);b.box(s*(q-11),k*q,0,22,.88,.8,gold)
    }
 }
 b.mesh(guide,border)
 guide.position.copy(gateAt);guide.scale.setScalar(k)
 const portalPane=new T.Mesh(new T.PlaneGeometry(230,230),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{...env,opening:{value:0}},
   vertexShader:`varying vec2 p;void main(){p=2.*(uv-.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float opening,time;varying vec2 p;void main(){
     vec2 a=abs(p);
     float d=max(a.x,a.y),h=sin(p.x*77.+sin(time+.7*p.y)*5.);
     float k=exp(-5.*(1.-d))*(.5+.33*h+.16*sin(193.*p.x+time*3.));
     gl_FragColor=vec4(vec3(.27,.73,1.)*k+vec3(1.,.66,.24)*exp(-abs(d-.966)*105.),opening*.71);
   }`
 }))
 guide.add(portalPane)
 const lineMat=new T.MeshBasicMaterial({color:0xffb646,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const rails=new T.Group();scene.add(rails)
 for(const s of [-1,1])b.rod(atGate(s*2,-44,264),atGate(s*2,0,1),.15,gold,.08,6)
 b.mesh(rails,lineMat)
 const m=new T.Matrix4(),v=V(),ey=whaleEye(1)
 for(let i=0;i<108;i++){
   const a=i/107, x=310*(a-.5),h=7+23*(.5+.5*cos(x*TAU/310))
   harbour.set(i,x,h+4.1,i%2?370.57:353.37,3+rand()*2)
 }
 for(let i=108;i<130;i++)harbour.set(i,i%2?58:-58,5+rand()*6,251+rand()*151,5.6)
 // Dim mineral tracery embedded in the stone. It also works when flashes are disabled.
 for(let j=0;j<105;j++){
    const u=j/105,a=u*TAU*6
    stormLight.set(j,stone.x+sin(a)*5.7,stone.y-22+u*42,stone.z+3.55,2.15+rand()*2)
 }
 let previousGlow=0
 const anchors=[[1,1],[-1,1],[-1,-1],[1,-1]]
 return (s:Journey,p:Pilot,dt:number,calm:boolean)=>{
   const t=s.time,c=s.clock,frac=c<0?0:c%1.46
   const pulse=c<0?0:Math.exp(-frac*2.56)
   bolt(s,calm)
   stormLight.update(s.storm*.47)
   memoryWhale.visible=s.memory>=0&&s.memory<7.9&&s.byStone
   if(memoryWhale.visible){
     const k=s.memory/8
     memoryWhale.position.set(-535+58*k,235+sin(k*3.14)*6,155+7*k)
     memoryWhale.scale.setScalar(.126*smooth(0,.13,k)*(1-smooth(.83,1,k)))
   }
   bell.rotation.z=sin(frac*5)*pulse*.51
   lightRing.visible=ring2.visible=c>=0
   lightRing.scale.setScalar(3+frac*55);ring2.scale.setScalar(3+frac*47)
   lightRing.material.opacity=.88*pulse
   const glow=s.glow
   for(let i=0;i<s.lamps;i++){
      const v=locs[i]
      const x=c>=0?clamp((c-i*1.46)*2):1
      bulbs.setMatrixAt(i,m.makeScale(1,x,1).setPosition(v))
      lamp.set(i,v.x,v.y,v.z,10+sin(t*2+i)*2)
   }
   bulbs.count=s.lamps;bulbs.visible=s.lamps>0
   if(bulbs.visible)bulbs.instanceMatrix.needsUpdate=true
   if(glow>0||previousGlow>0)for(let i=12;i<124;i++){
      const k=(i-12)/112
      const radius=4+18*sin(Math.PI*k)
      lamp.set(i,(i%2?1:-1)*radius,4+radius*.48+sin(k*37+t)*2,-109+192*k,7*glow)
   }
   previousGlow=glow
   lamp.update(s.lamps||glow?1:0)
   for(let i=0;i<2;i++)pupils.set(i,(i?1:-1)*ey.x,ey.y,ey.z,2.6+.46*sin(t*3))
   pupils.update(.12+.29*glow)
   harbour.update(Math.max(env.night.value*.94,s.step===7?.85:0))
   const to=whale.position
   if(c>=0)for(let i=0;i<128;i++){
     const k=(i/128+t*.27)%1
     v.copy(tower).lerp(to,k)
     const q=sin(k*Math.PI)
     shine.set(i,v.x+4*q*sin(k*34+t),v.y+q*53+sin(t*3+i),v.z+4*q*cos(k*34+t),3+q*4)
   }
   shine.update(c>=0?.43:0)
   if(s.step===4)for(let i=0;i<122;i++){
      const k=(i/122+t*.083)%1
      v.copy(to).lerp(stone,k)
      road.set(i,v.x+6*sin(i*21+t),v.y+292*sin(k*Math.PI)+5*cos(i*9),v.z+7*sin(i*27),7+4*cos(i*13))
   }
   road.update(s.step===4?.82:0)
   const age=s.portal
   const l=s.lights*(1-smooth(350,550,p.pos.distanceTo(gateAt)))
   guide.visible=rails.visible=l>.01
   if(!guide.visible){frame.update(0);return}
   guide.position.z=gateAt.z+(p.pos.z>gateAt.z?45:-45)*k
   border.opacity=l*.36;portalPane.material.uniforms.opening.value=l*.57
   lineMat.opacity=l*.57
   for(let i=0;i<332;i++){
      const j=Math.floor(i/83),[x,y]=anchors[j],u=i%83
      const r=smooth(j*.79,j*.79+.6,age)
      const d=(u%41)/41*116
      frame.set(i,gateAt.x+x*k*(118-(u<41?d:0)),gateAt.y+y*k*(118-(u<41?0:d)),guide.position.z+1,r*(u===0?64:12+6*sin(t*4+u*.34)))
   }
   for(let i=0;i<12;i++){
     const span=(i%3-1)*68,edge=i<6?93:-93
     frame.set(332+i,gateAt.x+k*(i%6<3?span:edge),gateAt.y+k*(i%6<3?edge:span),guide.position.z+1,age>=0?23*smooth(2.4,4.,age):0)
   }
   frame.update(l*.5)
 }
}
