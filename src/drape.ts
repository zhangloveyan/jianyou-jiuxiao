import {Bone, Euler, Quaternion} from 'three'
import {clamp, smooth, damp, mix, sin, cos, V} from './forms'

type Bones=Map<string,Bone>
const panels=['HemL','HemC','HemR','Over','Ribbon','Apron']
const sq=(x:number)=>x*x

// In chest space: a soft wrist target and an elbow guide. Solve with the two
// authored bone lengths, including the offsets in the bind pose of the sleeves.
function arm(b:Bones,s:number){
  const id=s<0?'L1':'1'
  const upper=b.get('Arm'+id)!,fore=b.get('Elbow'+id)!,hand=b.get('Wrist'+id)!,finger=b.get('Fingers'+id)!
  const a=fore.position.length(),c=hand.position.length()
  const wrist=V(),guide=V(),velocity=V()
  const target=V(),pole=V(),normal=V(),along=V(),elbow=V(),lower=V()
  const upperQ=new Quaternion(),foreQ=new Quaternion(),align=new Quaternion()
  const rot=new Euler(0,0,0,'YXZ')
  let first=true
  return (dt:number,time:number,wind:number,turn:number,stop:number)=>{
    const inside=Math.max(0,s*turn),outside=Math.max(0,-s*turn)
    const breath=.014*sin(time*1.73+s)
    upperQ.setFromEuler(rot.set(
      -.206-.40*wind-.079*s+breath+.488*inside-.106*outside+.248*stop,
      -s*(.148+.153*inside),
      s*(.047+.156*wind+.019*s+(.273+.039*s)*outside+.126*inside+.097*stop)))
    foreQ.setFromEuler(rot.set(.173-.097*wind-.044*s+.211*inside+.075*stop,-s*.126,-.062*s)).premultiply(upperQ)
    pole.copy(fore.position).applyQuaternion(upperQ)
    target.copy(hand.position).applyQuaternion(foreQ).add(pole)
    if(first){wrist.copy(target);guide.copy(pole);first=false}
    // Shoulder leads, the endpoint takes a fraction longer to catch up.
    guide.lerp(pole,1-Math.exp(-dt*25))
    for(let j=0;j<3;j++){
      const h=dt/3
      velocity.addScaledVector(normal.subVectors(target,wrist),361*h).multiplyScalar(1/(1+35*h))
      wrist.addScaledVector(velocity,h)
    }
    const length=clamp(wrist.length(),Math.sqrt(a*a+c*c+2*a*c*cos(.765)),Math.sqrt(a*a+c*c+2*a*c*cos(.23)))
    along.copy(wrist).normalize()
    const u=(a*a+length*length-c*c)/(2*length)
    normal.copy(guide).addScaledVector(along,-guide.dot(along))
    normal.addScaledVector(pole,.27).addScaledVector(along,-.27*pole.dot(along)).normalize()
    elbow.copy(along).multiplyScalar(u).addScaledVector(normal,Math.sqrt(Math.max(0,a*a-u*u)))
    lower.copy(along).multiplyScalar(length).sub(elbow)
    align.setFromUnitVectors(pole.normalize(),elbow.normalize())
    upper.quaternion.multiplyQuaternions(align,upperQ)
    align.setFromUnitVectors(normal.copy(hand.position).applyQuaternion(foreQ).normalize(),lower.normalize())
    fore.quaternion.copy(upper.quaternion).invert().multiply(align).multiply(foreQ)
    hand.quaternion.setFromEuler(rot.set(-.052+.021*sin(time*1.49+s)+.029*inside,s*.155,-s*(.043+.053*outside)))
    finger.quaternion.setFromEuler(rot.set(.107,0,-s*.085))
  }
}

class Spring {
  x=0;v=0;first=true
  advance(goal:number,omega:number,zeta:number,dt:number){
    if(this.first){this.x=goal;this.first=false}
    const h=dt/3
    for(let i=0;i<3;i++){
      this.v+=(sq(omega)*(goal-this.x)-2*zeta*omega*this.v)*h
      this.x+=this.v*h
    }
    return this.x
  }
}

export function makeMotion(b:Bones){
  const sides=[arm(b,-1),arm(b,1)]
  const links=panels.map(n=>Array.from({length:6},(_,i)=>({
     bone:b.get(n+i)!,flow:0,side:0,x:new Spring(),y:new Spring(),z:new Spring()
  })))
  const q=new Quaternion(),last=new Quaternion(),e=new Euler(0,0,0,'YXZ')
  let turn=0,bank=0,wind=0,brake=0,shift=0,flow=0
  function balance(t:number,dt:number,v:number,roll:number,stop:number){
    bank=damp(bank,clamp(roll/.61,-1,1),16,dt)
    turn=damp(turn,bank*(.28+.72*smooth(.02,.31,v)),9,dt)
    shift=damp(shift,turn,8,dt)
    wind=damp(wind,Math.sqrt(v),6,dt)
    brake=damp(brake,stop,11,dt)
    flow=damp(flow,Math.sqrt(v),15,dt)
    for(const side of sides)side(dt,t,wind,turn,brake)
    return {wind,flow,brake,shift}
  }
  // Absolute tangents avoid the hinge effect of adding most lift to link 0.
  // Convert to parent-relative rotations only after imposing bend limits.
  function drape(t:number,dt:number){
    const press=shift*shift
    for(let i=0;i<panels.length;i++){
      const front=i===5,coat=i===3,band=i===4,s=i===0?-1:i===2?1:0
      const strip=links[i]
      last.identity()
      for(let j=0;j<6;j++){
        const a=strip[j],u=j*.2,tail=smooth(.08,1,u),mid=sin(Math.PI*u)
        const f=band?20:coat?31:s?18:16
        a.flow=damp(a.flow,j?strip[j-1].flow:flow,f,dt)
        a.side=damp(a.side,j?strip[j-1].side:shift,f*.87,dt)
        const vel=a.flow,sw=a.side,force=sin(3.71*t-5.55*u+.31*s)
        const curl=sin((band?5.42:3.04+.24*s)*t-6.32*u+.95*i+.47*sin(1.69*t))
        const breeze=(.21+.79*vel)*(.42*force+.58*curl)
        const gust=(.24+.76*vel)*sin(t*(2.96+.17*i)-4.11*u+.87*i)
        let pitch=0,twist=0,yaw=-.28+.19*shift
        const follow=-(.033+.181*u)*sw
        let swing=follow
        if(front){
           pitch=.69+.13*wind+.17*press+.235*brake-[0,.018,.179,.55,.84,1.052][j]
             -tail*(.154*vel+.133*breeze)+.046*gust*u
           yaw+=.062*sw*u
           swing=.022+.042*sw-.07*tail*sw+.048*gust*tail
           twist=.069*tail*breeze
        }else if(coat){
           pitch=-.204-.269*vel-.035*mid+.029*brake
           swing=.024*sw+.012*breeze
           twist=.012*sin(2.1*t-3*u)
        }else{
           const side=s!==0
           const sag=side?.265:.251
           const lift=(side?.53:.685)+(.263+(side?.031:.006))*mid+.098*tail
           const wave=(.018+.227*tail+.117*mid)*breeze+.059*mid*gust
           pitch=-sag-lift*vel-wave+.118*brake*(.35+.65*mid)+.041*sw*s
           swing+=s*(.107+.053*vel+.036*mid)+(.03+.093*tail)*gust+.026*mid*force*vel
           twist=-.063*sw*u+(.018+.098*tail)*breeze+.044*tail*gust
           if(band){
             // The gold piping stays on the same centre strip. Its underside
             // rides above the moving centre fold, then lifts clear at the end.
             const liner=links[1][j]
             pitch=mix(pitch,liner.x.x,.58)-.064-.03*mid-(.025+.225*tail)*breeze
             swing=mix(swing,liner.z.x,.52)+(.02+.152*tail)*gust
             twist+=.225*tail*sin(4.28*t-5.65*u)*(.41+.59*vel)
           }
        }
        const freq=(front?23:coat?24:band?20:s?16.2:14.8)*(1-.34*u)
        const drag=front?.92:band?.69:coat?.94:.76
        let x=a.x.advance(pitch,freq,drag,dt)
        let y=a.y.advance(yaw+twist,freq,.81,dt)
        let z=a.z.advance(swing,freq,.80,dt)
        if(j&&!front){
          const p=strip[j-1],mx=band?.42:.32
          x=clamp(x,p.x.x-mx,p.x.x+mx)
          z=clamp(z,p.z.x-mx,p.z.x+mx)
        }
        if(!front&&!coat)x=clamp(x,-1.48,-.06)
        if(band){
           const l=links[1][j]
           x=Math.min(x,l.x.x-(.033-.143*tail))
        }
        a.x.x=x;a.z.x=z
        q.setFromEuler(e.set(x,y,z))
        a.bone.quaternion.copy(last).invert().multiply(q)
        last.copy(q)
      }
    }
  }
  return {balance,drape}
}
