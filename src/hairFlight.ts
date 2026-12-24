import {Group, PerspectiveCamera, Vector3} from 'three'
import {Pilot,look} from './flight'
import {V, smooth, mix} from './forms'

// Optional ?peak=wind entry. Drive the normal game controller with keys, so
// speed, banking, sleeve motion, braking and collisions are identical to play.
export class WindFlight{
  age=0
  keys=new Set<string>()
  constructor(p:Pilot){
    p.pos.set(56,347,339)
    p.dir.x=p.yaw=-1.89
    p.dir.y=p.pitch=.028
    p.camYaw=.22;p.camPitch=-.043
    p.lean=p.airflow=0
  }
  advance(p:Pilot,dt:number){
    this.age+=dt
    const t=this.age,keys=this.keys
    keys.clear()
    if((t>.75&&t<7.3)||(t>9.05&&t<14.55))keys.add('KeyW')
    if((t>2.26&&t<3.34)||(t>6.44&&t<7.3)||(t>10.45&&t<11.38)||(t>13.26&&t<14.55))keys.add('ShiftLeft')
    if((t>3.45&&t<4.65)||(t>9.5&&t<10.58)||(t>12.22&&t<12.66))keys.add('KeyD')
    if((t>4.98&&t<6.25)||(t>10.96&&t<12.09))keys.add('KeyA')
    if((t>=7.3&&t<8.53)||t>=14.55)keys.add('KeyS')
    // Keep the mountain gate in view while she turns. End in chase view.
    const home=1-smooth(13.1,17.7,t)
    p.lookYaw=(.215+.33*smooth(1,4,t)-.49*smooth(5,8,t)-.56*smooth(8.6,12.6,t)-p.dir.x)*home
    p.lookPitch=(-.072+.07*smooth(2,6,t))*home
  }
  frame(p:Pilot,cam:PerspectiveCamera,hero:Group,head:Vector3){
    const t=this.age,home=smooth(15.9,18.1,t)
    const close=smooth(.51,2.61,t)*(1-smooth(7.81,9.67,t))+.74*smooth(9.65,11.46,t)*(1-smooth(14.7,16.4,t))
    const aim=hero.position.clone().add(V(0,.91,0))
    const tilt=p.camPitch,ray=look(V(p.camYaw,tilt,0))
    const shoulders=head.clone().add(V(0,-.18,.145+.14*p.airflow).applyQuaternion(hero.quaternion))
    aim.lerp(shoulders,close)
    aim.addScaledVector(ray,-mix(4.52,2.38,close))
    cam.position.lerp(aim,1-home)
    cam.rotation.set(mix(tilt,cam.rotation.x,home),-p.camYaw,-.021*p.bank,'YXZ')
    cam.fov=mix(mix(32.5,26.4,close)+Math.max(0,1.25-cam.aspect)*32,cam.fov,home)
    cam.updateProjectionMatrix()
    return 1-home
  }
}
