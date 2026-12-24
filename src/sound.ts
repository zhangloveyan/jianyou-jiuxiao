import {AudioMixer,type Effect} from './audio'
import {clamp,smooth} from './forms'
import type {Chime} from './story'
import type {SpellCue} from './ritual'

type Scene={
  time:number; speed:number; bank:number; grounded:boolean; cloud:number; focus:number
  whale:number; whalePan:number; falls:number; fallsPan:number; water:number
  temple:boolean; rain:number; night:number; flash:number; guided:boolean
}
const steps={
  stone:['stone0','stone1','stone2','stone3','stone4','stone5'],
  wood:['wood0','wood1','wood2','wood3','wood4','wood5']
} as const
const cues:Record<SpellCue,[Effect,number,number]>={
  lift:['lift',.70,.88],chime:['jade',.83,.89],answer:['silver',.64,1],
  gather:['gather',.74,1.32],arc:['arc',.56,1.21],settle:['settle',.67,.93],
  knot:['tassel',.5,1.06],bell:['home',.54,1.12],change:['change',.7,.94],release:['release',.78,.86]
}

export class Soundscape extends AudioMixer {
  private step=0
  private startedAt=-10
  private lastScene?:Scene
  private nextWhale=0
  private nextThunder=0
  private nextRush=0
  private nextTurn=0
  private nextCloud=0
  private nextGate=0
  private lastBell=-1
  private fast=false
  private soaring=false
  private near=false
  private turn=false
  private whaleAnswer=false

  feedback(id:'click'|'paper'|'cloth'|'clasp'|'equip'|'find'){
    const level={click:.34,paper:.39,cloth:.32,clasp:.52,equip:.57,find:.47}
    this.play(id,level[id],{bus:'ui',rate:id==='paper'?1.32:1})
  }
  chime(){this.play('find',.58,{bus:'ui'})}
  preview(){this.play('draw',.8,{bus:'ui'})}
  footstep(run:boolean,berth:number){
    const type=berth===5||berth===10?'wood':'stone'
    const side=this.step++%2
    const key=steps[type][side+2*Math.floor(Math.random()*3)]
    this.play(key,run?.49:.38,{pan:side?.12:-.12,rate:(run?1.1:1)+Math.random()*.08})
  }
  launch(){
    this.startedAt=this.ctx?.currentTime??0
    this.play('draw',.92,{pan:-.18})
    this.play('liftOff',.76,{delay:.44})
  }
  land(berth:number){
    this.play('land',.63,{rate:1.08})
    this.footstep(false,berth)
    this.play('cloth',.24,{delay:.1})
  }
  spell(id:SpellCue){
    const [clip,gain,rate]=cues[id]
    this.play(clip,gain,{rate})
    if(id==='change')this.play('sweep',.32,{rate:.89})
    if(id==='release')this.play('liftOff',.48,{rate:.92})
  }
  enterCloud(){
    const now=this.ctx?.currentTime??0
    if(now<this.nextCloud)return
    this.nextCloud=now+2.2
    this.play('enterCloud',.69)
  }
  gate(){
    const now=this.ctx?.currentTime??0
    if(now<this.nextGate)return
    this.nextGate=now+10
    this.play('gate',.75)
  }
  story(name:Chime){
    const now=this.ctx?.currentTime??0
    switch(name){
      // Each lamp has its own 1.46 s beat. Keep the next attack intelligible.
      case 'gong':this.play('gong',.70,{length:1.75,fade:1.19});break
      case 'gate':this.gate();break
      case 'spark':this.play('spark',.80);this.play('settle',.44,{delay:.22});break
      case 'brake':
        this.play('brake',.34,{rate:.69})
        this.play('liftOff',.42,{rate:.82})
        break
      case 'cloud':this.play('emerge',.61);break
      case 'ask':this.play('jade',.94,{rate:.78,pan:.12});break
      case 'reply':this.play('silver',.82,{pan:-.31});break
      case 'home':this.play('home',.82,{rate:.87,pan:-.18});break
      case 'call':
        this.play('call',.82,{rate:.88})
        this.nextWhale=now+2.7
        this.near=true
        break
      case 'whale':
        this.nextWhale=now+17
        this.play('whale',.67,{rate:.52,target:this.whaleStory})
        break
      case 'thunder':
        this.nextThunder=now+10
        this.play('thunder',.86,{rate:.86})
        break
    }
  }

  protected onWorldReady(){this.update(this.lastScene)}
  // No scene means the home screen, the portrait studio or the sound preview.
  update(scene?:Scene){
    if(!this.ctx)return
    this.lastScene=scene
    const t=this.ctx.currentTime
    const speed=scene?.speed??0
    const s=clamp(speed/60), cloud=scene?.cloud??0, rain=scene?.rain??0
    const focus=scene?.focus??0, trees=scene?(scene.temple?1:.1):.47
    const bank=clamp(scene?.bank??0,-1,1)
    const near=scene?1-smooth(55,680,scene.whale):0
    const pan=scene?.whalePan??0
    this.whaleRoom.pan.setTargetAtTime(pan,t,.15)
    this.whaleStory.pan.setTargetAtTime(pan*.78,t,.15)
    this.whaleLevel.gain.setTargetAtTime(near*.81,t,.43)
    this.duck.gain.setTargetAtTime(1-.43*focus-.1*s,t,.32)

    this.layer('forest',trees*(1-s)*(.43-.34*rain)*(1-.87*(scene?.night??0)),1,0,.68)
    this.layer('breeze',(.38+.44*s)*(1-.47*cloud),.9+.18*s,-bank*.19)
    this.layer('rain',rain*.86,.98,0,.66)
    this.layer('falls',scene ? .78*(1-smooth(28,270,scene.falls)) : 0,1,scene?.fallsPan??0)
    this.layer('river',scene?.water??0,1+.1*s)
    this.layer('wind',(.21*s+.51*s*s)*(1-.65*cloud)*(1-.34*focus),.51+.41*s,-bank*.32,.18)
    this.layer('cloud',cloud*(.34+.59*s),.83+.21*s,bank*.18,.18)
    this.layer('hover',scene&&!scene.grounded ? .16*(1-.84*s) : 0,.78+.23*s,0,.26)

    if(!scene){
      this.fast=this.soaring=this.near=this.turn=false
      return
    }
    if(scene.time<1)this.lastBell=-1
    // Separate thresholds keep boost and deceleration from retriggering in gusts.
    if(speed<8)this.soaring=false
    if(speed<24)this.fast=false
    if(speed>32&&!this.fast){
      this.fast=true
      if(t>this.nextRush){
        this.nextRush=t+2.4
        this.play('burst',.77)
      }
    }
    if(speed>12&&!this.soaring){
      this.soaring=true
      if(!this.fast&&t>this.startedAt+.35)this.play('slipstream',.52)
    }
    if(Math.abs(bank)<.28)this.turn=false
    if(!this.turn&&Math.abs(bank)>.39&&speed>15&&t>this.nextTurn){
      this.turn=true
      this.nextTurn=t+2.5
      this.play('sweep',.32,{pan:-.7*bank,rate:.92})
    }
    if(scene.flash>.11&&!scene.guided&&t>this.nextThunder){
      this.nextThunder=t+8
      this.play('thunder',.55,{bus:'room',delay:.64,pan:-.27})
    }
    if(near<=0)this.near=false
    if(near>.05&&!this.near){
      this.near=true
      this.nextWhale=Math.max(this.nextWhale,t+1.1)
    }
    if(near>.05&&!scene.guided&&t>=this.nextWhale){
      this.nextWhale=t+19+Math.random()*5
      this.whaleAnswer=!this.whaleAnswer
      this.play(this.whaleAnswer?'answer':'whale',.86,{bus:'room',rate:this.whaleAnswer?.66:.51,target:this.whaleRoom})
    }
    const z=scene.time%300
    if(!scene.guided&&z>=47&&z<49&&this.lastBell!==Math.floor(scene.time/300)){
      this.lastBell=Math.floor(scene.time/300)
      this.play('gong',.39,{bus:'room',rate:.92,pan:.28})
    }
  }
}
