import bank from './audio-bank.json'

export type Effect = keyof typeof bank.events
type Bed = keyof typeof bank.loops
type Levels = {mute:boolean; musicLevel:number; airLevel:number; actionLevel:number}
type PlayOptions = {
  rate?:number; delay?:number; pan?:number; length?:number; fade?:number
  bus?:'action'|'room'|'ui'; target?:AudioNode
}
type Layer = {node:AudioBufferSourceNode; gain:GainNode; pan:StereoPannerNode}

// Run all playback on one clock. Menu feedback shares the action slider but
// bypasses the scene fader so opening the map can still make a sound.
export class AudioMixer {
  ctx?:AudioContext
  private master!:GainNode
  private scene!:GainNode
  private music!:GainNode
  private action!:GainNode
  private room!:GainNode
  private ui!:GainNode
  private score?:AudioBufferSourceNode
  private beds = new Map<Bed,Layer>()
  private events?:AudioBuffer
  private loading?:Promise<void>
  private paused=false
  private sleep?:number
  private generation=0
  private levels:Levels={mute:false,musicLevel:.64,airLevel:.65,actionLevel:.72}
  protected whaleRoom!:StereoPannerNode
  protected whaleStory!:StereoPannerNode
  protected whaleLevel!:GainNode
  protected duck!:GainNode

  get loaded(){return !!this.events && !!this.score && this.beds.size===Object.keys(bank.loops).length}
  private bus(output:AudioNode,value=1){
    const node=this.ctx!.createGain()
    node.gain.value=value
    node.connect(output)
    return node
  }
  setLevels({mute,musicLevel,airLevel,actionLevel}:Levels){
    this.levels={mute,musicLevel,airLevel,actionLevel}
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.master.gain.setTargetAtTime(mute?0:.94,t,.012)
    this.music.gain.setTargetAtTime(musicLevel*.83,t,.045)
    this.room.gain.setTargetAtTime(airLevel,t,.04)
    for(const bus of [this.action,this.ui])bus.gain.setTargetAtTime(actionLevel,t,.015)
  }
  start(){
    if(!this.ctx){
      const a=this.ctx=new AudioContext()
      const limiter=a.createDynamicsCompressor()
      limiter.threshold.value=-6
      limiter.knee.value=4
      limiter.ratio.value=12
      limiter.attack.value=.002
      limiter.release.value=.2
      limiter.connect(a.destination)
      this.master=this.bus(limiter,0)
      this.scene=this.bus(this.master,this.paused?0:1)
      this.music=this.bus(this.scene)
      this.duck=this.bus(this.music)
      this.room=this.bus(this.scene)
      this.action=this.bus(this.scene)
      this.ui=this.bus(this.master)
      this.whaleLevel=this.bus(this.room,0)
      this.whaleRoom=a.createStereoPanner()
      this.whaleRoom.connect(this.whaleLevel)
      this.whaleStory=a.createStereoPanner()
      this.whaleStory.connect(this.action)
      this.setLevels(this.levels)
      this.loading=this.decode('events',b=>{this.events=b})
      void this.decode('score',b=>{
        const node=this.score=a.createBufferSource()
        node.buffer=b
        node.loop=true
        node.playbackRate.value=this.paused?0:1
        node.connect(this.duck)
        node.start()
      })
      void this.decode('world',b=>{
        for(const id of Object.keys(bank.loops) as Bed[]){
          const [start,end]=bank.loops[id]
          const node=a.createBufferSource(), pan=a.createStereoPanner()
          node.buffer=b
          node.loop=true
          node.loopStart=start
          node.loopEnd=end
          const gain=this.bus(pan,0)
          node.connect(gain)
          pan.connect(this.room)
          node.start(0,start)
          this.beds.set(id,{node,gain,pan})
        }
        this.onWorldReady()
      })
    }
    this.wake()
  }
  protected onWorldReady(){}
  private async decode(id:keyof typeof bank.files,accept:(b:AudioBuffer)=>void){
    try{
      const response=await fetch(bank.files[id])
      if(!response.ok)throw Error(String(response.status))
      accept(await this.ctx!.decodeAudioData(await response.arrayBuffer()))
    }catch(e){console.warn('未能加载游戏音频',id,e)}
  }
  private wake(){
    if(!this.ctx||document.hidden)return
    clearTimeout(this.sleep)
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{})
    if(this.paused){
      this.sleep=window.setTimeout(()=>{
        if(this.paused)void this.ctx?.suspend().catch(()=>{})
      },1350)
    }
  }
  setPaused(paused:boolean){
    if(this.paused===paused)return
    this.paused=paused
    this.generation++
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.scene.gain.setTargetAtTime(paused?0:1,t,.014)
    // A rate of zero holds the music cursor during menu feedback.
    this.score?.playbackRate.setValueAtTime(paused?0:1,t)
    this.wake()
  }
  protected layer(id:Bed,level:number,rate=1,pan=0,smoothing=.32){
    const bed=this.beds.get(id)
    if(!bed)return
    const t=this.ctx!.currentTime
    bed.gain.gain.setTargetAtTime(level,t,smoothing)
    bed.node.playbackRate.setTargetAtTime(rate,t,.24)
    bed.pan.pan.setTargetAtTime(pan,t,.16)
  }
  protected play(id:Effect,level:number,options:PlayOptions={}){
    const a=this.ctx
    const {rate=1,delay=0,pan=0,fade=.035,bus='action',target}=options
    if(!a||this.levels.mute||document.hidden||level<=0)return
    if(bus==='ui')this.wake()
    else if(this.paused)return
    if(!this.events){
      // Preserve the very first draw while the action bank decodes. Drop stale
      // events if the player has since opened a menu or left the scene.
      const epoch=this.generation,requested=a.currentTime
      void this.loading?.then(()=>{
        if(this.events&&(bus==='ui'||epoch===this.generation)&&a.currentTime-requested<1.5)
          this.play(id,level,options)
      })
      return
    }
    const [offset,available]=bank.events[id]
    const length=Math.min(available/rate,options.length??Infinity)
    const begin=a.currentTime+delay, end=begin+length
    const node=a.createBufferSource(), gain=a.createGain()
    node.buffer=this.events
    node.playbackRate.value=rate
    node.connect(gain)
    const out=target??this[bus]
    if(pan){
      const stereo=a.createStereoPanner()
      stereo.pan.value=pan
      gain.connect(stereo).connect(out)
    }else gain.connect(out)
    gain.gain.setValueAtTime(level,begin)
    gain.gain.setValueAtTime(level,end-Math.min(length*.85,fade))
    gain.gain.linearRampToValueAtTime(0,end)
    node.start(begin,offset)
    node.stop(end)
    node.onended=()=>{node.disconnect();gain.disconnect()}
  }
}
