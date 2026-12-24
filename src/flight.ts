import {Walk} from './walk'
import {walkSurfaces} from './walkSurfaces'
import {gateAt,gateView,arrayView,sanctuaries,arrayStop,gateside} from './realms/layout'
import * as T from 'three'
import {V,Vec,TAU,mix,damp,clamp,sin,cos,abs,max,min,smooth} from './forms'
import {start,resolve,rests,labels,berth,restNames,restYaw} from './land'
import {steerClear} from './leviathan'
import {whalePoint} from './skyfolk'
import type { Ritual } from './ritual'
export const flightPath=new T.CatmullRomCurve3([
 start,V(0,97,604),V(6,60,524),V(1,17,418),V(0,11,361),V(-13,32,320),V(-61,135,309),V(-81,247,307),V(-70,310,286),V(-49,359,242),V(-25,344,177),V(-7,319,94),V(-2,307,34),V(-2,306,-5),V(3,310,-34),V(30,325,-73),V(68,341,-116),V(124,357,-136),V(185,372,-117),V(234,389,-122),V(301,410,-205),V(414,448,-325),V(681,547,-327),V(943,707,-317),V(1142,701,-396),V(1282,654,-544),V(1324,703,-737),gateAt,V(1329,819,-991),V(1217,769,-1170),V(1013,684,-1231),V(856,617,-1138),V(833,480,-735),V(818,351,-337),V(802,260,-220),V(811,178,42),V(787,137,277),V(814,144,543),V(712,154,675),V(501,156,694),V(342,155,662),V(162,141,665),V(79,127,719),V(0,156,744),V(0,150,695),V(0,111,663)
],true,'catmullrom',.48)
flightPath.arcLengthDivisions=1500
const length=flightPath.getLength()
export const compass=(a:number)=>(a*180/Math.PI%360+360)%360
export const delta=(a:number,b:number)=>atan(sin(b-a),cos(b-a))
const atan=Math.atan2
export const look=(p:Vec)=>V(sin(p.x)*cos(p.y),sin(p.y),-cos(p.x)*cos(p.y))
const scenic:[Vec,Vec][]=[
 [start,V(50,207,-145)],[V(2,10,451),V(0,13,307)],[V(-374,197,432),V(-422,217,41)],
 [V(43,213,287),V(126,142,-35)],[V(9,371,-94),V(40,360,-269)],[V(195,363,-117),V(226,356,-185)],
 gateView,[V(827,526,-1262),gateAt],
 [V(799,156,-37),V(820,132,351)],[V(-78,94,31),V(-119,93,-17)],[V(561,665,-1288),V(694,647,-1615)],[V(-345,589,-178),V(-293,584,-505)],[V(-104,606,-343),V(-80,582,-526)],[V(-8,302,77),V(1,309,-20)],[V(-199,378,76),V(-310,409,-185)],
 arrayView,...sanctuaries.map(({at,eye,aim}):[Vec,Vec]=>[eye.clone().add(at),aim.clone().add(at)])
]

// Fade the wider shot as the pilot leaves a vista. Turning, using the wheel
// for close-ups, and portrait or story shots always take precedence.
function vistaWeight(p:Vec,stop:number,inner:number,outer:number){
 return 1-smooth(inner*inner,outer*outer,p.distanceToSquared(scenic[stop][0]))
}
export function arrival(pos:Vec){
  const i=[3,4,5,6,11,12,13,14,arrayStop,16,17,18,19].find(i=>pos.distanceToSquared(scenic[i][0])<65*65)
  return i===undefined?undefined:labels[i][0]
}
export class Pilot{
 pos=start.clone()
 dir=V(0,.036,0)
 yaw=0;pitch=.036;speed=0;lift=0;bank=0;lean=0
 lookYaw=0;lookPitch=0;orbit=false
 // In-world inspection keeps sword heading independent from camera orbit.
 review=0;reviewScale=1
 inspect(mode:number,instant=false){
   this.review=mode;this.reviewScale=1
   if(!mode)return
   this.lookYaw=mode===1?2.51:Math.PI-.29
   this.lookPitch=(mode===1?-.061:-.036)-this.dir.y
   if(instant){
     this.camYaw=this.dir.x+this.lookYaw
     this.camPitch=this.dir.y+this.lookPitch
   }
 }
 camYaw=0;camPitch=.036
 shore=0;brake=0;cloud=0;meeting=0;reflection=0;airflow=0
 mode:'free'|'tour'|'landing'|'landed'='free'
 focus=0;path=0
 ground=0;backwards=0;braking=0
 readonly motor=new Walk()
 private readonly intent={angle:0,brisk:false}
 private readonly step=V()
 private readonly viewFrom=V()
 private readonly viewTo=V()
 private readonly viewProbe=V()
 private readonly viewHit=V()
 private approachTime=0
 // Ruins and bridge use deliberately raised flying hulls. Keep the padded
 // collision probe above those hulls and bring only the soles down to grade.
 get landingHeight(){return .85+(this.focus===6?.45:this.focus===10?.56:this.focus===8?.12:0)}
 approach(id:number){
    this.jump(0,0)
    this.focus=id;this.lean=0;this.approachTime=0;this.mode='landing'
    this.pos.copy(rests[id]);this.pos.y+=this.landingHeight+3.6
    this.pitch=this.dir.y=this.camPitch=-.08
    this.camYaw=this.yaw=this.dir.x=restYaw[id]
 }
 level=false
 resetFeet(){
    this.ground=this.backwards=this.braking=0
    this.motor.reset(0,0,this.yaw,walkSurfaces[this.focus])
 }
 get walking(){return this.mode==='landed'}
 sprint=0;home=0;lastImpact=0;blocked=0;rerouting=false
 jump(index:number,t:number){
   this.resetFeet()
   let [p,target]=scenic[index]||scenic[0]
   if(index===-1){
     const q=whalePoint(t),tangent=whalePoint(t+.5).sub(q).normalize(),perp=tangent.clone().cross(V(0,1,0)).normalize()
     p=q.clone().addScaledVector(perp,208).addScaledVector(tangent,-8).add(V(0,-34,0))
     target=q.clone().add(V(0,-24,0))
   }
   this.pos.copy(p);resolve(this.pos)
   const axis=target.clone().sub(p).normalize()
   this.yaw=this.dir.x=this.camYaw=atan(axis.x,-axis.z);this.pitch=this.dir.y=this.camPitch=Math.asin(axis.y)
   if(index===0){this.yaw=this.dir.x=this.camYaw=0;this.pitch=this.dir.y=this.camPitch=.06}
   this.bank=this.lift=this.speed=this.lookPitch=this.lookYaw=this.sprint=this.home=this.lastImpact=0
   this.orbit=false;this.review=0;this.mode='free'
 }
 mountain(){
   this.pos.set(-70,173,309)
   this.dir.x=this.yaw=this.camYaw=.206
   this.dir.y=this.pitch=this.camPitch=.25
   this.tour()
 }
 tour(){
    if(this.mode==='tour'){this.mode='free';return}
    this.resetFeet();this.lift=0;this.sprint=0
    let r=Infinity
    for(let i=0;i<800;i++){
      const p=flightPath.getPointAt(i/800)
      const d=p.distanceTo(this.pos)
      if(d<r){this.path=i/800;r=d}
    }
    // The nearest point can be directly above the bridge. Check the approach
    // once when joining the tour, so pilots below it can climb out in front.
    if(r>13){
      const sample=V()
      const clear=(u:number)=>{
        const target=flightPath.getPointAt((u+10/length)%1)
        const n=Math.ceil(target.distanceTo(this.pos)/2)
        for(let i=1;i<=n;i++){
          if(resolve(sample.lerpVectors(this.pos,target,i/n),1.15))return false
        }
        return true
      }
      if(!clear(this.path)){
        for(let i=1;i<=12;i++){
          const offset=i*31/length
          const before=(this.path+1-offset)%1,after=(this.path+offset)%1
          if(clear(before)){this.path=before;break}
          if(clear(after)){this.path=after;break}
        }
      }
    }
    this.blocked=0;this.mode='tour'
 }
 land(){
   if(this.mode==='landed'){this.mode='free';this.lift=7;this.speed=0;this.pitch=0;return '起剑'}
   if(this.mode==='landing'){this.mode='free';return '停止降落'}
   const index=berth(this.pos)
   if(index<0)return '请飞近山河图中标有落脚点的地标'
   this.focus=index;this.approachTime=0;this.sprint=this.lift=this.backwards=0;this.mode='landing';return '正在停靠 · '+restNames[index]
 }
 turn(dx:number,dy:number){
   if(this.review||this.orbit||this.mode==='tour'){
     this.lookYaw+=dx;this.lookPitch=clamp(this.lookPitch-dy,-1.24,1.24)
   }else{this.yaw+=dx;this.pitch=clamp(this.pitch-dy,-1.25,1.31)}
 }
 move(dt:number,keys:Set<string>,whale:T.Group,holdStill=false){
   const k=(code:string)=>Number(keys.has(code))
   const left=k('KeyA')+k('ArrowLeft'),right=k('KeyD')+k('ArrowRight')
   const lift=k('KeyE')-k('KeyQ')
   const accel=k('KeyW')+k('ArrowUp'),brake=k('KeyS')+k('ArrowDown')
   const shift=k('ShiftLeft')+k('ShiftRight'),boosting=shift&&(accel||lift)
   this.home=keys.has('KeyR')?this.home+dt:0
   // Let WASD held during the last metres of descent become a first step.
   // F or vertical flight input still cancels a landing.
   if(this.mode==='tour'&&(accel||brake||lift||left||right)||this.mode==='landing'&&lift)this.mode='free'
   this.ground=clamp(this.ground+(this.mode==='landed'?dt:-dt)*2.75)
   this.lastImpact=max(0,this.lastImpact-dt)
   const prevSpeed=this.speed
   const step=this.step
   if(this.mode==='landed'){
     const f=clamp(accel-brake,-1,1),a=clamp(right-left,-1,1)
     const motor=this.motor,deck=rests[this.focus],p=motor.root
     const x=p.x,z=p.z
     if(this.ground===1){
       this.intent.angle=this.yaw+atan(a,f)
       this.intent.brisk=!!shift
       motor.advance(dt,f||a?this.intent:null)
     }
     this.pos.set(deck.x+p.x,deck.y+this.landingHeight+motor.level,deck.z+p.z)
     this.speed=Math.hypot(p.x-x,p.z-z)/Math.max(.00001,dt)
     this.lift=this.backwards=0
   }else if(this.mode==='tour'){
     this.speed=damp(this.speed,20,2.7,dt)
     const goal=flightPath.getPointAt((this.path+10/length)%1)
     if(this.pos.distanceTo(goal)<13){this.path=(this.path+this.speed*dt/length)%1;this.blocked=0}
     else if(this.lastImpact>0)this.blocked+=dt
     else this.blocked=max(0,this.blocked-dt*.6)
     if(this.blocked>1.5)goal.y=this.pos.y+Math.max(29,this.pos.distanceTo(goal))
     if(this.blocked>12){this.rerouting=true;this.blocked=0;this.mode='free'}
     step.copy(goal).sub(this.pos).normalize()
     const view=flightPath.getPointAt((this.path+41/length)%1).sub(this.pos).normalize()
     // Aim slightly ahead of each landmark while keeping the flight vector on the spline.
     const at=this.path*length
     const focus=(target:Vec,m:number)=>{
       if(m>0)view.lerp(target.clone().sub(this.pos).normalize(),m).normalize()
     }
     const inbound=smooth(315,462,at)*(1-smooth(730,848,at))
     const leave=smooth(35,-49,this.pos.z)
     focus(V(-3,303,-45),inbound*(1-smooth(500,622,at)))
     focus(V(-2,304+6*leave,-39),inbound*smooth(485,620,at)*(1-leave))
     focus(V(40,352,-258),smooth(32,-42,this.pos.z)*.83*(1-smooth(63,125,this.pos.x)))
     if(at>1160&&at<1824){
       // Keep the whale above the rider's right shoulder and release the look
       // target early enough that passing underneath doesn't whip the camera.
       const w=whale.position,d=w.distanceTo(this.pos)
       const offset=Math.min(d,530)
       const framed=V(w.x+view.z*offset*.205,w.y-offset*.137,w.z-view.x*offset*.205)
       focus(framed,.86*smooth(1160,1370,at)*(1-smooth(1550,1770,at))*smooth(69,184,d))
     }
     focus(gateAt,smooth(1700,2020,at)*(1-smooth(2660,2870,at)))
     focus(V(980,620,-1540),.6*smooth(3040,3180,at)*(1-smooth(3370,3510,at)))
     this.yaw+=delta(this.yaw,atan(view.x,-view.z));this.pitch=clamp(Math.asin(view.y),-.72,.58)
     step.multiplyScalar(this.speed*dt)
   }else if(this.mode==='landing'){
     const dest=rests[this.focus].clone().add(V(0,this.landingHeight,0)),to=V().subVectors(dest,this.pos)
     this.approachTime+=dt
     if(this.approachTime>11){this.mode='free';this.speed=0;this.rerouting=true;return}
     if(to.length()<.17){this.mode='landed';this.pos.copy(dest);this.speed=this.lift=0;this.pitch=0;this.yaw=restYaw[this.focus];this.resetFeet();return}
     else{
       this.speed=damp(this.speed,clamp(to.length()*1.14,.42,14),5,dt)
       step.copy(to).setLength(min(to.length(),this.speed*dt))
       this.pitch=damp(this.pitch,0,2,dt)
       this.yaw+=delta(this.yaw,restYaw[this.focus])*(1-Math.exp(-dt*2.6))
     }
   }else{
     this.yaw+=clamp(right-left,-1,1)*dt*(1.89-.922*clamp(this.speed/60))
     this.lift=damp(this.lift,clamp(lift,-1,1)*(boosting?37:15),4.9,dt)
     const goal=brake?0:accel?(boosting?60:20*(1-.19*sin(this.level?0:this.dir.y))):0
     this.speed=damp(this.speed,goal,brake?8.4:boosting&&accel?3.4:2.46,dt)
     if(this.speed<.028)this.speed=0
     this.braking=!holdStill&&brake&&this.speed<.34&&!accel?this.braking+dt:0
     this.backwards=damp(this.backwards,this.braking>.67?3.4:0,brake?6:12,dt)
     if(this.backwards<.01)this.backwards=0
     if(this.level)step.set(sin(this.dir.x),0,-cos(this.dir.x))
     else step.copy(look(this.dir))
     step.multiplyScalar((this.speed-this.backwards)*dt);step.y+=this.lift*dt
   }
   this.brake=damp(this.brake,brake?clamp(prevSpeed/17):0,brake&&prevSpeed>12?14:4,dt)
   const da=delta(this.dir.x,this.yaw)
   this.bank=damp(this.bank,clamp(da*2.33,-.76,.76),5.9,dt)
   this.dir.x+=da*(1-Math.exp(-dt*6.35));this.dir.y=damp(this.dir.y,this.pitch,6.25,dt)
   if(!this.review&&!this.orbit){this.lookYaw=damp(this.lookYaw,0,5,dt);this.lookPitch=damp(this.lookPitch,0,5,dt)}
   this.camYaw+=delta(this.camYaw,this.dir.x+this.lookYaw)*(1-Math.exp(-dt*7.9))
   this.camPitch=damp(this.camPitch,clamp(this.dir.y+this.lookPitch,-1.36,1.37),7.9,dt)
   if(this.mode==='landed')return
   const total=max(1,Math.ceil(step.length()/.61)),before=this.pos.clone()
   for(let j=0;j<total;j++){
     this.pos.addScaledVector(step,1/total)
     if(resolve(this.pos))this.lastImpact=.12
   }
   if(this.lastImpact&&this.mode==='free'&&this.pos.distanceTo(before)<step.length()*.62)this.speed*=.91
   steerClear(this.pos,whale)
   this.pos.x=clamp(this.pos.x,-1540,2160);this.pos.z=clamp(this.pos.z,-2050,1350)
 }
 camera(cam:T.PerspectiveCamera,root:T.Group,dt:number,t:number,title:boolean,zoom:number,spell?:Ritual,portrait?:()=>Vec){
   const dive=clamp(-this.dir.y)*smooth(8,32,this.speed)
   const air=smooth(.1,47,this.speed)
   this.airflow=damp(this.airflow,clamp(this.speed/60+.26*dive),5.6,dt)
   this.shore=damp(this.shore,(1-smooth(1.6,12,this.pos.y))*(this.mode==='landed'?0:1),3.6,dt)
   const water=Math.max(this.shore,this.reflection)*(1-(spell?.camera??0))*(1-this.meeting)
   const meet=this.meeting
   root.position.copy(this.pos)
   const planted=smooth(0,1,this.ground)
   root.position.y+=mix(.019*sin(1.96*t),-this.landingHeight,planted)
   root.rotation.set(this.dir.y*.57+.071*this.brake,-this.dir.x,-this.bank*(.046+.13*smooth(1,19,this.speed)),'YXZ')
   if(planted>0)root.rotation.set(root.rotation.x*(1-planted),-this.dir.x-delta(this.dir.x,this.motor.root.a)*planted,root.rotation.z*(1-planted),'YXZ')
   this.lean=damp(this.lean,title?1:0,2.1,dt)
   const h=this.lean, blend=spell?.camera??0, shot=blend?spell!.lens():null
   // A fully planted camera has no route, dive, spell or panorama offsets.
   // Only repeat the collision sweep when its segment has actually changed.
   if(planted===1&&!this.review&&!meet&&!shot&&!title){
     const a=this.camYaw,p=clamp(this.camPitch-.105,-1.04,.17)
     const d=clamp(zoom*.72,2.98,7),xz=d*cos(p)
     const x=root.position.x,y=root.position.y+1.02,z=root.position.z
     const from=this.viewFrom,to=this.viewTo,probe=this.viewProbe
     probe.set(x-xz*sin(a),y-d*sin(p),z+xz*cos(a))
     if(from.x!==x||from.y!==y||from.z!==z||to.distanceToSquared(probe)>1e-10){
       from.set(x,y,z);to.copy(probe)
       for(let j=1;j<=13;j++){
         probe.lerpVectors(from,to,j/13)
         if(resolve(probe,.23,true)&&j>2)break
         this.viewHit.copy(probe)
       }
     }
     cam.position.copy(this.viewHit)
     cam.rotation.set(p,-a,0,'YXZ')
     const lens=42+max(0,1.36-cam.aspect)*32
     if(abs(cam.fov-lens)>.05){cam.fov=lens;cam.updateProjectionMatrix()}
     return
   }
   if(this.review&&!meet&&!shot&&!title){
     const close=this.review===2
     const aim=close&&portrait?portrait().clone():root.position.clone().add(V(0,close?1.54:.86,0))
     const pitch=clamp(this.camPitch,-.91,.87),a=this.camYaw
     const ray=look(V(a,pitch,0))
     const d=(close?1.27:4.43)*this.reviewScale
     const up=V(0,1,0)
     // Clear the heel and the sword tip when the blade points nearly at the lens.
     if(!close){
       aim.addScaledVector(up,-.137*abs(cos(this.lookYaw)))
       aim.addScaledVector(V(cos(a),0,sin(a)),-.33*sin(this.lookYaw)*smooth(1.1,1.55,cam.aspect))
     }
     const check=V()
     let distance=d
     for(let i=1;i<=14;i++){
       check.copy(aim).addScaledVector(ray,-d*i/14)
       if(resolve(check,.18,true)){distance=Math.max(.62,d*(i-1)/14);break}
     }
     cam.position.copy(aim).addScaledVector(ray,-distance)
     cam.rotation.set(pitch,-a,0,'YXZ')
     const lens=(close?24.5:33)+max(0,1.17-cam.aspect)*32
     if(cam.fov!==lens){cam.fov=lens;cam.updateProjectionMatrix()}
     return
   }
   const a=this.camYaw+blend*(shot?.yaw??0)-2.92*meet
   const p=mix(mix(this.camPitch+.092*h,shot?.pitch??0,blend)-water*(.185+.145*this.reflection)*(1-smooth(.3,.9,abs(this.camPitch))),.072,meet)
   const right=V(cos(this.camYaw),0,sin(this.camYaw))
   const dir=look(V(a,p,0))
   const framing=(1-h)*(1-blend)*(1-water)*(1-meet)*(1-smooth(.38,.92,abs(p)))*smooth(105,235,this.pos.y)*max(1-smooth(300,650,Math.hypot(this.pos.x+30,this.pos.z-120)),1-smooth(140,460,Math.hypot(this.pos.x+279,this.pos.z+351)))
   const target=root.position.clone().add(V(0,1.04+mix(.42,.33,h),0)).addScaledVector(right,-h*1.12-(1-h)*.15*(1-air))
   const approach=(1-h)*(1-blend)*(1-meet)*smooth(355,675,this.pos.y)*(1-smooth(440,900,abs(this.pos.x-gateAt.x)))*(1-smooth(1030,1390,this.pos.distanceTo(gateAt)))
   const wide=(1-h)*(1-blend)*(1-meet)*(1-water)*smooth(3.4,5.55,zoom)*smooth(.69,1.65,cam.aspect)
   let island=0
   for(let i=arrayStop+1;i<scenic.length;i++)island=max(island,vistaWeight(this.pos,i,13,86))
   const array=vistaWeight(this.pos,arrayStop,65,370)
   const entry=vistaWeight(this.pos,gateside,85,495)
   const panorama=wide*max(island,array,entry)
   const offset=mix(1.19*framing+1.3*approach,mix(1.88,4.65,array),panorama)+2.27*wide*island
   target.addScaledVector(right,offset)
   target.y+=.274*framing+panorama*(.86+.53*array)
   const distance=mix(mix(mix(zoom-.24*framing+1.85*panorama,5.23,h),shot?.distance??zoom,blend)+water*1.52+this.airflow*.34+.4*this.cloud,3.47,meet)
   target.y-=water*(1.16+.99*this.reflection)
   if(!title&&!shot&&!meet)target.y-=smooth(5.3,3.3,zoom)*(.48+.24*framing)
   if(this.reflection>.05)target.addScaledVector(right,-.26*water)
   if(meet)target.lerp(root.position.clone().add(V(0,1.24,0)).addScaledVector(right,-.62),meet)
   if(shot)target.lerp(shot.point.applyQuaternion(root.quaternion).add(root.position),blend)
   const floorCam=shot||meet||title?0:planted
   const floorPitch=clamp(this.camPitch-.105,-1.04,.17)
   const rotation=mix(p+(.035*(1-h)+.019*h)*(1-blend),floorPitch,floorCam)
   if(floorCam>0){
      target.lerp(root.position.clone().add(V(0,1.02,0)),floorCam)
      dir.copy(look(V(a,mix(p,floorPitch,floorCam),0)))
   }
   const desired=target.clone().addScaledVector(dir,-mix(distance,clamp(zoom*.72,2.98,7),floorCam))
   desired.y+=(.055-.047*blend)*(1-floorCam)*sin(t*1.4)
   const anchor=V()
   for(let j=1;j<=13;j++){
     anchor.lerpVectors(target,desired,j/13)
     if(resolve(anchor,.23,true)&&j>2)break
     cam.position.copy(anchor)
   }
   cam.rotation.set(rotation,-a,-this.bank*.021*(1-floorCam),'YXZ')
   const fov=mix(mix(mix(57-1.9*framing-panorama*(island>0?5:2.3)+air*9+this.airflow*6+dive*3+this.cloud*5-this.brake*2,54,h),shot?.fov??54,blend),39,meet)+max(0,1.36-cam.aspect)*32
   const lens=mix(fov,42,floorCam)
   if(abs(cam.fov-lens)>.05){cam.fov=lens;cam.updateProjectionMatrix()}
 }
}
