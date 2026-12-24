import {Bone, Euler, Quaternion, Vector3} from 'three'
import {bindWalk,type Walk} from './walk'
import {clamp, damp, sin, smooth} from './forms'
import {makeMotion} from './drape'
import type {Pose} from './hero'

// The existing Qinglan rig is Y up and faces -Z. Its limbs have identity
// bind rotations. Targets are in sword space, independent of world/camera roll.
export type Footing={ground:number,motor?:Walk}
function plant(get:(n:string)=>Bone, id:string, side:number){
 const hip=get('Thigh'+id),knee=get('Knee'+id),heel=get('Ankle'+id)
 const a=knee.position,b=heel.position,leg2=a.lengthSq()+b.lengthSq()
 const span=2*Math.hypot(a.y,a.z)*Math.hypot(b.y,b.z)
 const rest=Math.atan2(a.z,a.y)-Math.atan2(b.z,b.y)
 // The B4 boot is modelled in heels. Its contact patch is 108 design
 // units below the ankle. Both toe and heel turn onto the blade centreline.
 const foot=new Vector3(side*.034,.014+107.99/753,-side*.226)
 const target=new Vector3(),shoe=new Quaternion(),vertical=new Vector3(0,1,0)
 const sole=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),side<0?-.31:.305)
 const delta=new Vector3(),aim=new Vector3()
 return (pelvis:Bone,turn:number,stand:boolean)=>{
   // Preserve the original still pose in the wardrobe.
   if(stand){
     target.set(side*.104,107.99/753+.004,side*.065)
     shoe.setFromAxisAngle(vertical,-side*.13)
   }else{target.copy(foot);shoe.copy(sole)}
   delta.copy(hip.position).applyQuaternion(pelvis.quaternion).add(pelvis.position).negate().add(target)
   // Bend the knee about its hinge first, then aim the whole bent leg.
   const bend=Math.acos(clamp((delta.lengthSq()-leg2-2*a.x*b.x)/span,-1,1))
   knee.rotation.set(rest-bend,0,0)
   hip.rotation.set(0,side<0?.46-.28*turn:-.19-.31*turn,0)
   aim.copy(b).applyQuaternion(knee.quaternion).add(a).applyQuaternion(hip.quaternion)
   heel.quaternion.setFromUnitVectors(aim.normalize(),delta.normalize()).multiply(hip.quaternion)
   hip.quaternion.copy(pelvis.quaternion).invert().multiply(heel.quaternion)
   heel.quaternion.multiply(knee.quaternion).invert().multiply(shoe)
 }
}

export function bindFlight(joints:Map<string,Bone>){
 const get=(n:string)=>joints.get(n)!
 const hips=get('Balance'),legs=[plant(get,'L1',-1),plant(get,'1',1)]
 const angles=new Euler()
 function pose(id:string,x:number,y:number,z:number){
   get(id).quaternion.setFromEuler(angles.set(x,y,z,'YXZ'))
 }
 const motion=makeMotion(joints),onFoot=bindWalk(joints)
 // D and sword flight share a single cloth and wind simulation. Only the
 // short mount / dismount transition needs both sets of joint rotations.
 const blendBones=Array.from(joints.values()).filter(b=>
   /^(Balance|Spine|Neck|(?:Thigh|Knee|Ankle|Arm|Elbow|Wrist|Fingers)L?1|(?:Hem[CLR]|Over|Ribbon)0|Apron[0-5])$/.test(b.name))
 const saved=blendBones.map(()=>new Quaternion()),flightHip=new Vector3()
 const relaxed=Array.from({length:4},()=>new Quaternion())
 let last=0,look=0,twist=0,shift=0,wind=0,stop=0
 return (t:number,v:number,bank:number,spell?:Pose,brake=0,pitch=0,feet?:Footing)=>{
   const dt=clamp(t-last,0,.1);last=t
   const motor=feet?.motor,g=smooth(0,1,feet?.ground??0)
   const stand=!motor&&g===1
   if(motor&&g===1){
     look=twist=shift=wind=stop=0
     const air=motion.balance(t,dt,v,bank,brake)
     motion.drape(t,dt)
     onFoot(t,motor)
     return {air,dt}
   }
   const reach=spell?.reach??0,up=spell?.raise??0,glance=spell?.glance??0
   // Eyes lead. The shoulders follow before weight transfers onto the inside leg.
   look=damp(look,clamp(bank/.61,-1,1),19,dt)
   wind=damp(wind,Math.sqrt(v),6,dt)
   stop=damp(stop,brake,11,dt)
   twist=damp(twist,look*(.28+.72*smooth(.02,.31,v)),11,dt)
   shift=damp(shift,twist,8,dt)
   const press=shift*shift,breath=sin(t*1.81),tilt=wind*clamp(pitch,-.65,.65)
   hips.position.set(.058*shift-.009,(790.71/753+.014)-(.042+.056*wind+.071*press+.081*stop)+.004*breath,.008+.045*stop-.016*wind)
   pose('Balance',-.038-.057*wind+.087*stop,.34-.19*shift,-.053*shift)
   if(stand){
     hips.position.set(0,1.049+.002*breath,0)
     hips.rotation.set(-.035,0,0)
   }
   legs[0](hips,shift,stand);legs[1](hips,shift,stand)
   pose('Spine',-.07-.32*wind-.135*press+.23*stop-.11*tilt+.012*breath,
     -.46-.29*twist+.145*shift+.42*reach+.26*glance+.13*up,-.279*twist+.012*sin(t*1.37))
   pose('Neck',.088+.261*wind+.095*press-.19*stop-.19*(spell?.nod??0)+.026*sin(t*1.04),
      .125-.52*look+.26*twist+.92*glance+.22*up-.37*reach+.054*sin(t*.67),.253*twist+.059*glance)
   if(stand){
     get('Spine').rotation.set(-.02+.009*breath,0,0)
     get('Neck').rotation.y=0
     get('Neck').rotation.x=.018
   }
   const air=motion.balance(t,dt,v,bank,brake)
   motion.drape(t,dt)
   if(stand)for(const s of [-1,1]){
     const id=s<0?'L1':'1',arm=get('Arm'+id)
     arm.rotation.x=-.096
     arm.rotation.z=s*(.054+.008*breath)
     get('Elbow'+id).rotation.x=.19
   }
   // Free flight uses C's wrist solver. Blend only the gesturing arm into
   // the original animation, preserving the fingertip anchor for the spell.
   for(let s=-1;s<=1;s+=2){
     const id=s<0?'L1':'1',raise=s<0?up:up*.19,give=s<0?reach:0
     const weight=smooth(0,.55,Math.max(up,give))
     if(!weight)continue
     const limb=['Arm','Elbow','Wrist','Fingers'].map(n=>get(n+id))
     limb.forEach((b,i)=>relaxed[i].copy(b.quaternion))
     const inside=Math.max(0,s*twist),outside=Math.max(0,-s*twist)
     const free=1-Math.max(raise,give)
     pose('Arm'+id,(-.205-.44*wind-.113*s+.035*sin(t*1.73+s)+1.09*inside-.22*outside+.39*stop)*free+1.47*raise+1.41*give,
       -s*(.18+.38*inside),s*((.053+.179*wind+.033*s+(.55+.145*s)*outside+.26*inside+.18*stop)*free+.31*raise+.18*give))
     pose('Elbow'+id,.24-.14*wind-.096*s+.51*inside+.14*stop+.19*raise+.13*give,-s*.19,-.091*s)
     pose('Wrist'+id,-.115+.34*raise+.28*give+.043*sin(t*1.49+s),s*.21,-s*(.073+.18*outside))
     pose('Fingers'+id,.12+.21*raise,0,-s*(.11+.13*raise-.095*give))
     limb.forEach((b,i)=>b.quaternion.slerp(relaxed[i],1-weight))
   }
   if(motor&&g>0){
     flightHip.copy(hips.position)
     for(let i=0;i<blendBones.length;i++)saved[i].copy(blendBones[i].quaternion)
     onFoot(t,motor)
     hips.position.lerp(flightHip,1-g)
     for(let i=0;i<blendBones.length;i++)blendBones[i].quaternion.slerp(saved[i],1-g)
   }
   return {air,dt}
 }
}
