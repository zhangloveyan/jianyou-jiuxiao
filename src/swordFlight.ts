import {Group,PerspectiveCamera} from 'three'
import {V,smooth,mix,sin,cos} from './forms'
import {Pilot} from './flight'
import {WindFlight} from './hairFlight'

// Same inputs, banking and two hard stops as the clothing and hair test.
// Follow the blade in rider coordinates before blending into normal play.
export class SwordFlight extends WindFlight {
 override frame(p:Pilot,cam:PerspectiveCamera,hero:Group){
   const t=this.age, home=smooth(15.1,18.1,t)
   const wide=smooth(1.44,3.29,t)*(1-smooth(6.68,8.1,t))
   const follow=smooth(10.1,12.41,t)
   const stop=smooth(6.12,8.97,t)*(1-follow)
   const a=1.54+.59*smooth(0,5,t)-1.25*smooth(5.2,9.25,t)+.43*smooth(9.6,12.1,t)-1.31*smooth(12.2,16.1,t)
   const elevation=.66-.54*smooth(0,3.46,t)+.48*smooth(5.05,8.12,t)-.3*smooth(9.53,12.2,t)
   const y=.08+.79*wide+.77*follow
   const target=V(0,y,.015+.24*stop)
   const distance=4.42+1.71*wide-.83*stop+1.84*follow
   const ray=V(-sin(a)*cos(elevation),sin(elevation),cos(a)*cos(elevation))
   const eye=target.clone().addScaledVector(ray,distance).applyQuaternion(hero.quaternion).add(hero.position)
   const normal=cam.quaternion.clone()
   cam.position.lerp(eye,1-home)
   cam.lookAt(target.applyQuaternion(hero.quaternion).add(hero.position))
   cam.quaternion.slerp(normal,home)
   const lens=24.4+2.9*follow+Math.max(0,1.64-cam.aspect)*26
   // Leave room for the tip as the close camera swings behind the rider.
   cam.fov=mix(lens,cam.fov,home)+5.7*smooth(14.4,15.4,t)*(1-smooth(16.9,18.1,t))
   cam.updateProjectionMatrix()
   return 1-home
 }
}
