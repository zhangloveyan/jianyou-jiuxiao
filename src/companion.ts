import * as T from 'three'
import {rider,Pose} from './hero'
import {V,Vec,Batch,smooth,sin,cos,gold,gilt,ivory,TAU,env,group,clamp,damp} from './forms'
import {Journey,ford} from './story'
import {Pilot,delta} from './flight'
import {resolve,gateAt} from './land'
import {whaleEye} from './skyfolk'

export function relic(scene:T.Object3D){
 const b=new Batch(),root=group(scene)
 for(const s of [-1,1]){
    const a=V(0,0,-1.35),m=V(s*.086,0,.42),e=V(0,.026,.48)
    b.face(a,m,e,a,s<0?0xb2ffff:0xf6e9bc)
    b.rod(a,m,.002,0xfdf9c6,.008)
    b.rod(V(0,.009,-1.21),e,.0015,gold,.01)
    b.curve([V(0,0,.45),V(.087*s,.021,.508),V(.201*s,.004,.392)],.045,gold,.003)
 }
 b.rod(V(0,0,.45),V(0,0,.93),.032,0x613b32,.022)
 for(let j=0;j<6;j++)b.oval(0,0,.56+.062*j,.031,.029,.009,j===5?0xc42512:gold)
 b.oval(0,-.056,.95,.044,.049,.045,0xe69e39);b.post(0,-.116,.95,.054,.049,gilt,.032)
 b.mesh(root)
 const frays=[-1,1].map(s=>{
   const g=new T.PlaneGeometry(.058,.79,1,16)
   const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:0xdd3119,side:T.DoubleSide}))
   root.add(mesh);mesh.frustumCulled=false
   return {s,p:g.attributes.position}
 })
 return {root,update(t:number,wind:number){
    for(const {s,p} of frays){
       for(let i=0;i<=16;i++){
         const f=i/16,a=f*8.+s*.43-t*4
         for(let j=0;j<2;j++)p.setXYZ(i*2+j,(j-.5)*.057*(1-f*.51)+f*(.083*s+.14*sin(a)),.015-f*(.67-wind*.49+.056*s)+f*.056*sin(a*2),.87+f*(.35+wind*.52+.082*cos(a)))
       }
       p.needsUpdate=true
    }
 }}
}
function waterDoor(scene:T.Scene){
 const plane=new T.Mesh(new T.PlaneGeometry(9,9).rotateX(-Math.PI*.5),new T.ShaderMaterial({
  uniforms:{...env,seal:{value:0},show:{value:0},shatter:{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float time,seal,show,shatter;varying vec2 q;
  void main(){
    vec2 p=abs(q);float d=max(p.x,p.y),a=min(p.x,p.y);
    float k=d-1.52-shatter*(.66+.39*sin(a*5.+time*6.));
    float lines=exp(-abs(k)*43.)+.37*exp(-abs(k)*6.)+.8*exp(-abs(k-.17)*82.);
    float beam=exp(-abs(k-.36)*65.)*smoothstep(.4,1.2,a);
    float run=1.-smoothstep(seal*2.,seal*2.+.16,a);
    float water=sin(length(p)*15.-time*4.2);
    vec3 col=vec3(1.,.62,.16)*((lines+beam)*run+.11*exp(-abs(k)*1.6));
    col+=vec3(.18,.59,.78)*(.28+.13*water)*(1.-smoothstep(.18,2.28,d));
    gl_FragColor=vec4(col*show,1.);
  }`
 }))
 scene.add(plane);plane.renderOrder=4
 const rays=group(scene)
 const mat=new T.MeshBasicMaterial({color:0xffda77,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const beams=new T.InstancedMesh(new T.ConeGeometry(.024,1,5),mat,68)
 beams.frustumCulled=false;rays.add(beams)
 const node=new T.Object3D()
 return (story:Journey,center:Vec,yaw:number)=>{
   const time=story.time,show=story.step===6&&story.water?clamp(story.still*2+story.broken):story.step===7?1-smooth(10,15,story.reunion):0
   rays.visible=plane.visible=show>.01
   if(!plane.visible)return
   plane.position.copy(center);plane.position.y=.062;plane.rotation.y=-yaw
   const u=plane.material.uniforms
   u.seal.value=story.step===7?1:clamp(story.still/2.6)
   u.show.value=show;u.shatter.value=story.broken
   rays.position.copy(plane.position);rays.rotation.y=-yaw
   mat.opacity=show*.7
   for(let i=0;i<68;i++){
     const h=(time*.4+i*.613)%1
     const w=(i%17-8)/5.2,d=i%2?1.53:-1.53
     node.position.set(i%4<2?w:d,3*h,i%4<2?d:w)
     node.scale.set(.72,(.09+.21*sin(h*Math.PI))*(1-h),.72)
     node.updateMatrix();beams.setMatrixAt(i,node.matrix)
   }
   beams.instanceMatrix.needsUpdate=true
 }
}
export function companion(scene:T.Scene){
 const actor=rider(scene,true),sister=actor.root,door=waterDoor(scene),sword=relic(scene)
 const home=group(scene),b=new Batch()
 // Two little porcelain bowls on the left balustrade.
 for(let i=0;i<2;i++){
   const x=-7.54-i*.53
   b.post(x,96.845,634,.088,.058,0x1d4251)
   b.post(x,96.89,634,.092,.113,ivory,.184,20)
   b.post(x,97.003,634,.186,.012,0x356c89,.186,20)
   b.post(x,97.016,634,.178,.003,0xd7c7b6,.178,20)
   b.rod(V(x-.17,97.03,633.94),V(x+.196,97.054,634.08),.012,gold)
 }
 b.mesh(home)
 const ref=V(),goal=V(),last=V(),right=V(),front=V(),flight=V()
 let shown=false,mirrored=false,lead=0,travel=0,closeYaw=0
 const face:Pose={age:0,raise:0,opacity:0,glance:0}
 const play=(story:Journey,p:Pilot,dt:number,whale:T.Group,active:boolean)=>{
   const t=story.time,phase=story.reunion,at=p.pos
   const yaw=p.dir.x
   right.set(cos(yaw),0,sin(yaw));front.set(sin(yaw),0,-cos(yaw))
   const left=(x:number,z:number)=>goal.copy(at).addScaledVector(right,-x).addScaledVector(front,z)
   left(1.43,.16);ref.copy(goal);ref.y=0
   door(story,ref,yaw)
   const ghost=story.reveal>.018&&story.step<6&&!story.partner
   const emerging=story.step===6&&story.still>1.56
   const memory=story.memory>=0&&story.memory<8.4&&story.byStone
   const inEye=story.echo>=0&&story.echo<6&&story.byWhale&&!memory&&!ghost&&story.step<6
   const waiting=story.step===6&&!story.partner
   const mirror=ghost||emerging
   const both=story.partner
   const show=active&&(mirror||both||memory||inEye)
   if(show&&!sister.parent)scene.add(sister)
   else if(!show&&sister.parent)sister.removeFromParent()
   sister.visible=show
   home.visible=story.save.unlocked&&story.step===8
   if(show){
      if(mirrored!==mirror){sister.traverse(o=>o.layers.set(mirror?2:0));mirrored=mirror}
      let angle=-yaw,bank=0,air=.02,scale=1
      face.age=0;face.opacity=face.glance=face.reach=face.nod=face.raise=0
      if(mirror){
        left(1.98,1.39)
        goal.y=.24+sin(t*2)*.07
        angle-=.94
        scale=emerging?smooth(1.53,2.5,story.still):story.reveal*1.18
        face.reach=emerging?1:1-smooth(2,14,p.speed);face.nod=-.5
      }else if(memory){
        goal.set(-508,219,149.8);angle=Math.PI;scale=6.8*smooth(0,1.2,story.memory)*(1-smooth(7.,8.4,story.memory))
        face.raise=.85;face.age=3.1;face.opacity=1;face.reach=.6
      }else if(inEye){
        const eye=whale.worldToLocal(at.clone()).x>0?1:-1
        goal.copy(whale.localToWorld(whaleEye(eye).add(V(2.08*eye,-.67,-.49))))
        angle=-eye*1.52+whale.rotation.y
        scale=.85*smooth(.2,1.4,story.echo)*(1-smooth(4.6,6,story.echo))
        face.reach=.68
      }else if(story.step===7&&phase<15){
        const a=smooth(0,2.37,phase)
        left(1.27-.105*smooth(4,7,phase)*(1-smooth(9,11,phase)),.12)
        goal.y=-1.87+(at.y+1.87)*a+.051*sin(t*2.)
        angle-=(1.13+.39*smooth(5,7,phase)*(1-smooth(9.45,11.9,phase)))*(1-smooth(12.5,15,phase))
        face.reach=smooth(1.67,3.2,phase)*(1-smooth(4.06,5.72,phase))+.89*smooth(6.5,7.85,phase)*(1-smooth(9.5,10.3,phase))
        face.nod=1.34*smooth(5.2,6.4,phase)*(1-smooth(9.34,10.7,phase))
        face.raise=.65*smooth(10.6,11.9,phase)*(1-smooth(12.53,13.54,phase))
        scale=.83+.17*a
      }else{
        air=clamp(p.speed/60);bank=p.bank*.84
        travel+=dt*(.64+air)
        lead=damp(lead,air>.57?1:0,1.46,dt)
        left(2.15+air*1.26+Math.abs(bank)*2.3,.32+lead*(3.77+3.14*sin(travel))-.85*Math.abs(bank))
        goal.y+=.12+.18*sin(2.1*t)+lead*.43
        if(shown&&last.distanceTo(goal)<12)goal.lerp(last,Math.exp(-dt*9))
        resolve(goal,.47)
        angle-=.38*(1-air)
        if(goal.distanceTo(at)<1.18)goal.copy(at).addScaledVector(right,-1.44)
      }
      sister.position.copy(goal)
      if(!shown||mirror||memory||inEye)closeYaw=angle
      closeYaw+=delta(closeYaw,angle)*(1-Math.exp(-dt*9.5))
      sister.rotation.set(p.dir.y*.43*air,closeYaw,-bank*.71,'YXZ')
      sister.scale.setScalar(Math.max(.001,scale))
      actor.update(t+2.72,0,air,bank,face)
      last.copy(goal)
   }
   shown=show
   const arrive=story.step===5&&story.portal>=1.72&&story.byGate&&!story.partner
   const parked=home.visible&&!both
   sword.root.visible=active&&(arrive||waiting||parked)
   if(!sword.root.visible)return
   const o=sword.root
   o.rotation.set(0,-yaw,0)
   if(parked){o.position.set(-3.2,96.73+.12*sin(2*t),638);o.rotation.y=.38}
   else if(arrive){
      flight.copy(gateAt).add(V(-2,0,-36))
      if(p.pos.z<gateAt.z+8)flight.copy(at).addScaledVector(front,33)
      o.position.copy(flight).lerp(left(1.46,1.05),smooth(1.72,5.4,story.portal))
      o.position.y+=1.04
      o.rotation.y+=Math.PI*(1-smooth(3.87,5.47,story.portal))
   }else{
      const lag=story.portal<0?1:smooth(9.,12.,story.portal)
      const d=ford.clone().sub(at).normalize()
      const near=story.water
      left(1.42,.46);goal.y+=.96
      if(near){
         goal.y=Math.max(.13,1.05-.88*smooth(1.76,3,story.still))
         goal.x+=story.broken*1.02*sin(t*8)
         goal.z+=story.broken*cos(t*8)
      }else{
         goal.lerp(flight.copy(at).addScaledVector(front,2.3).addScaledVector(right,-1.73).addScaledVector(d,1.6),lag)
         goal.y=Math.max(at.y+.49,goal.y)
         o.rotation.y-=delta(yaw,Math.atan2(d.x,-d.z))*lag
         o.rotation.x=-.23*lag*(.5+.5*cos(t*3.6))
      }
      o.position.copy(goal);o.position.y+=.063*sin(t*3)
   }
   sword.update(t,clamp(p.speed/22))
 }
 return Object.assign(play,{subject:sister})
}
