import {clamp, damp, mix, smooth, V} from './forms'
import type {Pilot} from './flight'

// All scene beats use simulation time. No deferred callbacks survive pauses, restarts or interruptions.
export const formations=['归潮','雁行','游龙']
export const spellCues = [
  [.22,'lift'],[.88,'chime'],[1.22,'answer'],[1.72,'gather'],
  [2.84,'arc'],[4.18,'settle'],[5.6,'knot'],[6.03,'bell']
] as const
export type SpellCue = typeof spellCues[number][1] | 'release' | 'change'
export const movementKeys=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyG','KeyF','KeyR']
export const openingTime=8.55

export class Ritual {
 active=false
 age=0
 opacity=0
 withdrawing=0
 private drawn=false
 private guided=false
 private staged=false
 get beat(){return this.staged?this.age:this.age*2.26}
 private blend=0
 private exitAge=0
 private index=0
 private nextCue=0
 weights=[1,0,0]
 follow=0
 constructor(private sound:(s:SpellCue)=>void=()=>{}){}
 get present(){return this.active||this.opacity>.0001}
 get name(){return formations[this.index]}
 get camera(){return this.blend*(1-smooth(6.8,openingTime,this.age))}
 get freeze(){return smooth(3.91,4.22,this.age)*(1-smooth(6.85,8,this.age))}
 get raise(){return smooth(.04,1.01,this.beat)*(1-smooth(3.31,4.21,this.beat))*this.opacity}
 get glance(){return +this.staged*smooth(5.07,5.94,this.age)*(1-smooth(6.91,8.12,this.age))*this.opacity}
 get focus(){return this.camera*smooth(0,.62,this.age)}
 get stage(){return !this.present?'idle':!this.active?'release':this.beat<.88?'lift':this.beat<1.74?'answer':this.beat<4.22?'gather':this.beat<5.1?'still':this.beat<7.25?'glance':'ready'}
 // Use a high open reach of the same valley. Summoning during ordinary flight always keeps the current location.
 showcase(p:Pilot){
   p.jump(0,0)
   p.pos.set(74,608,281)
   p.dir.x=p.yaw=p.camYaw=-2.62
   p.dir.y=p.pitch=p.camPitch=.014
   p.lean=0
   this.clear()
   this.summon(true)
 }
 summon(guide:boolean){
   if(this.active)return
   this.active=true
   // A quick second tap recalls the same swords rather than duplicating them.
   if(this.drawn){this.guided=false;this.sound('change');return}
   this.age=0;this.withdrawing=0;this.staged=this.guided=guide;this.blend=guide?1:0
   this.index=0;this.weights=[1,0,0];this.nextCue=0;this.drawn=true
 }
 change(){
   if(!this.active)return
   this.index=(this.index+1)%formations.length
   this.sound('change')
 }
 release(){
   if(!this.active)return
   this.active=false;this.interrupt();this.sound('release')
 }
 interrupt(){if(this.guided)this.exitAge=this.age;this.guided=false}
 clear(){
   this.active=this.drawn=this.guided=false
   this.opacity=this.age=this.blend=this.withdrawing=this.follow=this.nextCue=this.index=0
   this.weights=[1,0,0]
 }
 advance(dt:number,speed:number){
   if(dt<=0||!this.drawn)return
   if(this.active){
     this.age+=dt
     this.withdrawing=Math.max(0,this.withdrawing-dt*2.6)
     while(this.nextCue<spellCues.length&&this.beat>=spellCues[this.nextCue][0]){
        const cue=spellCues[this.nextCue++][1]
        if((cue!=='bell'&&cue!=='knot')||this.guided)this.sound(cue)
     }
   }else{
     this.withdrawing=clamp(this.withdrawing+dt/.69)
     if(this.withdrawing>=1){this.clear();return}
   }
   this.opacity=smooth(0,.26,this.beat)*(1-smooth(.05,1,this.withdrawing))
   this.follow=damp(this.follow,smooth(.65,16,speed),4,dt)
   if(!this.guided)this.blend=damp(this.blend,0,10.4,dt)
   if(this.age>=openingTime||this.blend<.001){this.guided=false;this.blend=0}
   for(let i=0;i<3;i++)this.weights[i]=damp(this.weights[i],i===this.index?1:0,3.35,dt)
 }
 // The showcase is opt-in. Blend back across the empty place at the rider's left.
 lens(){
   const t=this.guided?this.age:this.exitAge,close=smooth(0,1.52,t),wide=smooth(1.42,4.45,t)
   const turn=smooth(4.97,6.81,t),push=smooth(5.12,7.44,t)
   return {yaw:mix(1.265*close+1.445*wide,.68-.28*push,turn),pitch:mix(.046,.01,turn),
     distance:mix(mix(3.78,6.1,wide),3.31,turn),fov:mix(mix(44,53,wide),37,turn),
     point:V(-.123*(1-wide)-.612*smooth(5.06,6.08,t),mix(1.02,1.35,turn),-.08)}
 }
}
