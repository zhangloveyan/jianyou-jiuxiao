import * as T from 'three'
import {V,Vec,TAU,sin,cos,smooth,clamp,gold,gilt,ivory,Batch,solid,group,rng} from './forms'
import {whaleModel} from './leviathan'
export {whaleEye} from './leviathan'
import {swordRiver} from './swordRiver'
import {palace} from './palace'
import type {Journey} from './story'
const rand=rng(6683)
const swimPath=new T.CatmullRomCurve3([
 V(156,402,40),V(577,461,112),V(884,518,60),V(840,530,-420),V(552,538,-603),V(613,570,-814),V(795,746,-1060),V(835,782,-1199),V(359,861,-1461),V(-142,842,-1350),V(-572,689,-964),V(-769,555,-549),V(-770,412,28),V(-474,370,404),V(-175,411,121)
],true,'catmullrom',.44)
export function whalePoint(t:number,out=V()){return swimPath.getPoint(((t/300)%1+1)%1,out)}
export function cloudWhale(scene:T.Scene,tiles:T.Material=solid){
 const root=group(scene)
 const {ping,turn,detail}=whaleModel(root,tiles)
 const p=V(),ahead=V(),behind=V(),target=V()
 const rotation=new T.Quaternion()
 const hold=new T.Group(),from=new T.Group()
 const departure=new T.CubicBezierCurve3()
 const course=new T.Object3D()
 let age=-1,stay=0,duration=0,approach=5
 // Intercept a future point on the route at cruising speed. Blending back to
 // the current point over a fixed interval caused long, sideways jumps.
 function leave(time:number){
   const {v0,v1,v2,v3}=departure
   v0.copy(hold.position)
   duration=12
   while(whalePoint(time+duration,v3).distanceTo(v0)>duration*27&&duration<130)duration+=2
   const reach=Math.min(235,v0.distanceTo(v3)*.32+26)
   v1.set(0,.52,-1).applyQuaternion(hold.quaternion).multiplyScalar(reach).add(v0)
   v2.copy(v3).sub(whalePoint(time+duration-.7,target)).normalize().multiplyScalar(-reach).add(v3)
   v2.y+=reach*.17
 }
 const anchor=(p:Vec,yaw:number,near=false)=>{
    age=0;duration=0;stay=near?36:28
    hold.position.copy(p);hold.rotation.set(0,yaw,0,'YXZ')
    from.position.copy(root.position);from.quaternion.copy(root.quaternion)
    if(near){age=5;root.position.copy(hold.position);root.quaternion.copy(hold.quaternion);root.updateMatrixWorld()}
    else if(from.position.distanceTo(p)>600){
      from.position.set(p.x+sin(yaw)*249,p.y+133,p.z+cos(yaw)*249)
      from.rotation.set(-.31,yaw,0,'YXZ')
    }
    approach=near?5:Math.max(5,from.position.distanceTo(p)/43)
 }
 const release=()=>{age=-1}
 const update=(time:number,t:number,dt=0,story?:Journey)=>{
   ping.value=story?.echo??-1
   whalePoint(time,p)
   whalePoint(time+1.4,ahead).sub(p).normalize()
   behind.copy(p).sub(whalePoint(time-1.4,target)).normalize()
   const bank=clamp((behind.x*ahead.z-behind.z*ahead.x)*2.3,-1,1)
   const d=ahead.add(behind).normalize()
   root.position.copy(p);root.position.y+=1.34*sin(t*.52)
   root.rotation.set(Math.asin(clamp(d.y,-1,1))+.012*sin(t*.6),Math.atan2(-d.x,-d.z),
     -.098*bank+.042*sin(t*.43),'YXZ')
   turn.value=bank
   if(age>=0){
      age+=dt
      if(!duration&&story?.holdWhale)stay=Math.max(stay,age+7)
      if(age<stay){
         const a=smooth(0,approach,age)
         root.position.lerpVectors(from.position,hold.position,a)
         root.position.y+=.48*sin(t*.85)
         root.quaternion.copy(from.quaternion).slerp(hold.quaternion,a)
         root.rotateZ(.017*sin(.7*t))
         root.rotateY(.066*sin(.57*t)*a)
         turn.value=0
      }else{
         if(!duration)leave(time-(age-stay))
         const u=clamp((age-stay)/duration)
         const a=smooth(0,.22,u),b=smooth(.77,1,u)
         const f=u*u*(2-u)
         departure.getPoint(f,target)
         departure.getPoint(Math.min(1,f+.008),ahead)
         departure.getPoint(Math.max(0,f-.008),behind)
         ahead.sub(behind).normalize()
         course.rotation.set(clamp(Math.asin(clamp(ahead.y,-1,1)),-.48,.48),
           Math.atan2(-ahead.x,-ahead.z),.036*sin(t*.43),'YXZ')
         target.y+=.48*(1-a)*sin(t*.85)+1.34*a*sin(t*.52)
         root.position.lerp(target,1-b)
         rotation.copy(hold.quaternion).slerp(course.quaternion,a)
         root.quaternion.slerp(rotation,1-b)
         root.rotateZ(.017*sin(.7*t)*(1-a))
         root.rotateY(.066*sin(.57*t)*(1-a))
         turn.value*=b
         if(u===1)release()
      }
   }
   root.userData.bank=turn.value
   root.userData.dip=8*smooth(0,1.6,ping.value)*(1-smooth(4,7,ping.value))
   root.updateMatrixWorld()
 }
 return {root,update,anchor,release,detail}
}

export function flock(scene:T.Scene){
 const b=new Batch(),count=60,river=swordRiver(scene)
 b.oval(0,1.58,0,.139,.177,.14,0x292135)
 b.rod(V(0,1.69,0),V(-.12,1.45,.67),.065,0x181629,.025)
 b.post(0,.66,0,.24,.77,0xe5f5ff,.196)
 b.rod(V(0,.97,0),V(0,.33,.58),.139,0x457994,.335)
 for(const s of [-1,1]){
   b.rod(V(s*.163,1.312,0),V(s*.324,.96,.21),.1,0xfdf7d7,.146)
   b.rod(V(s*.084,.852,0),V(s*.068,.03,.167*s),.1,0x3c4144,.064)
 }
 b.rod(V(0,0,-1.33),V(0,0,1.02),.055,0x96ffff)
 const body=b.mesh(scene);scene.remove(body)
 const riders=new T.InstancedMesh(body.geometry,solid,count)
 const bm=new T.MeshBasicMaterial({color:0xffdf9b,depthWrite:false,transparent:true,opacity:.49})
 const lines=new T.InstancedMesh(new T.ConeGeometry(.185,1,5).rotateX(Math.PI/2).translate(0,0,.5),bm,count)
 scene.add(riders,lines);riders.frustumCulled=false;lines.frustumCulled=false
 const offsets=Array.from({length:count},()=>[rand()*.085,(rand()-.5)*151,(rand()-.5)*74,9+rand()*33,rand()*TAU])
 const tmp=new T.Object3D(),origin=V(),start=V(),end=V()
 const subject=V(),projected=V(),clip=new T.Matrix4(),frustum=new T.Frustum(),extent=new T.Sphere()
 const meshes=[riders,lines]
 for(const mesh of meshes)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return (time:number,hero:T.Group,story:Journey|undefined,eye:T.PerspectiveCamera)=>{
  river(time,hero,story)
  // Only the story riders need individual gestures or a timed launch.
  if(!story||!(story.clock>=0||story.portal>=0&&story.portal<10||story.reunion>=0&&story.reunion<24)){
    riders.visible=lines.visible=false
    return
  }
  eye.updateMatrixWorld()
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  subject.set(0,.93,0).applyQuaternion(hero.quaternion).add(hero.position).applyMatrix4(clip)
  let visible=0
  for(let i=0;i<count;i++){
    const [step,dx,dy,span,seed]=offsets[i]
    let trail=span
    const l=story.clock
    const away=story.portal
    const greet=story.reunion
    if(l>=0){
       const u=Math.max(0,l-(i%12)*1.46-(seed*.14))
       const r=Math.min(1,u*.31)
       origin.set(151+dx*1.57,339+Math.abs(dy)*.4,-201+dy)
       start.set(dx*.17,48+dy*.54,61+dy).add(origin)
       end.set(815+dx,503+dy,-1240)
       tmp.position.copy(origin).lerp(start,smooth(0,1.71,u))
       tmp.position.lerp(end,smooth(1.,24.,u))
       tmp.rotation.set(1.09*(1-r)+.094,-.596,-.27*sin(seed+u),'YXZ')
       trail=span*r*.6
       if(u===0)tmp.position.y-=70
    }else if(away>=0&&away<10){
       tmp.position.set(810+dx,501+dy+sin(time+seed)*4,-772-69*away+step*4420)
       if(Math.abs(dx)<8&&Math.abs(dy)<13)tmp.position.y+=23
       tmp.rotation.set(.023,0,.13*sin(seed+time),'YXZ')
       trail=span*.8*(1-smooth(7,10,away))
    }else if(greet>=0&&greet<24){
       const m=smooth(9.8,13.7,greet)
       tmp.position.set((i%2?1:-1)*(10+Math.abs(dx)*.77),23+dy*.22-14*m+sin(seed+time),264+(i%38)*3.21+dy*.43)
       tmp.rotation.set(-m*.58,Math.PI,0,'YXZ');trail=.12
    }
    extent.center.copy(tmp.position)
    extent.radius=trail+3
    if(!frustum.intersectsSphere(extent))continue
    projected.copy(tmp.position).applyMatrix4(clip)
    const r=Math.hypot((projected.x-subject.x)*eye.aspect,(projected.y-subject.y)*.61)
    const fade=smooth(.18,.37,r)*smooth(12,56,eye.position.distanceTo(tmp.position))
    if(fade<.02)continue
    tmp.scale.setScalar(1.18*fade)
    tmp.updateMatrix();riders.setMatrixAt(visible,tmp.matrix)
    tmp.scale.set(fade,fade,trail*fade);tmp.updateMatrix();lines.setMatrixAt(visible++,tmp.matrix)
  }
  for(const mesh of meshes){
    mesh.visible=visible>0;mesh.count=visible
    if(!visible)continue
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0,visible*16)
    mesh.instanceMatrix.needsUpdate=true
  }
 }
}

export function comet(scene:T.Scene){
 const maxCount=42, p=new T.BufferGeometry()
 const a=new T.BufferAttribute(new Float32Array(maxCount*6),3)
 const indices:number[]=[],uv:number[]=[]
 for(let i=0;i<maxCount;i++){
   uv.push(0,i/maxCount,1,i/maxCount)
   const j=i*2
   if(i)indices.push(j-2,j-1,j,j-1,j+1,j)
 }
 p.setAttribute('position',a);p.setAttribute('uv',new T.Float32BufferAttribute(uv,2));p.setIndex(indices)
 const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{hue:{value:V(.1,.86,1.)}},
   vertexShader:`varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec3 hue;varying vec2 tex;
    void main(){float d=abs(tex.x-.5)*2.;float k=pow(1.-tex.y,1.2);gl_FragColor=vec4(hue+vec3(.97,.51,.33)*pow(1.-d,12.),(pow(1.-d,2.)+pow(1.-d,21.)*.46)*k*.77);}`
 })
 const mesh=new T.Mesh(p,mat);mesh.frustumCulled=false;mesh.renderOrder=6;scene.add(mesh)
 const history=Array.from({length:maxCount},()=>V())
 let gap=0
 return (pos:Vec,right:Vec,speed:number,style:number,dt:number)=>{
  if(history[0].distanceTo(pos)>12||speed<.3)history.forEach(v=>v.copy(pos))
  gap+=dt
  if(gap>=.015){history.pop();history.unshift(pos.clone());gap%=.015}
  history[0].copy(pos)
  mesh.visible=speed>.3
  const u=mat.uniforms.hue.value
  style===2?u.set(1,.36,.086):style===1?u.set(.59,.78,1):u.set(.05,.81,1)
  for(let i=0;i<maxCount;i++){
    const v=history[i],w=(.091+.0024*speed)*(1-i/maxCount)
    a.setXYZ(i*2,v.x-right.x*w,v.y-right.y*w,v.z-right.z*w)
    a.setXYZ(i*2+1,v.x+right.x*w,v.y+right.y*w,v.z+right.z*w)
  }
  a.needsUpdate=true
 }
}

// Curved timber keel, folded sail, deck cabin and pennants share one mesh.
export function skyJunk(scene:T.Scene){
 const b=new Batch()
 for(const s of [-1,1]){
   let prev=0
   for(let j=0;j<=30;j++){
     const v=j/15-1,w=Math.pow(Math.max(0,1-v*v),.67),z=v*33
     const off=8*Math.pow(v,6)+(v<0?3:0)*Math.pow(v,6)
     const p=b.p.length/3
     for(const [x,h,col] of [[0,-5,0x243e57],[6,-2,0x603430],[7.9,0,gold],[8.1,.4,0x573b2f],[8.4,2.1,0x593226],[8.5,2.7,gold],[0,2.7,0xa66945]]){
       b.vertex(s*w*x,h+off,z,col)
     }
     if(j){
       for(let k=1;k<7;k++)b.quad(prev+k-1,prev+k,p+k,p+k-1)
       b.rod(V(s*w*8.5,off+2.7,z),V(s*w*8.5,off+4,z),.12,gold)
       if(j%5===2){
         const x=s*w*8.4
         b.post(x,off-3,z,.062,6,gilt)
         b.oval(x,off-3,z,.63,1,.63,0xffad42)
         b.post(x,off-5.1,z,.058,1.46,0xcc5742)
       }
     }
     prev=p
   }
   b.curve([V(0,9,-31),V(s*4,11,-36),V(s*7,16,-39)],.94,gilt,.08)
   b.curve([V(0,11,-32),V(s*7,8,-19),V(s*13,5,-8),V(s*14,1,15)],.36,0x58d4df,.1)
 }
 palace(b,0,2.7,9,16,2,true,true)
 for(const [z,h] of [[-10,35],[20,23]]){
    b.post(0,2,z,.42,h,0x673c30,.22)
    b.rod(V(0,h,z-4),V(0,h,z+9),.23,gold)
    b.face(V(0,h,z+2),V(0,h-3,z+3),V(-2,h-5,z+21),V(-2,h-2,z+22),0xb02b2e)
    for(let i=0;i<8;i++){
      const sail=(n:number,s:number,t:number)=>{
        const u=(n+t)/8
        return V(s*h*(.275-u*.17),6+u*(h-8),z-4*sin(u*2.9)+s*3-.43*sin(t*3.14))
      }
      for(let k=0;k<8;k++){
        const u=k*.25-1,v=u+.25
        for(const t of [0,.5])b.face(sail(i,u,t),sail(i,v,t),sail(i,v,t+.5),sail(i,u,t+.5),k===7||k===0?0x157780:ivory)
      }
      b.rod(sail(i,-1,0),sail(i,1,0),.12,gold)
    }
 }
 const ship=b.mesh(scene)
 return (t:number)=>{
   const a=t*.046
   ship.position.set(-273+139*cos(a),195+19*sin(a*.65)+1.86*cos(t*.7),493+74*sin(a))
   ship.rotation.set(.04*sin(t*.46),Math.atan2(139*sin(a),-74*cos(a)),.055*sin(t*.33),'YXZ')
 }
}
