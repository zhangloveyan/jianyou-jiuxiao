import {walkSurfaces} from '../src/walkSurfaces'
import {Walk} from '../src/walk'
import {buildRealms} from '../src/realms'
import {gateScale,atGate,arrayAt,onArray,sanctuaries} from '../src/realms/layout'
import {makeWorld} from '../src/yunque/world'
import {verify} from './yunque/check'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Bone,SkinnedMesh,Vector3 as Point3} from 'three'
import {bindFlight} from '../src/posture'
import {bindHair} from '../src/hair'
import {WindFlight} from '../src/hairFlight'
import {SwordFlight} from '../src/swordFlight'
import {tinglan,tinglanTail} from '../src/tinglan'
import {fenxiao,fenxiaoTail} from '../src/fenxiao'
import {flightSwords} from '../src/swords'
import {streamers} from '../src/gauze'
import {guard} from '../src/hemClearance'
import {Raycaster,Mesh} from 'three'
import {strict as assert} from 'node:assert'
import {Journey,restore,emptySave,place,stone,tower} from '../src/story'
import {gateAt} from '../src/land'
import {daylight} from '../src/air'
import {env} from '../src/forms'
import {Scene,Group,PerspectiveCamera,InstancedMesh} from 'three'
import {Ritual,spellCues,openingTime} from '../src/ritual'
import {createFormation} from '../src/formation'
import {rider} from '../src/hero'
import {Pilot,flightPath} from '../src/flight'
import {V} from '../src/forms'
import {makeLand,rests,restNames,restStops,berth,resolve,labels} from '../src/land'
import {cloudWhale,flock} from '../src/skyfolk'
import {steerClear} from '../src/leviathan'
import {windAndWater} from '../src/wind'
import bank from '../src/audio-bank.json'
import {Soundscape} from '../src/sound'
import type {Effect} from '../src/audio'

const scene=new Scene()
makeLand(scene)
const sect=makeWorld(scene)
const inspection=verify(sect.meshes)
assert.deepEqual(inspection.problems,[])
console.log('PASS 栖云宗网格、巡览、穿门与仙宫通道', inspection.passages)
const realms=buildRealms(scene)
check(realms.sites.length===5,'神阙、法阵及四岛同处一个世界')
for(const site of realms.sites){
 const g=site.masonry.geometry, idx=g.index!
 check(site.kept>0&&site.kept%3===0&&site.kept<idx.count&&idx.array.every(i=>i<g.attributes.position.count)&&
  Object.values(g.attributes).every(a=>a.count===g.attributes.position.count&&a.array.every(Number.isFinite)),site.root.name+' 远近两档网格完整')
}
check(resolve(arrayAt.clone().add(V(0,.21,0)))&&onArray(arrayAt.clone().add(V(0,4,0)))&&!onArray(arrayAt.clone().add(V(0,80,0))),'阵台可承托、低空响应、高空无干扰')
for(const {at,name} of sanctuaries)check(resolve(at.clone().add(V(0,-8,0))),name+' 岛体阻挡')
const whale=cloudWhale(scene)
const clear=new Group()
clear.position.set(0,4000,0)
const free=(x:number,y:number,z:number,yaw=0)=>{
 const f=new Pilot()
 f.pos.set(x,y,z)
 f.yaw=f.dir.x=yaw
 f.pitch=f.dir.y=0
 f.speed=60
 return f
}
const held=new Set(['KeyW','ShiftLeft']),empty=new Set<string>()
function fly(f:Pilot,duration:number,keys=held,hz=30){
 for(let i=0;i<Math.round(hz*duration);i++)f.move(1/hz,keys,clear)
 return f
}
function check(ok:boolean,caseName:string){
 assert(ok,caseName)
 console.log('PASS',caseName)
}
{
 const clips=await Promise.all(Object.values(bank.files).map(file=>readFile('pages'+file)))
 check(clips.length===3&&clips.every(b=>b.length>0),'配乐、环境和动作声音文件齐备')
 for(const [type,rows] of [['loops',bank.loops],['events',bank.events]] as const){
   let previous=0
   for(const [name,[start,value]] of Object.entries(rows)){
     const end=type==='loops'?value:start+value
     assert(start>previous&&end>start,name+' 音频切点重叠或时长无效')
     previous=end
   }
 }
 check(Object.keys(bank.loops).length===8,'八个环境循环与单次音效均留有切点间隔')
 class CueLog extends Soundscape {
   log:Effect[]=[]
   protected play(id:Effect){assert(Object.hasOwn(bank.events,id));this.log.push(id)}
 }
 const s=new CueLog()
 s.launch();s.story('ask');s.story('reply');s.story('reply')
 check(s.log.join()==='draw,liftOff,jade,silver,silver','起剑与一问两答使用各自的录音')
 s.log=[]
 for(let i=0;i<12;i++)s.story('gong')
 s.story('home')
 check(s.log.filter(id=>id==='gong').length===12&&s.log[12]==='home','第十三声使用独立的归来铃声')
 s.log=[]
 s.footstep(false,0);s.footstep(true,10);s.footstep(false,5)
 check(s.log[0].startsWith('stone')&&s.log.slice(1).every(id=>id.startsWith('wood')),'御剑广场与两处木质落脚点的脚步分开')
 s.log=[]
 for(const [,id] of spellCues)s.spell(id)
 s.spell('change');s.spell('release')
 check(s.log.includes('gather')&&s.log.includes('arc')&&s.log.includes('change')&&s.log.includes('release'),'剑阵关键动作均命中独立音效')
}
{
 const cam=new PerspectiveCamera(58,16/9,.218,7500)
 for(const {root,masonry,distant,details,kept} of realms.sites.slice(1)){
   const view=(z:number)=>{
     cam.position.copy(root.position);cam.position.z+=z;cam.lookAt(root.position)
     realms.update(cam,1)
   }
   view(120)
   check(root.visible&&details.visible&&!distant?.visible&&masonry.geometry.drawRange.count===Infinity,root.name+' 近看纹饰与灵光')
   view(290)
   check(root.visible&&!details.visible&&masonry.geometry.drawRange.count===kept,root.name+' 中景共用索引')
   view(470)
   const g=distant!.geometry
   check(!root.visible&&distant!.visible&&g.index!.count<48000&&g.index!.array.every(i=>i<g.attributes.position.count)
     &&g.attributes.normal.array.every(Number.isFinite),root.name+' 远景合批与面数')
   view(344)
   check(distant!.visible&&!root.visible,root.name+' 缓冲区不反复切换')
   cam.rotateY(Math.PI);realms.update(cam,1)
   check(!root.visible&&!distant!.visible,root.name+' 移出视野跳过绘制')
 }
 const through=new Pilot();through.jump(6,0)
 let clearGate=true
 for(let j=0;j<600;j++){
   through.move(1/30,held,clear)
   if(through.lastImpact>0)clearGate=false
 }
 check(clearGate&&through.pos.z<gateAt.z-70,'从天门入口加速飞越平台并穿过门洞')
 const descend=new Pilot();descend.jump(15,0);fly(descend,11.34)
 check(onArray(descend.pos),'从法阵入口俯冲进入启阵范围')
}
{
 const near=whale.root.children[0] as Mesh,deck=whale.root.children[1] as Mesh
 const tris=()=>near.geometry.index!.count/3+deck.geometry.index!.count/3
 const cam=new PerspectiveCamera()
 const nearCost=tris()
 cam.position.set(0,0,460);whale.detail(cam)
 const farCost=tris()
 cam.position.z=400;whale.detail(cam)
 check(farCost<nearCost*.2&&tris()===farCost,'云鲸远景减面和切换缓冲')
 cam.position.z=340;whale.detail(cam)
 check(tris()===nearCost,'云鲸靠近恢复细节')
 const p=new Pilot(),q=new Journey({...emptySave(),step:3},()=>{},()=>{})
 p.jump(-1,74);whale.update(74,74)
 q.advance(.033,p,whale.root.position);q.respond()
 check(q.byWhale&&q.echo>=0,'地图跳到云鲸后可摇铃')
 const test=whale.root.localToWorld(V(5,1,-52))
 steerClear(test,whale.root)
 check(whale.root.worldToLocal(test).x>24,'鲸腹避让跟随游动方向')
 whale.anchor(V(446,506,-356),Math.PI*.5,true)
 let maxSpeed=0
 const prev=V()
 for(let i=1;i<=30*165;i++){
   prev.copy(whale.root.position)
   whale.update(74+i/30,74+i/30,1/30)
   maxSpeed=Math.max(maxSpeed,prev.distanceTo(whale.root.position)*30)
 }
 check(maxSpeed<68,'云鲸离开剧情停靠位后平滑回游，峰值 '+maxSpeed.toFixed(1)+' 米/秒')
 whale.release()
 const extra=new Scene(),river=flock(extra),subject=new Group()
 const [silver,gold,riders]=extra.children
 river(0,subject,undefined,cam)
 check(silver.visible&&!gold.visible&&!riders.visible,'日常只绘制单路剑流')
 q.clock=4
 river(4,subject,q,cam)
 check(gold.visible,'钟响时第二路剑流出现')
 q.clock=-1;q.portal=7
 river(10,subject,q,cam)
 check(!gold.visible,'天门回应后第二路剑流退场')
 const waterScene=new Scene(),water=windAndWater(waterScene)
 p.pos.set(0,1.1,350);p.speed=48
 for(let i=0;i<15;i++)water(p,i/30,1/30,0)
 check(waterScene.children[2].visible,'低飞重新唤醒水花')
 p.pos.y=300
 for(let i=0;i<80;i++)water(p,1+i/30,1/30,0)
 check(waterScene.children.every(o=>!o.visible),'高空停止水花与尾浪')
}
const tiers=sect.objects.filter((o):o is Mesh=>o instanceof Mesh&&o.name==='三叠云瀑')
const spray=sect.objects.filter(o=>o.name==='落水雾')
check(tiers.length===3&&spray.length===3,'三叠云瀑按落差合并，水流和飞沫各三批')
check(tiers.every(m=>{
 const g=m.geometry,attr=g.getAttribute('info'),p=g.getAttribute('position')
 const types=new Set(Array.from({length:attr.count},(_,i)=>attr.getX(i)))
 return attr.count===p.count&&types.has(1)&&types.has(2)&&p.array.every(Number.isFinite)&&
   !!g.index&&g.index.array.every(i=>i<p.count)
}),'三段水流保留主流、散沫与完整顶点属性')
check(resolve(V(-16,313,-158))&&resolve(V(-16,314,-158),.23,true),'天池岸石阻挡角色和跟随相机')
check(!resolve(V(0,317,-108))&&!resolve(V(125,201,336))&&!resolve(V(-397,548,-172)),'天池、三叠云瀑和仙宫预览视角保持畅通')
for(const hz of [14,60]){
 const f=free(0,9,433)
 fly(f,2.25,held,hz)
 check(f.pos.z<310&&!f.lastImpact,'贴江穿桥 @'+hz)
 const gate=free(gateAt.x,gateAt.y,gateAt.z+80)
 fly(gate,3,held,hz)
 check(gate.pos.z<gateAt.z-80,'正穿门 @'+hz)
 gate.dir.x=gate.yaw=Math.PI
 fly(gate,3,held,hz)
 check(gate.pos.z>gateAt.z+55,'逆穿门 @'+hz)
 const block=free(gateAt.x+135*gateScale,gateAt.y,gateAt.z+80)
 fly(block,2,held,hz)
 // The local half-depth of the pier is scaled with the arch.
 check(Math.abs(block.pos.z-(gateAt.z+28.5*gateScale+.75))<.35,'门柱防穿透 @'+hz)
 const skim=free(gateAt.x+114*gateScale,gateAt.y,gateAt.z+69,.23)
 fly(skim,2.5,held,hz)
 check(skim.pos.z<gateAt.z-40&&skim.pos.x<gateAt.x+135*gateScale,'斜擦门柱 @'+hz)
}
for(const [idx,spot] of [[0,0],[5,1],[7,2]]){
 const f=new Pilot()
 f.jump(idx,0);f.land()
 fly(f,10,empty)
 check(f.mode==='landed'&&f.pos.distanceTo(rests[spot])<1.1,'停靠 '+idx)
 f.land()
 fly(f,1,new Set(['KeyE']))
 check(f.mode==='free'&&f.pos.y>rests[spot].y+9,'重新起飞 '+idx)
}
check(rests.length===12&&restNames.length===12&&new Set(restStops).size===12&&restStops.every(i=>!!labels[i]),'地图十二处停靠点与观景入口对应')
{
 // Probe inside triangles, away from shared edges and building foundations.
 const down=new Raycaster(V(),V(0,-1,0),0,.2)
 for(const [x,z] of [[.73,.41],[-18.6,12.6],[27.1,-7.9],[49.7,2.4]]){
   down.ray.origin.copy(rests[2]).add(V(x,.1,z))
   const hits=down.intersectObjects(scene.children,false)
   assert.equal(hits.length,1,`避风台 (${x}, ${z}) 的地面层数`)
   assert(Math.abs(hits[0].point.y-rests[2].y)<1e-5)
 }
 console.log('PASS 避风台内外圈只有一层地面，标高和落脚点一致')
}
for(const [i,p] of rests.entries()){
 const f=new Pilot()
 f.approach(i)
 check(berth(f.pos)===i&&f.mode==='landing'&&!onArray(f.pos),'停靠路径 · '+restNames[i])
 fly(f,6,empty)
 check(f.mode==='landed'&&f.pos.distanceTo(p.clone().add(V(0,f.landingHeight,0)))<.001&&f.ground===1,'落地 · '+restNames[i])
 const cam=new PerspectiveCamera(58,16/9,.218,7500),rider=new Group()
 f.camera(cam,rider,1/30,6,false,5.65);cam.updateMatrixWorld()
 const toes=rider.position.clone().project(cam),crown=rider.position.clone().add(V(0,1.96,0)).project(cam)
 check(cam.position.distanceTo(rider.position)>3.3&&Math.max(Math.abs(toes.y),Math.abs(crown.y))<.96,'停靠默认镜头全身入画 · '+restNames[i])
 const at=f.pos.clone()
 fly(f,2,new Set(['KeyW']))
 check(f.motor.steps>=3&&f.pos.distanceTo(at)>1.3,'D 起步 · '+restNames[i])
 fly(f,1.2,empty)
 const planted=f.pos.clone(),heading=f.motor.root.a
 f.turn(.8,0);fly(f,.7,empty)
 check(f.motor.idle&&f.pos.distanceTo(planted)<1e-6&&f.motor.root.a===heading,'停步环顾不滑脚 · '+restNames[i])
 f.land();fly(f,1,new Set(['KeyE']))
 check(f.mode==='free'&&f.pos.y>at.y+7&&f.ground===0,'起剑 · '+restNames[i])
}
{
 const f=new Pilot()
 f.approach(0);fly(f,6,held)
 check(f.walking&&f.motor.steps>0&&f.ground===1,'下降时按住前进，站稳后再迈步')
 f.approach(5);fly(f,.4,held);f.land()
 check(f.mode==='free'&&f.ground===0&&!f.motor.steps,'取消停靠会清除上次步态')
 f.approach(7);fly(f,26,held)
 check(f.walking&&onArray(f.pos)&&f.land()==='起剑','步入法阵后仍能起剑')
}
// Exercise the same per-foot planner as gameplay, including diagonal
// approaches to corners and reversing away from a held boundary.
for(const hz of [14,30,60]){
 let runs=0
 for(let id=0;id<rests.length;id++){
   const surface=walkSurfaces[id]
   for(let k=0;k<8;k++){
     const f=new Pilot(),caseName=restNames[id]+' / '+k+' / '+hz
     f.approach(id);fly(f,5,empty,hz)
     const dir=new Set<string>(['ShiftLeft'])
     const x=Math.round(Math.sin(k*Math.PI/4)),z=Math.round(Math.cos(k*Math.PI/4))
     if(x)dir.add(x>0?'KeyD':'KeyA')
     if(z)dir.add(z>0?'KeyW':'KeyS')
     const m=f.motor
     for(let j=0;j<hz*(id===7?310:110)&&!m.blocked;j++){
       f.move(1/hz,dir,clear)
       // The 75 cm margin is factored into the map. Check both boot tracks
       // and the pelvis against a 20 cm neighbourhood of the inset region.
       const p=m.root
       assert(surface.inside(p.x,p.z)||surface.inside(p.x+.2,p.z)||surface.inside(p.x-.2,p.z)||
         surface.inside(p.x,p.z-.2)||surface.inside(p.x,p.z+.2),'路径越界 '+caseName)
       for(const foot of m.feet)assert(Math.hypot(foot.x-p.x,foot.z-p.z)<.49,'跨步过长 '+caseName)
     }
     const contact=f.pos.clone(),n=m.steps
     assert(m.blocked&&surface.inside(m.root.x,m.root.z),'边界收步 '+caseName+' '+[m.root.x,m.root.z,m.steps])
     fly(f,1.5,dir,hz)
     assert(f.pos.equals(contact)&&f.speed===0&&m.steps===n,'撞边抖动 '+caseName)
     const probe=contact.clone()
     resolve(probe)
     assert(probe.distanceTo(contact)<.1,'起剑碰撞 '+caseName+' '+probe.distanceTo(contact))
     const reverse=new Set([...dir].map(c=>({KeyS:'KeyW',KeyW:'KeyS',KeyA:'KeyD',KeyD:'KeyA'}[c]??c)))
     fly(f,3.6,reverse,hz);fly(f,1.2,empty,hz)
     assert(m.idle&&contact.distanceTo(f.pos)>.1,'离开边界 '+caseName+' '+[m.root.x,m.root.z,m.steps])
     runs++
   }
 }
 check(runs===96,'十二处正向、反向及斜向快走、边界收步、回转 '+hz+' Hz')
}
for(const fps of [24,30,60]){
 const f=free(-740,900,427);f.speed=0
 const p=f.pos.clone()
 fly(f,1,new Set(['Space','ShiftLeft']),fps)
 check(f.pos.equals(p),'空格和单按加速不误飞 '+fps)
 f.level=true;f.dir.y=f.pitch=.54
 fly(f,1,new Set(['KeyW']),fps)
 check(f.pos.z<p.z-8&&Math.abs(f.pos.y-p.y)<.001,'平飞模式抬头保持高度 '+fps)
 fly(f,1,new Set(['KeyQ']),fps)
 check(f.pos.y<p.y-7,'Q 下降 '+fps)
 fly(f,1.5,new Set(['KeyE']),fps)
 check(f.pos.y>p.y,'E 升高 '+fps)
 const z=f.pos.z
 fly(f,2,new Set(['KeyS']),fps)
 check(f.pos.z>z+2&&f.backwards>2,'长按 S 先制动再倒飞 '+fps)
 for(let j=0;j<fps*3;j++)f.move(1/fps,new Set(['KeyS']),clear,true)
 check(f.backwards===0,'水面剧情悬停禁止倒飞 '+fps)
}
const brake=free(0,89,427)
fly(brake,2,new Set(['KeyS']))
check(brake.speed===0&&brake.pos.z>417,'疾飞后刹停')
const take=new Pilot()
take.tour()
fly(take,6,empty)
const at=take.pos.clone()
take.move(.016,new Set(['KeyW']),clear)
check(take.mode==='free'&&take.speed>=19&&at.distanceTo(take.pos)<1,'云游中手动接管')
for(let j=-1;j<labels.length;j++){
 const f=new Pilot()
 f.jump(j,74)
 const p=f.pos.clone()
 f.tour();fly(f,50,empty)
 check(f.mode==='tour'&&f.pos.distanceTo(p)>160,'地标转入航线 '+j)
}
const cave=free(-211,92,-14,-Math.PI*.5)
cave.pos.x=-75
fly(cave,3.5)
check(cave.pos.x< -275,'洞天向西穿出')
cave.dir.x=cave.yaw=Math.PI*.5
fly(cave,3.5)
check(cave.pos.x> -85,'洞天向东穿回')
for(const hz of [20,60]){
 const p=new Pilot();p.tour()
 let cycles=0,collisions=0,maxStep=0,minDist=10000
 const duration=Math.ceil(2*flightPath.getLength()/20)+10
 for(let i=0;i<hz*duration;i++){
    const t=i/hz,prev=p.pos.clone(),u=p.path
    whale.update(t,t)
    p.move(1/hz,empty,whale.root)
    if(p.path<u)cycles++
    if(p.lastImpact>0)collisions++
    maxStep=Math.max(maxStep,p.pos.distanceTo(prev))
    minDist=Math.min(minDist,p.pos.distanceTo(whale.root.position))
 }
 console.log({hz,cycles,collisions,maxStep,minDist,length:flightPath.getLength()})
 check(cycles===2&&collisions===0&&maxStep<21/hz,'连续两圈无阻挡 @'+hz)
}

const cues:string[]=[]
const spell=new Ritual(cue=>cues.push(cue)),pilot=new Pilot()
const testScene=new Scene(),swarm=createFormation(testScene),player=rider(testScene)
const eye=new PerspectiveCamera(58,1.6,.218,7500)
function draw(t:number,style=0){
 pilot.camera(eye,player.root,1/60,t,false,5.65,spell)
 player.update(t,style,pilot.speed/60,pilot.bank,spell)
 swarm.update(spell,player.root,eye,player.tip(),t)
}
const sets=swarm.root.children.filter(o=>o instanceof InstancedMesh) as InstancedMesh[]
const positions=()=>sets.flatMap(mesh=>Array.from(mesh.instanceMatrix.array))
pilot.tour()
spell.showcase(pilot)
const where=pilot.pos.clone()
spell.advance(1.45,0)
check(spell.camera===1&&spell.raise===1&&spell.stage==='answer'&&pilot.mode==='free','展示从悬停起手')
const elapsed=spell.age
for(let i=0;i<32;i++)spell.advance(0,30)
check(spell.age===elapsed&&spell.follow===0&&cues.length===3,'暂停冻结剑势与声音触发点')
spell.advance(3.1,0)
draw(spell.age)
const heldBlades=positions()
check(heldBlades.length===405*16&&heldBlades.every(Number.isFinite),'三柄近剑与远阵共 405 个有效变换')
spell.advance(.43,0)
draw(spell.age)
const positionsAtRest=positions()
check(spell.freeze===1&&spell.raise===0&&heldBlades.every((v,i)=>v===positionsAtRest[i]),'收势后每柄飞剑同时静止')
spell.advance(1.22,0)
check(spell.glance===1&&spell.lens().point.x<-.5,'回望左侧空位')
for(let style=0;style<3;style++){
 draw(spell.age,style)
 const tip=player.tip()
 check(tip.toArray().every(Number.isFinite)&&tip.distanceTo(pilot.pos)<2,'衣装手部跟踪 '+(style+1))
}
spell.advance(openingTime-spell.age+.01,0)
check(spell.camera===0&&spell.active&&where.equals(pilot.pos)&&spell.glance===0,'镜头交还后原地悬停')
check(cues.join()===spellCues.map(c=>c[1]).join(),'跨帧时音符仍按顺序触发一次')
spell.clear()
spell.summon(true)
spell.advance(2.87,0)
spell.interrupt()
const before=pilot.pos.clone()
fly(pilot,1,new Set(['KeyW']))
spell.advance(1,pilot.speed)
check(spell.active&&spell.camera===0&&spell.follow>.9&&before.distanceTo(pilot.pos)>10,'接管后继续御剑前行')
spell.advance(3,20)
draw(7)
const first=positions()
spell.change();spell.advance(2,20);draw(7)
const second=positions()
spell.change();spell.advance(2,20);draw(7)
const third=positions()
const moved=(a:number[],b:number[])=>a.some((v,i)=>Math.abs(b[i]-v)>4)
check(moved(first,second)&&moved(second,third)&&spell.name==='游龙','飞行中变阵改变队列')
spell.change()
check(spell.name==='归潮'&&Math.abs(spell.weights.reduce((a,b)=>a+b,0)-1)<.00001,'阵型闭环且混合权重归一')
spell.release();spell.advance(.19,20)
const age=spell.age
spell.summon(false);spell.advance(.4,20)
check(spell.age>age&&spell.withdrawing===0&&spell.camera===0,'收剑中再召不重播镜头')
spell.release();spell.advance(1.1,0);draw(12)
check(!spell.present&&!swarm.root.visible&&spell.stage==='idle'&&spell.age===0,'收剑完成后不残留')
spell.summon(false)
spell.advance(6.5,30)
check(spell.camera===0&&cues.filter(c=>c==='bell').length===1,'随行模式不强行转镜或重复回望铃音')
spell.clear()
check(!spell.present&&spell.follow===0&&spell.camera===0&&spell.opacity===0,'跳转或重置清空剑阵')

function tide(seed=emptySave(),hz=30){
 let raw=''
 const heard:string[]=[],p=new Pilot(),q=new Journey(seed,s=>{raw=JSON.stringify(s)},c=>heard.push(c))
 const clock=(seconds:number,keys=empty)=>{
    for(let i=0;i<Math.round(seconds*hz);i++){
       if(!q.steer(p,1/hz))p.move(1/hz,keys,clear,q.holdStill)
       q.advance(1/hz,p,clear.position)
    }
 }
 return {q,p,clock,heard,save:()=>restore(raw)}
}
check(restore('bad').step===0&&!restore('null').partner,'损坏存档回到开头')
for(const hz of [14,60]){
 const {p,q,clock,heard,save}=tide(emptySave(),hz)
 q.take(p,clear);clock(6.8)
 check(q.water&&q.step===1&&p.pos.y<2&&q.reveal>.97,'贴江双影 @'+hz)
 check(heard.join()==='ask,reply,reply','桥下铃声一问两答 @'+hz)
 q.take(p,clear);clock(10.91)
 check(q.east&&p.speed<1&&q.step===2,'穿云抵达东台 @'+hz)
 q.summon();check(save().clue,'召剑发现空位 @'+hz)
 q.respond();clock(7.1)
 const count=q.lamps
 for(let i=0;i<54;i++)q.advance(0,p,clear.position)
 check(count===q.lamps&&count===5,'暂停冻结钟声 @'+hz)
 q.respond();clock(11)
 check(q.step===3&&q.lamps===12&&heard.filter(c=>c==='gong').length===12,'十二灯和渡钟一一对应 @'+hz)
 const other=tide(save(),hz)
 check(other.q.step===3&&other.q.lamps===12,'读档保留渡灯 @'+hz)
 const mockWhale=new Group();mockWhale.position.set(446,506,-356)
 q.take(p,mockWhale);q.advance(.24,p,mockWhale.position);q.respond();clock(1.37)
 check(q.step===4&&q.replies===1&&heard.filter(c=>c==='reply').length===4,'第一次答铃即可继续 @'+hz)
 q.advance(.01,p,mockWhale.position);q.respond();clock(1.5);q.advance(.01,p,mockWhale.position);q.respond();clock(1.5)
 check(q.lastLine.includes('小师妹'),'第三次摇铃回应 @'+hz)
 q.take(p,clear);clock(12)
 check(q.step===5&&p.pos.distanceTo(stone)<60,'穿过雷云见旧事 @'+hz)
 q.take(p,clear);clock(9.4)
 check(q.step===6&&q.crossedGate&&p.pos.z<gateAt.z,'方门亮起后逆行空剑归来 @'+hz)
 q.take(p,clear);clock(5.4);clock(1.83,new Set(['KeyS']))
 check(q.still>0&&q.step===6,'桥下悬停开始 @'+hz)
 clock(.35,held)
 check(q.still===0&&q.broken>0&&q.step===6,'加速打碎水门可重试 @'+hz)
 clock(4.1,new Set(['KeyS']));clock(14.5)
 check(q.step===7&&q.partner&&heard.filter(a=>a==='home').length===1,'重逢后铜铃只响一次 @'+hz)
 clock(4,new Set(['KeyW']))
 check(q.step===8&&save().partner&&save().unlocked,'一起穿桥解锁同行 @'+hz)
 q.toggle();check(!save().partner&&save().unlocked,'独自飞行不丢解锁 @'+hz)
 q.replay();check(save().step===0&&save().unlocked&&q.reunion<0&&q.lamps===0,'重温保留同行资格 @'+hz)
}
const skipped=tide()
place(skipped.p,V(206,360,-128),tower)
skipped.clock(.24);skipped.q.respond();skipped.clock(19)
check(skipped.q.step===3,'错过水面依然能从钟楼继续')
const fast=tide({...emptySave(),step:5},14)
place(fast.p,atGate(0,0,32),gateAt);fast.clock(6.28,held)
check(fast.q.step===6&&fast.p.pos.z<gateAt.z-10,'高速穿门依然记住回应')
const stopRide=tide()
stopRide.q.take(stopRide.p,clear);stopRide.clock(.82);stopRide.q.cancel()
const old=stopRide.p.pos.clone();stopRide.clock(1.74,new Set(['KeyS']))
check(!stopRide.q.ride&&stopRide.p.pos.distanceTo(old)<8,'循迹随时接管')
daylight(42,'day',0,1);check(env.night.value===0,'固定白昼优先')
daylight(0,'flow',1,.94,true);check(env.night.value===.94&&env.flash.value===0,'归桥入夜且可减弱闪光')

const returning=tide({...emptySave(),unlocked:true,step:8})
returning.q.replay();returning.q.toggle()
check(returning.q.step===0&&returning.q.partner,'重温期间可以再次邀请师姐')

for(const step of [0,1,4,5,6]){
 const {p,q}=tide({...emptySave(),step})
 q.take(p,clear)
 let peak=0
 while(q.ride){
    const here=p.pos.clone()
    q.steer(p,1/60)
    peak=Math.max(peak,here.distanceTo(p.pos)*60)
 }
 check(peak<=60.1,'循迹路径无瞬移且速度不超过每秒 60 米 '+step)
}

// Load the live flight model, including both of the selectable hairstyles.
// Node has no bitmap decoder. Check embedded PNG headers here, then use the
// browser run to verify the decoded textures and lighting on the actual rider.
Object.assign(globalThis,{self:globalThis,createImageBitmap:async(blob:Blob)=>{
 const header=Buffer.from(await blob.slice(0,24).arrayBuffer())
 assert.equal(header.readUInt32BE(0),0x89504e47)
 return {width:header.readUInt32BE(16),height:header.readUInt32BE(20)}
}})
const bin=await readFile('pages/qinglan-c.glb')
const model=await new GLTFLoader().parseAsync(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),'')
const required=['C_Hair','C_Veil','C_BrocadeFront','C_BrocadeBack','C_SkinFront','C_Moonlight','C_Eyes','C_Temple']
for(const id of required){
 const m=model.scene.getObjectByName(id)
 check(m instanceof SkinnedMesh&&!!m.geometry.attributes.uv&&!!m.geometry.attributes.skinWeight&&m.skeleton.bones.length>=60&&!!(m.material as any).map?.image?.width,'青岚蒙皮与材质 '+id)
}
const joints=['Balance','Spine','Neck','PalmTip','Over5','Ribbon5','Apron5','HemC5','HemR5','HemL5']
check(joints.every(id=>!!model.scene.getObjectByName(id)),'青岚飞行和召剑挂点')
// Run two reversals, a dive and a hard stop on the actual exported character.
const rig=new Map<string,Bone>()
model.scene.traverse(b=>{if(b instanceof Bone)rig.set(b.name,b)})
for(const hz of [24,30,60]){
 const animate=bindFlight(rig)
 let error=0,low=1,stand=0,leanL=0,leanR=0,wobble=0
 const pos=(key:string)=>rig.get(key)!.getWorldPosition(new Point3())
 for(let i=0;i<6*hz;i++){
  const t=i/hz,turn=t<1?0:t<2?-.74:t<3?.74:t<4?-.5:0
  animate(t,t<1||t>=4?0:t<3?.33:1,turn,undefined,t>=4&&t<4.5?.86:0,t<4?-.45:0)
  model.scene.updateMatrixWorld()
  for(const sign of [-1,1]){
   const id=sign===1?'Ankle1':'AnkleL1'
   error=Math.max(error,pos(id).distanceTo(new Point3(sign*.034,.014+107.99/753,-sign*.226)))
   wobble=Math.max(wobble,1-new Point3(0,1,0).transformDirection(rig.get(id)!.matrixWorld).y)
  }
  const waist=pos('Balance'),lean=pos('Neck').x-waist.x
  if(t<1)stand=waist.y
  if(t<3)low=Math.min(low,waist.y)
  if(t<2)leanL=Math.min(leanL,lean)
  if(t>=2&&t<3)leanR=Math.max(leanR,lean)
 }
 check(error<.0001&&wobble<.00001,'青岚双脚固定在剑面 '+hz+' Hz, 最大脚踝偏移 '+(error*1000).toFixed(3)+' mm')
 check(stand-low>.09&&leanL<-.09&&leanR>.09,'青岚双向压弯、下沉与回正 '+hz+' Hz')
 const motor=new Walk()
 let errorD=0,raise=0
 for(let frame=0;frame<hz*3;frame++){
    motor.advance(1/hz,frame<hz*2?{angle:0,brisk:false}:null)
    animate(6+frame/hz,.017*motor.flow,.072*motor.turn,undefined,0,0,{ground:1,motor})
    model.scene.updateMatrixWorld()
    motor.feet.forEach((foot,i)=>{
       const ankle=pos(i?'Ankle1':'AnkleL1')
       errorD=Math.max(errorD,ankle.distanceTo(new Point3(foot.x-motor.root.x,foot.y,foot.z-motor.root.z)))
       raise=Math.max(raise,ankle.y-.145)
    })
 }
 check(motor.idle&&errorD<.001&&raise>.035,'D 靴跟和脚掌解算误差 '+(errorD*1000).toFixed(3)+' mm，踝部抬高 '+(raise*100).toFixed(1)+' cm @'+hz)
}
const find=(id:string)=>model.scene.getObjectByName(id) as SkinnedMesh
const locked=['C_Moonlight','C_Temple','C_Eyes','C_SkinFront','C_BrocadeFront','C_BrocadeBack'].map(find)
const originals=locked.map(o=>[o.geometry,o.material])
const hair=bindHair(model.scene,rig,true),c2=find('C2'),c3=find('C3')
check(c3.visible&&!c2.visible&&c3.skeleton.bones.length===78&&c2.skeleton.bones.length===33,'默认半束半披及两套独立发型骨骼')
for(const m of [c2,c3]){
  const a=m.geometry.attributes
  for(const id of ['skinIndex','skinWeight','along','layer','coord','normal','position'])assert(a[id].array.every(Number.isFinite))
  for(let i=0;i<a.position.count;i++){
    let sum=0
    for(let j=0;j<4;j++){
      assert(a.skinIndex.getComponent(i,j)<m.skeleton.bones.length)
      sum+=a.skinWeight.getComponent(i,j)
    }
    assert(Math.abs(sum-1)<.00002)
  }
}
for(const hz of [24,30,60]){
  const pilot=new Pilot(),trial=new WindFlight(pilot),subject=new Group(),pose=bindFlight(rig)
  const lens=new PerspectiveCamera(58,16/9,.218,7500)
  const head=rig.get('Neck')!,dt=1/hz
  let left=false,right=false,stops=0,braking=false,lift=0
  for(let i=0;i<hz*19;i++){
    const t=i/hz
    trial.advance(pilot,dt)
    pilot.move(dt,trial.keys,clear);pilot.camera(lens,subject,dt,t,false,5.65)
    if(pilot.bank>.48)right=true
    if(pilot.bank<-.48)left=true
    if(pilot.brake>.6&&!braking)stops++
    braking=pilot.brake>.6
    pose(t,pilot.airflow,pilot.bank,undefined,pilot.brake,pilot.dir.y)
    const which=t>9&&t<13?'C2':'C3'
    hair.select(which);hair.update(t,pilot.airflow,pilot.bank,pilot.brake,pilot.dir.y)
    assert(c2.visible===(which==='C2')&&c3.visible===(which==='C3'))
    model.scene.updateMatrixWorld()
    const tip=find(which).skeleton.bones[8]
    lift=Math.max(lift,Math.abs(tip.getWorldPosition(V()).z-head.getWorldPosition(V()).z))
    trial.frame(pilot,lens,subject,head.getWorldPosition(V()))
    assert(lens.position.toArray().every(Number.isFinite)&&!pilot.lastImpact)
    assert(locked.every((obj,i)=>obj.geometry===originals[i][0]&&obj.material===originals[i][1]))
    if(i===hz*4){
      const snapshot=c3.skeleton.bones.map(b=>b.quaternion.clone())
      hair.update(t,pilot.airflow,pilot.bank,pilot.brake,pilot.dir.y)
      assert(c3.skeleton.bones.every((b,j)=>snapshot[j].equals(b.quaternion)))
    }
  }
  check(lift>.40&&left&&right&&stops===2&&pilot.speed===0,'山门实飞、反向压弯、两次急停、途中换发和暂停 '+hz+' Hz')
}
// Test the three framing anchors without relying on the developer's desktop size.
const show=new Pilot(), subject=new Group()
show.jump(3,0)
show.dir.x=show.yaw=-2.285
show.dir.y=show.pitch=.02
show.inspect(1,true)
const atRest=show.pos.clone()
for(const aspect of [16/9,4/3,1,.75]){
 const view=new PerspectiveCamera(58,aspect,.218,7500)
 show.camera(view,subject,1/30,0,false,5.65)
 view.updateMatrixWorld();subject.updateMatrixWorld()
 const points=[V(0,1.83,0),V(0,-.013,-1.494),V(0,-.013,tinglanTail)]
 check(points.every(point=>{
  const p=subject.localToWorld(point).project(view)
  return Math.abs(p.x)<.98&&Math.abs(p.y)<.98&&Math.abs(p.z)<1
 }),'青岚全身含发冠、剑尖与剑柄入镜 '+aspect.toFixed(2))
}
const initialYaw=show.yaw
show.turn(-1.11,.16);fly(show,.55,empty)
check(show.pos.distanceTo(atRest)<.001&&show.yaw===initialYaw&&show.lookYaw<1.5,'环看青岚时不改变飞行方向')
show.inspect(2,true)
const portraitView=new PerspectiveCamera(58,16/9,.218,7500)
const portraitPoint=show.pos.clone().add(V(.03,1.55,-.15))
show.camera(portraitView,subject,1/30,0,false,5.65,undefined,()=>portraitPoint)
portraitView.updateMatrixWorld()
const facePos=portraitPoint.clone().project(portraitView)
check(Math.abs(facePos.x)+Math.abs(facePos.y)<.001&&portraitView.fov===24.5,'青岚近景对准头部挂点')
show.jump(0,0)
check(!show.review&&!show.orbit&&show.lookYaw===0,'移动到地标时退出人物镜头')
const peakPilot=new Pilot()
peakPilot.jump(3,0);peakPilot.mountain()
let impact=false,highest=0
for(let i=0;i<30*26;i++){
 peakPilot.move(1/30,empty,clear)
 highest=Math.max(highest,peakPilot.pos.y)
 if(peakPilot.lastImpact>0)impact=true
}
check(!impact&&highest>345&&peakPilot.mode==='tour','破云至山门航段无碰撞')
fly(peakPilot,2,new Set(['KeyS']))
check(peakPilot.mode==='free'&&peakPilot.speed===0,'山门前刹停接管')
// Test the actual boot contact vertices against both meshes.
const swordSet=[tinglan(true),fenxiao(true)],clearCloth=guard(model.scene,rig)
const ribbons=streamers(rig.get('Balance')!,rig)
const driver=new Pilot(),route=new SwordFlight(driver),pose=bindFlight(rig)
const lens=new PerspectiveCamera(58,16/9,.218,7500),holder=new Group()
const silk:Mesh[]=[]
model.scene.traverse(o=>{if(o instanceof Mesh&&o.name.startsWith('腰后轻纱'))silk.push(o)})
assert.equal(silk.length,2)
assert(silk.every(m=>!m.visible))
ribbons.show(true)
const step=1/30,point=V()
let altitude=Infinity
for(let i=0;i<=546;i++){
  const t=i*step
  route.advance(driver,step);driver.move(step,route.keys,clear)
  driver.camera(lens,holder,step,t,false,5.65)
  route.frame(driver,lens,holder)
  const {air,dt}=pose(t,driver.airflow,driver.bank,undefined,driver.brake,driver.dir.y)
  clearCloth();ribbons.update(t,dt,air)
  model.scene.updateMatrixWorld()
  for(const m of silk){
    const p=m.geometry.attributes.position
    for(let j=0;j<p.count;j++){
      point.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld)
      assert(Number.isFinite(point.lengthSq()))
      if(Math.abs(point.x)<.32)altitude=Math.min(altitude,point.y)
    }
  }
  assert(lens.position.toArray().every(Number.isFinite))
  if(!i){
    lens.updateMatrixWorld();holder.updateMatrixWorld()
    for(const z of [-1.494,-1.528,tinglanTail,fenxiaoTail]){
      const p=holder.localToWorld(V(0,-.013,z)).project(lens)
      assert(Math.abs(p.x)<.98&&Math.abs(p.y)<.98)
    }
  }
}
check(altitude>.115&&silk.every(m=>m.visible),'双剑试飞 547 帧，青纱末端与剑面保持间距')
ribbons.show(false)
assert(silk.every(m=>!m.visible))
const contact:Point3[]=[]
model.scene.traverse(m=>{
 if(!(m instanceof SkinnedMesh)||!m.name.startsWith('C_'))return
 const {skinIndex}=m.geometry.attributes
 for(let i=0;i<skinIndex.count;i++){
   if(!m.skeleton.bones[skinIndex.getX(i)].name.startsWith('Ankle'))continue
   m.getVertexPosition(i,point)
   if(point.y<.0143)contact.push(point.clone())
 }
})
assert(contact.some(p=>p.z>.26)&&contact.some(p=>p.z<-.31))
const ray=new Raycaster(V(),V(0,-1,0))
for(const blade of swordSet)for(const close of [false,true]){
  blade.detail(close)
  const geo=blade.mesh.geometry
  assert(geo.index!.count/3<(close?65000:20000))
  for(const k of ['position','normal','uv','finish'])assert(geo.attributes[k].array.every(Number.isFinite))
  let gap=0
  for(const p of contact){
    ray.ray.origin.set(p.x,1,p.z)
    const hit=ray.intersectObject(blade.mesh)[0]
    assert(hit)
    gap=Math.max(gap,Math.abs(hit.point.y-p.y))
  }
  assert(geo.boundingBox!.max.y<.09&&geo.boundingBox!.min.x>-.32&&geo.boundingBox!.max.x<.32)
  check(gap<.001,blade.mesh.name+(close?'近景':'跟随')+'，'+contact.length+' 个靴底接触点与剑面高度差最大 '+(gap*1000).toFixed(2)+' mm')
}
const mount=new Group(),loadout=flightSwords(mount)
assert.equal(tinglanTail,fenxiaoTail)
for(let i=0;i<100;i++){
 const id=i%2?'fenxiao':'tinglan'
 loadout.select(id);loadout.update(1-i/100,true);loadout.detail(i%4<2)
 const visible=mount.children.filter(m=>m.visible)
 assert.equal(visible.length,1)
 assert.equal(visible[0].name,i%2?'焚霄':'听澜')
}
check(mount.children.length===2,'切换一百次，剑尾锚点相同，恰好显示一把剑')
// These two projections cover the widest view and the tightest turn.
let farthest=0
for(const aspect of [16/9,21/9]){
 const p=new Pilot(),flight=new SwordFlight(p),cam=new PerspectiveCamera(58,aspect,.218,7500)
 const root=new Group()
 const ends=[V(0,-.013,-1.528),V(0,-.013,fenxiaoTail)]
 for(let i=0;i<540;i++){
   const dt=i?1/30:.016
   flight.advance(p,dt);p.move(dt,flight.keys,clear)
   p.camera(cam,root,dt,flight.age,false,5.65)
   flight.frame(p,cam,root)
   root.updateMatrixWorld();cam.updateMatrixWorld()
   for(const anchor of ends){
     const {x,y,z}=root.localToWorld(anchor.clone()).project(cam)
     assert(z>0&&z<1)
     farthest=Math.max(farthest,Math.abs(x),Math.abs(y))
   }
 }
}
check(farthest<.97,'16∶9 与 21∶9 单剑近景，剑尖和剑首的参考点全程在画面内')
console.log('Tour length, metres',flightPath.getLength().toFixed(1))
