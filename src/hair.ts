import {Bone, Group, MeshStandardMaterial, Quaternion, SkinnedMesh, Euler, MathUtils} from 'three'
import {clamp, smooth, sin, cos, env, damp} from './forms'
import {combed, makeSilk} from './hairMaterial'

export type Hairstyle='C2'|'C3'
type Chain={kind:'temple'|'tail'|'loose',band:number,start:number,length:number}
type Link={bone:Bone,angle:Float64Array,velocity:Float64Array}
const h=1/90

function rig(mesh:SkinnedMesh){
  const chains=mesh.userData.chains as Chain[]
  return chains.map(c=>({
    ...c,links:Array.from({length:c.length},(_,i):Link=>({
       bone:mesh.skeleton.bones[c.start+i],angle:new Float64Array(3),velocity:new Float64Array(3)
    }))
  }))
}

// Resolve slopes in upper-body coordinates. The neck still moves each hair
// root, but looking around must not carry the entire curtain through a shoulder.
export function bindHair(root:Group,joints:Map<string,Bone>,msaa:boolean){
  const mesh=(n:string)=>root.getObjectByName(n) as SkinnedMesh
  const cap=mesh('C_Hair'),c2=mesh('C2'),c3=mesh('C3')
  const silk=makeSilk((cap.material as MeshStandardMaterial).map!,msaa)
  cap.geometry=combed(cap.geometry)
  cap.material=silk
  const veil=mesh('C_Veil').material as MeshStandardMaterial
  veil.alphaTest=.43;veil.alphaToCoverage=msaa
  ;(mesh('C_Fly').material as MeshStandardMaterial).color.setRGB(.03,.027,.04)
  for(const m of [c2,c3]){
    m.material=silk
    for(const [key,source] of [['along','tangent'],['coord','uv1'],['layer','_layer']]){
      m.geometry.setAttribute(key,m.geometry.getAttribute(source))
      m.geometry.deleteAttribute(source)
    }
  }

  const sets={C2:rig(c2),C3:rig(c3)}
  const spine=joints.get('Spine')!,hips=joints.get('Balance')!,neck=joints.get('Neck')!
  const u=silk.uniforms
  const sleeves=['L1','1'].map((id,i)=>({
     arm:joints.get('Arm'+id)!,elbow:joints.get('Elbow'+id)!,wrist:joints.get('Wrist'+id)!,
     end:i?u.sleeveR.value:u.sleeveL.value,hand:i?u.wristR.value:u.wristL.value
  }))
  const q=new Quaternion(),prev=new Quaternion(),counter=new Quaternion(),e=new Euler()
  let style:Hairstyle='C3',snap=true,clock=-1,remainder=0
  let wind=0,turn=0,stop=0
  function select(next:Hairstyle){
    if(next!==style)snap=true
    style=next
    c2.visible=style==='C2';c3.visible=!c2.visible
  }
  select('C3')
  function update(time:number,air:number,bank:number,brake:number,pitch:number){
    // Integrate only the worn style. Switch directly into the current wind,
    // including when paused, after changing outfits, or after a long gap.
    if(clock<0||time-clock>.15||time<clock)snap=true
    const dt=snap?0:time-clock
    clock=time
    const speed=Math.sqrt(clamp(air))
    const steer=clamp(bank/.60,-1,1)*(.27+.73*smooth(.04,.48,speed))
    if(snap){wind=speed;turn=steer;stop=brake;remainder=0}
    remainder+=dt
    const n=snap?1:Math.floor(remainder/h+1e-7)
    if(!snap)remainder-=n*h

    // Fixed substeps with a damped spring at every joint. Downstream links
    // inherit part of the preceding angle; ends settle last after braking.
    for(let i=0;i<n;i++){
      const t=time-remainder-(n-1-i)*h
      wind=damp(wind,speed,11,h);turn=damp(turn,steer,9,h);stop=damp(stop,brake,13,h)
      for(const {links,kind,band} of sets[style]){
        const loose=kind==='loose',lock=kind==='temple',half=style==='C3'
        for(let j=0;j<links.length;j++){
          const {angle,velocity}=links[j],u=j/(links.length-1)
          const wave=t*(2.93+.19*band)-4.45*u+2.12*band+(loose?1.6:.24)
          const sway=(.019+.085*wind)*(.32+.88*u)
          const spread=smooth(.01,.5,u), variation=.35+.65*Math.abs(band)
          const lag=loose?.62:half?.49:.54
          let lift=(.042+wind*(.56+.36*u+.063*band)+.085*wind*pitch
              +sway*(.66*sin(3.21*t-4.86*u)+variation*sin(wave))-.22*stop)*(lag+(1.05-lag)*spread)
          let side=(turn*(.29+.088*u)+sway*(sin(2.48*t-3.7*u)+variation*cos(wave*.86))
              +.07*wind*band)*(.4+.68*spread)
          let twist=-.12*turn+.07*wind*sin(2.36*t-3.1*u)+.059*wind*band
          if(lock){
            lift=.115*wind+.044*(.15+wind)*sin(wave)-.055*stop
            side=.085*turn-band*wind*(.042+.042*cos(wave))+.012*sin(.66*wave)
            twist=0
          }
          const w=(lock?16:11.9+.92*band)*(1-.23*u)
          const drag=2*w*(lock?.80:.69+.06*band)
          for(let k=0;k<3;k++){
            let target=k===0?-lift:k===1?twist:side
            if(j)target=MathUtils.lerp(target,links[j-1].angle[k],.49)
            if(snap){angle[k]=target;velocity[k]=0;continue}
            velocity[k]+=((target-angle[k])*w*w-drag*velocity[k])*h
            angle[k]+=velocity[k]*h
          }
        }
      }
    }
    snap=false
    u.day.value=1-3.9*env.night.value-1.9*env.rain.value+.7*env.flash.value
    hips.updateMatrix();spine.updateMatrix()
    u.torso.value.multiplyMatrices(hips.matrix,spine.matrix)
    for(const {arm,elbow,wrist,end,hand} of sleeves){
      end.copy(elbow.position).applyQuaternion(arm.quaternion).add(arm.position)
      hand.copy(wrist.position).applyQuaternion(elbow.quaternion).applyQuaternion(arm.quaternion).add(end)
    }
    // A partial counter-rotation softens the transition just below the tie.
    counter.copy(neck.quaternion).invert()
    for(const {kind,links} of sets[style]){
       prev.identity()
       for(let j=0;j<links.length;j++){
          const {bone,angle}=links[j],lock=kind==='temple'
          const x=lock?angle[0]:Math.min(angle[0],kind==='loose'?-.015:.026)
          q.setFromEuler(e.set(x,angle[1],angle[2],'ZXY'))
          if(!lock){
             bone.quaternion.identity().slerp(counter,.74+.26*smooth(0,3,j))
             q.premultiply(bone.quaternion)
          }
          bone.quaternion.copy(prev).invert().multiply(q)
          prev.copy(q)
       }
    }
  }
  return {select,update}
}
