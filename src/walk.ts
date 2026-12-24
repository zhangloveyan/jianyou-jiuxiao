import {Bone, Euler, Quaternion, Vector3} from 'three'
import data from '../tools/walk-d/step.json'

// Plan heel strikes in the landing site's frame. A stamp is a point on the ground,
// independent of the rotating hips, camera, animation clock and render rate.
type Stamp={x:number,z:number,a:number}
type Boot=Stamp & {y:number,pitch:number,roll:number}
type Arc=Stamp & {vx:number,vz:number}
export type Intent={angle:number,brisk:boolean}|null
const {sin,cos,atan2,abs,min,max,hypot}=Math
const clip=(x:number,l=0,h=1)=>max(l,min(h,x))
const lerp=(x:number,y:number,u:number)=>x+(y-x)*u
const ease=(l:number,h:number,t:number)=>{const u=clip((t-l)/(h-l));return u*u*(3-2*u)}
const wrap=(x:number)=>atan2(sin(x),cos(x))
const smoothMin=(a:number,b:number)=>min(a,b)-Math.pow(max(0,.009-abs(a-b)),2)/.036
const width=.060
const boot=():Boot=>({x:0,y:0,z:0,a:0,pitch:0,roll:0})
const arc=():Arc=>({x:0,z:0,a:0,vx:0,vz:0})
const curves=data.curves
function sample(row:number[],u:number){
  const t=clip(u)*60,k=min(59,Math.floor(t))
  return lerp(row[k],row[k+1],t-k)
}
function move(a:number,b:number,da:number,db:number,u:number){
  const t=1-u
  return lerp(a,b,u*u*(3-2*u))+u*t*(da*t-db*u)
}
export interface WalkSurface {
  inside(x:number,z:number):boolean
  height?:(x:number,z:number)=>number
}
const down=.14341
// C boots have an outward bind offset. The actual heel and metatarsal
// positions differ between meshes. Rotate the rigid shoe about the contact,
// never its suspended ankle. Preserve shoe length throughout the step.
function rollFoot(out:Boot,x:number,z:number,a:number,side:number,pitch:number,gap:number,surface?:WalkSurface,level=0){
  const pivot=pitch<0?(side>0?-.161:-.167):(side>0?.049:.045)
  let roll=0
  if(surface?.height){
    // Match the bridge at the heel and forefoot. Keep the original D roll
    // around whichever end is currently bearing weight.
    const heel=side>0?.049:.045,toe=side>0?-.161:-.167
    const sx=sin(a),cz=cos(a)
    const back=surface.height(x-heel*sx,z+heel*cz)
    const front=surface.height(x-toe*sx,z+toe*cz)
    // Also bank across the sole when crossing the bridge sideways.
    const right=surface.height(x+.07*cz,z+.07*sx)
    const left=surface.height(x-.07*cz,z-.07*sx)
    roll=Math.atan2(right-left,.14)
    pitch+=Math.atan2((front-back)*cos(roll),heel-toe)
    gap+=(pivot>0?back:front)-level
  }
  const toward=-(pivot*(1-cos(pitch))+down*sin(pitch))
  const high=down*cos(pitch)+pivot*sin(pitch),lateral=-high*sin(roll)
  out.x=x+toward*sin(a)+lateral*cos(a)
  out.z=z-toward*cos(a)+lateral*sin(a)
  out.y=high*cos(roll)+.0015+gap
  out.a=a;out.pitch=pitch;out.roll=roll
}
export class Walk {
  readonly feet=[boot(),boot()]
  readonly root=arc()
  private from=arc()
  private to=arc()
  private marks=[boot(),boot()]
  private target=boot()
  private standing=true
  private first=false
  private closing=false
  private length=0
  private prior=0
  private arcTime=0
  private duration=.55
  private heading=0
  private lastYaw=0
  private onWall=false
  side=1
  phase=0
  effort=0
  flow=0
  turn=0
  look=0
  steps=0
  get idle(){return this.standing}
  get slope(){
    const h=this.surface?.height,{x,z}=this.root
    return h?(h(x+.28,z)-h(x-.28,z))/.56:0
  }
  private wallAngle=0
  private atEdge=false
  level=0
  constructor(private surface?:WalkSurface){this.reset()}
  get blocked(){return this.standing&&this.onWall}
  reset(x=0,z=0,a=0,surface=this.surface){
    this.surface=surface
    this.level=surface?.height?.(x,z)??0
    this.standing=true
    this.side=1;this.heading=this.lastYaw=a
    this.turn=this.look=this.steps=this.phase=this.arcTime=this.length=this.prior=this.effort=this.flow=0
    this.atEdge=this.onWall=this.first=this.closing=false
    Object.assign(this.root,{x,z,a,vx:0,vz:0})
    for(const [i,s] of [-1,1].entries()){
      const p=this.marks[i]
      p.x=x+s*width*cos(a);p.z=z+s*width*sin(a);p.a=a
      rollFoot(this.feet[i],p.x,p.z,a,s,0,0,this.surface,this.level)
    }
  }
  private begin(intent:Intent){
    this.first=this.standing
    if(this.first){
      if(!intent)return
      this.side=wrap(intent.angle-this.heading)>0?-1:1
    }
    this.standing=false
    this.arcTime=0
    this.phase=0
    this.prior=this.length
    Object.assign(this.from,this.root)
    const support=this.marks[this.side>0?1:0], swing=-this.side
    this.closing=!intent
    const delta=intent?wrap(intent.angle-this.heading):0
    const open=delta*swing>0
    const sharp=abs(delta)>1.08
    const brisk=intent?.brisk
    // Turn by opening the outside step and collecting the trailing foot.
    // If that foot cannot open yet, make room with a short gathering step.
    // Do not point the inside boot through the one that is still loaded.
    const maxYaw=open?1.0:(sharp?.088:.158)
    const angle=clip(delta,-maxYaw,maxYaw)
    const dir=this.heading+angle
    let distance=(!intent?0:(brisk?.564:.519)*(this.first?.83:1))
    // Keep the turn centred at a boundary. Arcing into a corner can
    // otherwise leave no room to retrace the exact approach.
    if(this.atEdge&&abs(delta-angle)>.001)distance=0
    else if(sharp)distance*=open?.32:.07
    else distance*=1-.47*ease(.18,1.08,abs(delta))
    const cx=support.x-this.side*width*cos(support.a)
    const cz=support.z-this.side*width*sin(support.a)
    let x=cx+distance*sin(dir), z=cz-distance*cos(dir)
    // Test a stride before committing its footfall. Never slide a planted
    // foot or correct the root after IK. The map includes body clearance.
    if(this.surface&&distance>0){
      this.atEdge=false
      const dx=x-cx,dz=z-cz,n=Math.ceil(distance/.05)
      for(let j=1;j<=n;j++){
        if(this.surface.inside(cx+dx*j/n,cz+dz*j/n))continue
        let lo=(j-1)/n,hi=j/n
        for(let k=0;k<6;k++){
          const mid=(lo+hi)*.5
          if(this.surface.inside(cx+dx*mid,cz+dz*mid))lo=mid
          else hi=mid
        }
        this.atEdge=true
        x=cx+dx*lo;z=cz+dz*lo
        break
      }
    }
    // Allow a pivot away from an edge. Latch the actual input heading,
    // including diagonals, so holding the same key cannot shuffle in place.
    const blocked=!!intent&&distance>0&&abs(delta-angle)<.001&&hypot(x-cx,z-cz)<.045
    if(blocked)this.wallAngle=intent!.angle
    if(blocked){this.closing=true;x=cx;z=cz}
    this.onWall=blocked
    if(blocked&&this.first){
      this.standing=true
      return
    }
    const dest=this.target
    dest.a=this.closing?support.a:dir
    dest.x=x+swing*width*cos(dest.a);dest.z=z+swing*width*sin(dest.a)
    this.length=hypot(x-cx,z-cz)
    const d=this.to
    d.x=.5*(support.x+dest.x);d.z=.5*(support.z+dest.z)
    d.a=this.closing?support.a:dir
    const velocity=this.closing?0:this.length/(brisk?.456:.54)
    d.vx=sin(dir)*velocity;d.vz=-cos(dir)*velocity
    this.duration=this.closing?.436:sharp?.338:(brisk?.456:.54)
    if(this.first&&!sharp)this.duration=.50
    this.heading=d.a
  }
  private pose(){
    const u=this.phase, s=this.side,a=this.from,b=this.to,d=this.duration
    const speed=lerp(clip(this.prior/.519,0,1.1),clip(this.length/.519,0,1.1),ease(0,1,u))
    this.effort=speed
    const adv=sample(curves.advance,u)*.31*speed
    const root=this.root
    root.a=lerp(a.a,b.a,ease(.03,.96,u))
    root.x=move(a.x,b.x,a.vx*d,b.vx*d,u)+adv*sin(root.a)
    root.z=move(a.z,b.z,a.vz*d,b.vz*d,u)-adv*cos(root.a)
    if(this.surface?.height)this.level=this.surface.height(root.x,root.z)
    const i=s>0?1:0
    const base=this.marks[i],p=this.marks[1-i],q=this.target
    const downstep=clip(this.prior/.519,0,1.1),next=clip(this.length/.519,0,1.1)
    const toeOff=-.17*next
    const initial=.06*downstep
    const landing=.06*next
    const tilt=initial*(1-ease(0,.20,u))+toeOff*ease(.69,1.07,u)/ease(.69,1.07,1)
    rollFoot(this.feet[i],base.x,base.z,base.a,s,tilt,0,this.surface,this.level)
    const lead=.115
    const start=sample(curves.progress,lead)
    let t=clip((sample(curves.progress,u)-start)/(curves.progress[60]-start))
    t*=ease(lead,lead+.10,u)
    t=lerp(t,1,ease(.895,1,u))
    const motion=clip(hypot(q.x-p.x,q.z-p.z)/1.06)
    const flight=ease(lead,.32,u)*(1-ease(.81,1,u))
    const kick=sample(curves.swingPitch,u)
    const low=-.17*downstep
    const pitch=lerp(lerp(low,kick*(kick<0?.27:.16)*(.38+.62*motion),ease(.025,.255,u)),landing,ease(.69,.993,u))
    const lift=sample(curves.lift,u)
    const clearance=flight*(.014+max(0,lift)*.175+max(0,sample(curves.toeClear,u))*.12)*(.69+.31*motion)
    const yaw=lerp(p.a,q.a,ease(lead,.9,u))
    // Slight lateral clearance at crossover. Each foot stays on its own track.
    const out=-s*(.008+.024*min(1,abs(q.a-p.a)))*flight
    rollFoot(this.feet[1-i],lerp(p.x,q.x,t)+out*cos(root.a),lerp(p.z,q.z,t)+out*sin(root.a),yaw,-s,pitch,clearance,this.surface,this.level)
  }
  advance(dt:number,intent:Intent){
    if(this.standing&&this.flow<.0001&&abs(this.turn)+abs(this.look)<.0001){
      if(!intent){this.onWall=false;return}
      if(this.onWall&&abs(wrap(intent.angle-this.wallAngle))<.0001)return
    }
    if(this.standing&&intent){
      if(!this.onWall || abs(wrap(intent.angle-this.wallAngle))>.025)this.begin(intent)
    }
    if(!intent)this.onWall=false
    let remain=dt
    while(!this.standing&&remain>1e-7){
      const h=min(remain,this.duration-this.arcTime)
      this.arcTime+=h;remain-=h
      this.phase=clip(this.arcTime/this.duration)
      this.pose()
      if(this.phase<1-1e-7)break
      Object.assign(this.marks[this.side>0?0:1],this.target)
      this.side*=-1;this.steps++
      this.root.vx=this.to.vx;this.root.vz=this.to.vz
      if(this.closing){
        this.standing=true;this.phase=0;this.effort=0
        this.length=this.prior=0
      }else this.begin(intent)
    }
    const turn=dt>0?(this.root.a-this.lastYaw)/dt:0
    this.lastYaw=this.root.a
    this.turn+= (clip(turn/3,-1,1)-this.turn)*(1-Math.exp(-10*dt))
    this.look+= ((intent?clip(wrap(intent.angle-this.root.a),-.65,.65):0)-this.look)*(1-Math.exp(-9*dt))
    this.flow+= (this.effort-this.flow)*(1-Math.exp(-9*dt))
  }
}

const up=new Vector3(0,1,0), across=new Vector3(1,0,0),alongSole=new Vector3(0,0,1)
function leg(rig:Map<string,Bone>,side:number){
  const id=side<0?'L1':'1'
  const thigh=rig.get('Thigh'+id)!,shin=rig.get('Knee'+id)!,shoe=rig.get('Ankle'+id)!
  const a=shin.position.length(),b=shoe.position.length()
  const upper=shin.position.clone().normalize(),lower=shoe.position.clone().normalize()
  const socket=new Vector3(),axis=new Vector3(),pole=new Vector3(),bend=new Vector3()
  const q=new Quaternion(),pitch=new Quaternion(),upperQ=new Quaternion(),lowerQ=new Quaternion()
  const bindOffset=new Quaternion().setFromAxisAngle(up,side<0?-.319:.307)
  let footYaw=0
  function reach(hips:Bone,base:Stamp,foot:Boot){
    const x=foot.x-base.x,z=foot.z-base.z
    socket.copy(thigh.position).applyQuaternion(hips.quaternion)
    axis.set(x*cos(base.a)+z*sin(base.a),foot.y,z*cos(base.a)-x*sin(base.a))
    axis.sub(socket)
    axis.x-=hips.position.x;axis.z-=hips.position.z
    footYaw=base.a-foot.a
    const margin=a+b-.0026
    return axis.y+Math.sqrt(max(0,margin*margin-axis.x*axis.x-axis.z*axis.z))
  }
  function plant(hips:Bone,foot:Boot,forward:number){
    axis.y-=hips.position.y
    const length=axis.length()
    axis.divideScalar(length)
    // Analytical two-link IK. Project the knee hint into the plane
    // normal to the leg, keeping the knee over its own foot.
    const yaw=.54*footYaw-side*(.036+.018*forward)
    pole.set(-sin(yaw),0,-cos(yaw))
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const along=(a*a+length*length-b*b)/(2*length)
    bend.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,a*a-along*along)))
    axis.multiplyScalar(length).sub(bend).normalize()
    q.setFromAxisAngle(up,yaw)
    upperQ.setFromUnitVectors(socket.copy(upper).applyQuaternion(q),bend.normalize()).multiply(q)
    lowerQ.setFromUnitVectors(socket.copy(lower).applyQuaternion(q),axis).multiply(q)
    thigh.quaternion.copy(hips.quaternion).invert().multiply(upperQ)
    shin.quaternion.copy(upperQ).invert().multiply(lowerQ)
    q.setFromAxisAngle(up,footYaw)
    if(foot.roll)q.multiply(pitch.setFromAxisAngle(alongSole,foot.roll))
    q.multiply(pitch.setFromAxisAngle(across,foot.pitch)).multiply(bindOffset)
    shoe.quaternion.copy(lowerQ).invert().multiply(q)
  }
  return {reach,plant}
}

// The game and the standalone preview use the same stance and arm curves.
export function bindWalk(rig:Map<string,Bone>){
  const hips=rig.get('Balance')!,spine=rig.get('Spine')!,neck=rig.get('Neck')!
  const legs=[leg(rig,-1),leg(rig,1)]
  const arms=[-1,1].map(s=>{
     const id=s<0?'L1':'1'
     return [rig.get('Arm'+id)!,rig.get('Elbow'+id)!,rig.get('Wrist'+id)!,rig.get('Fingers'+id)!]
  })
  const hems=['HemL','HemR','HemC','Over','Ribbon'].map(n=>rig.get(n+'0')!)
  const apron=Array.from({length:6},(_,i)=>rig.get('Apron'+i)!)
  const align=new Quaternion().setFromAxisAngle(up,.245)
  const chest=new Quaternion(),head=new Quaternion(),e=new Euler(0,0,0,'YXZ')
  return (t:number,state:Walk)=>{
    const u=state.phase,s=state.side,weight=state.effort
    const breath=sin(t*1.85)
    const push=state.idle?0:.48+.52*weight
    // The original panel roots compensate for the sideways sword stance.
    // Re-centre them in pelvis space without replacing the fabric simulation.
    for(let j=0;j<hems.length;j++){
      const bone=hems[j]
      bone.quaternion.premultiply(align)
      bone.rotation.x+=.072+(j<2?.031:0)*state.flow
    }
    // Follow the leading thigh, let the lower half fall under gravity.
    const swingLag=.5+.5*cos((u-.075)*Math.PI*2)
    const apronLift=.29*state.flow+.074*swingLag*weight
    const yawBias=.025*s*weight*cos(u*Math.PI)
    let prevPitch=0
    for(let j=0;j<6;j++){
      const r=j*.2
      const pitch=.46*max(0,1-1.5*r)-.118*r+apronLift*(.64-r)
                  +r*.037*sin(t*3.55-3*r)
      apron[j].rotation.set(pitch-prevPitch,j?0:-.022-yawBias,j?0:.008+yawBias,'YXZ')
      prevPitch=pitch
    }
    const yaw=sample(curves.hips,u)*s*weight*.44
    const rock=sample(curves.roll,u)*s*weight*.58
    const shift=sample(curves.sway,u)*s*.76*push
    hips.position.set(shift,0,-.006*weight)
    hips.rotation.set(-.018,yaw,rock,'YXZ')
    // During weight transfer lower the pelvis only far enough for both
    // rigid boots to reach their marks. Never stretch a thigh or shin.
    const y=1.048-.029*weight+.001*breath+.552*sample(curves.height,u)*weight
    const l=legs[0].reach(hips,state.root,state.feet[0]),r=legs[1].reach(hips,state.root,state.feet[1])
    hips.position.y=smoothMin(y,smoothMin(l,r))
    for(let j=0;j<2;j++){
      legs[j].plant(hips,state.feet[j],(j===0?s: -s)>0?clip(sample(curves.kneeLead,u)*2.7):0)
    }
    // Captured shoulder angles are ABSOLUTE. Remove the pelvic transform
    // once, rather than unknowingly adding its roll to the upper body.
    const chestYaw=sample(curves.chest,u)*s*weight*.54-state.look*.16
    const lean=(sample(curves.shoulders,u)*.47-sample(curves.trunk,u)*.74)*s*weight-.007*state.turn
    chest.setFromEuler(e.set(-.025-.033*weight+.005*breath,chestYaw,lean))
    spine.quaternion.copy(hips.quaternion).invert().multiply(chest)
    e.set(.022+.009*weight+.008*sin(t*1.39)+sample(curves.nod,u)*weight*3,
       chestYaw*.19-.35*state.look-.048*state.turn,lean*.23)
    neck.quaternion.copy(chest).invert().multiply(head.setFromEuler(e))
    for(let i=0;i<2;i++){
      const side=i?1:-1,ipsi=side===s
      const [arm,elbow,hand,fingers]=arms[i]
      const raise=sample(ipsi?curves.backArm:curves.frontArm,u)*weight
      const flex=sample(ipsi?curves.backBend:curves.frontBend,u)*weight
      arm.rotation.set(-.047+.84*raise,-side*.072,-side*(.087-.011*weight-.005*breath),'YXZ')
      elbow.rotation.set(.066+.028*weight+.29*flex,-side*.065,-side*.012,'YXZ')
      hand.rotation.set(-.044-.108*flex+.01*breath,side*.129,-side*.039)
      fingers.rotation.set(.105,0,-side*.06)
    }
  }
}
