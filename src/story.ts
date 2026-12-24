import {atGate,gateScale} from './realms/layout'
import * as T from 'three'
import {V,Vec,clamp,smooth,damp} from './forms'
import {Pilot,delta} from './flight'
import {gateAt,resolve} from './land'
import {whaleEye} from './skyfolk'

export const chapters=['桥下双影','破云见山门','钟止于十二','她听得见','悬碑旧事','逆行之剑','桥下等她','两道剑影','两碗藕粉']
export const tower=V(224,370,-187),stone=V(-508,227,146),ford=V(0,2,390)
export const journal=[
 '栖云宗的渡鲸每次载着十二楼旅客归乡。桥上人听钟声数灯，十二盏亮齐，还要再等一声小铃。',
 '杏黄飘带，白玉簪。那是教我御剑的沈听澜。十二年前她说过，若我学不会停，她就在桥下等我。',
 '她总飞在我左边。遇上掉队的新弟子，她又总有借口留在最后。师姐是这一趟的引路人。',
 '一声钟，一盏灯。十二声报的是乘客平安。等引路人看着鲸尾越过风口，才轮到她摇铃报归。',
 '一问两答，是我们姐妹的暗号。十二年一遇的大潮又来了。鲸背星纹把天门投在水里，那条路叫影渡。',
 '雷暴截断了归途。她从水门里托住最后一角，一直等到鲸尾通过。雷光打碎江面，把她留在了里面。',
 '系着旧红绳的空剑认出了我。剑气会打碎水里的门，她在教我最后一课，想停在哪里，就能停在哪里。',
 '十二年后，桥头终于听见第十三声。是她给岸上的人报平安。如今她停在我左手边，等我先走。',
 '学御剑时，我一头撞进卖藕粉的船篷，师姐替我赔了两碗。江上多了一道可以并肩的剑影。回到御剑广场，还能邀她同行。'
]
export type Chime='ask'|'reply'|'gong'|'call'|'whale'|'spark'|'thunder'|'gate'|'home'|'brake'|'cloud'
export type Progress={step:number;unlocked:boolean;partner:boolean;clue:boolean}
export const saveKey='jianyou.tide.v1'
export const emptySave=():Progress=>({step:0,unlocked:false,partner:false,clue:false})
export function restore(raw:string|null){
 try{
   const o=JSON.parse(raw||'{}')
   const step=Number.isInteger(o.step)?clamp(o.step,0,8):0
   const unlocked=step===8||o.unlocked===true
   return {step,unlocked,partner:unlocked&&o.partner===true,clue:o.clue===true}
 }catch{return emptySave()}
}
type Passage={curve:T.CatmullRomCurve3;aim:T.CatmullRomCurve3;duration:number;t:number;chapter:number}
const gatePath=(points:number[][])=>points.map(([x,y,z])=>atGate(x,y,z).toArray())
const paths:Record<number,[number,number[][],number[][]]>={
 0:[6.6,[[0,21,546],[1,6,495],[0,1.36,438],[0,1.26,395]],[[0,0,481],[1,1,423],[0,2,354],[0,2,319]]],
 1:[10.68,[[-16,89,142],[-10,208,97],[14,317,58],[73,374,-27],[151,377,-73],[202,361,-136]],[[7,250,21],[31,359,-148],[50,378,-238],[54,372,-245],[157,365,-203],[237,369,-183]]],
 4:[5.54,[[-435,304,367],[-438,302,299],[-461,295,253],[-481,255,215],[-494,229,192]],[[-465,266,275],[-502,237,161],[-503,234,147],[-498,230,146]]],
 5:[9.1,gatePath([[-32,-39,250],[-9,-78,177],[3,-62,115],[0,-19,42],[0,0,-20]]),gatePath([[0,9,0],[0,-61,0],[0,-26,-56],[0,0,-92],[0,4,-199]])],
 6:[5.1,[[1,14,528],[0,4,469],[0,1.45,412]],[[0,0,412],[0,1.5,366],[0,2,322]]]
}
const come=V(200,361,-139)
const phi=(p:Vec)=>Math.atan2(p.x,-p.z)
export function place(f:Pilot,p:Vec,aim:Vec){
 f.resetFeet()
 f.jump(0,0);f.lean=0;f.pos.copy(p);resolve(f.pos)
 const dir=aim.clone().sub(f.pos).normalize()
 f.camYaw=f.dir.x=f.yaw=phi(dir);f.camPitch=f.dir.y=f.pitch=Math.asin(clamp(dir.y,-.94,.94))
}
export class Journey {
 time=0
 guided=false
 ride?:Passage
 caption='';until=0
 private script:{when:number;text:string;length:number}[]=[]
 private bells:{when:number;name:Chime}[]=[]
 private nextGong=0
 private crossed=0
 private shoreCue=0
 clock=-1; lamps=0
 echo=-1; replies=0
 memory=-1; portal=-1; crossedGate=false
 reunion=-1; epilogue=-1
 still=0;broken=0;missed=false;wasNear=false
 reveal=0;glimmer=0
 lights=0; storm=0; night=0
 water=false; east=false; byWhale=false; byStone=false; byGate=false

 

 constructor(public save:Progress,private store:(s:Progress)=>void,private sound:(c:Chime)=>void){
   this.hydrate()
 }
 private hydrate(){
   this.lamps=this.step>=3?12:0
   if(this.step===7)this.reunion=16
 }
 get step(){return this.save.step}
 get partner(){return this.step===7||this.save.unlocked&&this.save.partner}
 get scene(){return this.step===7&&this.reunion<13}
 get lastLine(){return this.time<this.until?this.caption:''}
 get busy(){return this.clock>=0||this.memory>=0&&this.memory<8||this.portal>=0&&this.portal<6||this.scene}
 get holdStill(){return this.step===6&&this.water}
 get holdWhale(){return this.clock>=0||(this.echo>=0&&this.echo<12)}
 get point(){return this.step===0||this.step>=6?ford:this.step<3?tower:this.step===4?stone:gateAt}
 get glow(){return Math.max(this.echo>=0?smooth(0,.7,this.echo)*(1-smooth(8,12,this.echo)):0,this.step===4?.16:0)}
 private set(step:number){
   if(step<=this.step)return
   this.save.step=step
   if(step===8){this.save.unlocked=true;this.save.partner=true}
   this.store(this.save)
 }
 say(s:string,seconds=3.4,delay=0){
   if(delay>0){this.script.push({when:this.time+delay,text:s,length:seconds});return}
   this.caption=s;this.until=this.time+seconds
 }
 private ring(name:Chime,delay=0){
    if(delay===0)this.sound(name)
    else this.bells.push({when:this.time+delay,name})
 }
 clearSpeech(){this.script=[];this.caption='';this.until=0;this.bells=[]}
 replay(){
   const fresh=new Journey({...emptySave(),unlocked:this.save.unlocked},this.store,this.sound)
   Object.assign(this,fresh);this.store(this.save)
 }
 toggle(){
   if(this.step===7){this.say('先陪听澜一起穿过廊桥。');return}
   if(!this.save.unlocked){this.say('等引路人平安归来，便可邀她同行。');return}
   this.save.partner=!this.save.partner
   this.store(this.save)
   this.ring('reply')
   this.say(this.partner?'听澜　还是老规矩，左边归我。':'听澜　去吧，我在广场等你。')
 }
 cancel(){this.ride=undefined}
 // Follow a short, interruptible approach. It never simulates the user's interactions.
 take(f:Pilot,whale:T.Group){
   this.guided=true
   if(this.busy)return false
   this.cancel();this.clearSpeech()
   if(this.step===8){place(f,V(0,97,641),V(0,128,100));this.say('御剑广场　·　按 Y 邀她同行或独自远游');return true}
   const path=paths[this.step]
   if(path){
     const [duration,pos,aim]=path
     const spline=(a:number[][])=>new T.CatmullRomCurve3(a.map(p=>V(p[0],p[1],p[2])),false,'catmullrom',.38)
     this.ride={curve:spline(pos),aim:spline(aim),duration,t:0,chapter:this.step}
     place(f,this.ride.curve.getPoint(0),this.ride.aim.getPoint(0))
     if(this.step===0)this.say('听澜　等你想停在哪儿，就能停在哪儿。',3.6)
     if(this.step===1)this.say('循着杏黄的影子，向云里飞。',2.9)
     if(this.step===6)this.say('听澜　我就在桥下等你呗。',3.2)
   }else if(this.step===2)place(f,come,tower)
   else if(this.step===3){
     const pupil=whaleEye(-1)
     place(f,whale.localToWorld(pupil.clone().add(V(-14,.7,-4.1))),whale.localToWorld(pupil.add(V(0,0,-3.72))))
   }else if(this.step===7){this.shoreCue=this.crossed=0;place(f,V(0,1.4,394),V(0,2,324))}
   return true
 }
 steer(f:Pilot,dt:number){
   const r=this.ride
   if(!r)return false
   r.t+=dt
   const u=clamp(r.t/r.duration)
   const blend=r.chapter===6||r.chapter===5?u:u<.72?u/.86:1-(1-u)**2/.4816
   const pos=r.curve.getPointAt(clamp(blend)),dir=r.aim.getPoint(clamp(blend)).sub(pos).normalize()
   if(dt>0)f.speed=clamp(f.pos.distanceTo(pos)/dt,0,60)
   f.pos.copy(pos);resolve(f.pos)
   const turn=delta(f.dir.x,phi(dir))
   f.camYaw=f.dir.x=f.yaw=f.dir.x+turn;f.camPitch=f.dir.y=f.pitch=Math.asin(clamp(dir.y,-.92,.91))
   f.bank=damp(f.bank,clamp(turn/Math.max(.01,dt)*.21,-.41,.41),5,dt)
   if(u===1){
     this.cancel();f.bank=0
     f.speed=r.chapter===6?18:r.chapter===5?19:0
   }
   return true
 }
 summon(){

   if(this.east&&this.step<3){
      this.set(2)
      this.save.clue=true;this.store(this.save)
      this.say('听澜　这边给我留着。你转弯老往左偏。',3.65,5.28)
   }
 }
 respond(){
   if(this.east&&!(this.byWhale&&this.step===3)){
      if(this.clock>=0)return
      this.set(2)
      this.clock=0;this.lamps=this.nextGong=0
      this.clearSpeech()
      this.say('渡鲸载着十二楼的客人。一声钟，报一楼平安。',4.6)
      this.say('引路人要等鲸尾过了风口，才摇铃报归。',4.4,7)
      return
   }
   if(this.byWhale){
      this.ring('ask');this.ring('reply',.67);this.ring('reply',1.08);this.ring('whale',1.28)
      this.echo=0;this.replies++
      if(this.step===3){this.set(4);this.say('一声问，两声答。十二年了，她还记得。',3.7,1.24)}
      else if(this.replies>=3)this.say('听澜　好啦，小师妹。我这边听得可清楚了。',4,1.2)
      else this.say(this.step<3?'鲸背的灯都暗着。去天池东台敲钟。':'水里的铃声，又回了两下。',3.3,1.2)
      return
   }
   if(this.byGate&&this.step===5){this.crossedGate=true;if(this.portal<0)this.portal=0;return}
   this.ring('ask')
   if(this.water&&this.step<6){this.ring('reply',.61);this.ring('reply',1.1)}
   else if(this.partner){this.ring('reply',.54);this.ring('reply',.9)}
   else this.say(this.hint,2)
 }
 get hint(){
   if(this.clock>=0)return '渡灯　'+this.lamps+' / 12'
   if(this.scene)return ''
   if(this.memory>=0&&this.memory<8)return '悬碑林　·　十二年前'
   if(this.portal>=0&&this.portal<6)return '天门　·　等一柄逆行的剑'
   if(this.ride)return '正在循迹　·　移动可接管'
   if(this.step===6&&this.water)return this.still>.12?'静候　'+Math.min(3,Math.floor(this.still)+1)+' / 3':'松开推进，按 S 悬停三息'
   if(this.step===7)return this.water&&this.crossed===0&&this.shoreCue<24?'W　和听澜一起穿过廊桥':'T　回到廊桥前'
   if(this.east&&this.step<=2)return this.save.clue?'C　敲响渡钟':'Z　召剑寻迹　·　C　敲响渡钟'
   if(this.byWhale&&this.step===3)return 'C　摇铃听回音'
   if(this.byWhale&&this.step===4&&this.replies<3&&this.echo>=0&&this.echo<6)return 'C　再摇一次　·　T　去悬碑林'
   if(this.step===5&&this.byGate)return '向前穿门　·　C　回应空剑'
   if(this.step===8)return this.partner?'Y　暂别听澜　·　J　重温':'Y　邀她同行　·　J　重温'
   return ['T　贴江寻影','T　穿云去天池东台','T　回钟楼','V　唤鲸　·　T　飞近鲸眼','T　循金纹去悬碑林','T　携灯赴天门','T　随空剑归桥'][this.step]||''
 }
 advance(dt:number,f:Pilot,whale:Vec){
   if(dt<=0)return
   this.time+=dt
   this.script=this.script.filter(q=>{if(this.time<q.when)return true;this.say(q.text,q.length);return false})
   this.bells=this.bells.filter(q=>{if(this.time<q.when)return true;this.sound(q.name);return false})
   const p=f.pos
   this.east=p.distanceTo(tower)<118
   this.byStone=p.distanceTo(stone)<137
   // The full-body map view is 208 m off the whale's flank.
   this.byWhale=p.distanceToSquared(whale)<225*225
   this.byGate=p.distanceTo(gateAt)<352
   this.water=Math.abs(p.x)<54&&Math.abs(p.z-362)<82&&p.y<15
   const visible=this.water&&this.step<6
   if(visible&&!this.wasNear){
     this.set(1);this.ring('ask');this.ring('reply',.78);this.ring('reply',1.26)
     this.say('水下有人，回了两声。',3.1,1.48)
   }
   this.wasNear=visible
   this.reveal=damp(this.reveal,visible?1:0,3.6,dt)
   if(this.step===1&&this.east)this.set(2)
   if(this.clock>=0){
     this.clock+=dt
     while(this.nextGong<12&&this.clock>=this.nextGong*1.46){
       this.ring('gong');this.lamps=++this.nextGong
     }
     if(this.clock>=17.8){
       this.clock=-1;this.set(3);this.ring('whale')
       this.say('小弟子　灯都齐了，师姐怎么还在等？',4)
     }
   }
   if(this.echo>=0)this.echo+=dt
   this.glimmer=damp(this.glimmer,this.lamps/12,2.3,dt)
   if(this.step===4&&this.byStone&&this.memory<0){
      this.memory=0;this.ring('thunder');this.ring('thunder',3.25)
      this.say('那年雷暴封江。听澜托住水门，让整条鲸先过去。',4.1)
      this.say('听澜　最后那一楼，平安到了吗？',4.2,4.42)
   }
   if(this.memory>=0){
     this.memory+=dt
     if(this.memory>=8&&this.step===4){this.set(5);this.ring('spark')}
   }
   this.storm=damp(this.storm,this.byStone&&this.memory>=0&&this.memory<10?1:0,2.25,dt)
   const gateDist=p.distanceTo(gateAt)
   if(this.step===5&&this.byGate&&this.portal<0){this.portal=0;this.ring('gate')}
   if(this.portal>=0){
     this.portal+=dt
     if(this.step===5&&gateDist<gateScale*123)this.crossedGate=true
     if(this.step===5&&this.crossedGate&&this.portal>=5.4){
       this.set(6);this.ring('reply');this.portal=6
       this.say('十二盏灯都到了。回来的剑上，系着师姐的旧红绳。',4.2)
     }
   }
   this.lights=damp(this.lights,this.byGate&&this.portal>=0?1:0,2.4,dt)
   this.night=damp(this.night,this.step===6&&p.z>130||this.step===7||this.epilogue>=0&&this.epilogue<24?.95:0,.55,dt)
   this.broken=Math.max(0,this.broken-dt)
   if(this.step===6){
      const rest=this.water&&p.y<=12&&Math.hypot(f.speed,f.backwards)<.86&&Math.abs(f.lift)<.75&&f.mode==='free'&&!this.ride
      if(!rest&&this.still>.34){this.broken=1.22;this.missed=true}
      this.still=rest?this.still+dt:0
      if(this.water&&f.speed>28&&!this.missed){this.broken=1.22;this.missed=true;this.say('空剑停在水面。按 S，和它一起停下。')}
      if(this.still>=3){
        this.set(7);this.reunion=0;this.ring('spark')
        this.say('听澜　……我昨晚出门的时候，你才到这儿。',3.48,2.42)
        this.say('你　师姐，岸上已经过了十二年了。',3.16,6.12)
        this.say('听澜　这回，换你等我了。',2.66,9.58)
        this.ring('home',12.38);this.say('第 十 三 声',2.54,12.66)
      }
   }
   if(this.reunion>=0)this.reunion+=dt
   if(this.step===7&&this.reunion>=12.5)this.shoreCue+=dt
   if(this.step===7&&this.reunion>=12.5&&Math.abs(p.z-362)<10&&Math.abs(p.x)<62&&p.y<24)this.crossed=1
   if(this.step===7&&this.crossed&&(p.z<349||p.z>375)){
      this.set(8);this.epilogue=0
      this.say('听澜　卖藕粉的那条船还在吗？',3.15)
      this.say('你　在。船家现在看见我就把篷撑起来。',3.36,3.36)
      this.say('听澜　……你该不会还没学会停吧？',3.58,6.97)
      this.say('两碗藕粉　·　已解锁同行　Y',4.5,10.92)
   }
   if(this.epilogue>=0)this.epilogue+=dt
 }
}
