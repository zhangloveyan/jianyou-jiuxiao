import {gallery} from './gallery'
import {buildRealms} from './realms'
import {gateAt,gateScale,realmStops,onArray} from './realms/layout'
import {steerClear} from './leviathan'
import {cloudSea} from './cloudSea'
import {loadQinglan} from './qinglan'
import type {Hairstyle} from './hair'
import {WindFlight} from './hairFlight'
import {SwordFlight} from './swordFlight'
import {wake} from './wake'
import {swordNames,isSword,type SwordId} from './swords'
import {startOpening,advance,checkpoint,finishOpening,failOpening} from './opening'
import {threshold,weather} from './aurora'
import * as T from 'three'
import {air,Clouds,daylight} from './air'
import {makeLand,labels,berth,restNames} from './land'
import {makeWorld} from './yunque/world'
import {V,env,bakeSun,damp,clamp,sin,cos,smooth} from './forms'
import {rider} from './hero'
import {Pilot} from './flight'
import {cloudWhale,flock,comet,skyJunk} from './skyfolk'
import {buildUi,$,chart,mapUpdate,panel,updateHud,notify,icon,storyHud,book,options} from './ui'
import {Soundscape} from './sound'
import {Ritual,movementKeys} from './ritual'
import {createFormation} from './formation'
import {portraitPass} from './focus'
import {Journey,restore,saveKey,emptySave,place} from './story'
import {companion} from './companion'
import {windAndWater} from './wind'
import {beacons} from './beacons'

const canvas=$<HTMLCanvasElement>('flight')
const key='jianyou.settings.v1'
const query=new URLSearchParams(location.search)
const dockEntry=restNames.findIndex((_,i)=>query.get('dock')===String(i))
const destination=dockEntry>=0?'walk':query.get('peak')==='swords'?null:query.get('peak')
const realmStop=realmStops.get(destination??'')
const scenicEntry=realmStop!==undefined||['realms','whale','river','walk'].includes(destination??'')
const requestedSword=query.get('sword')
const legacy=!!destination&&requestedSword==='original'
const opt={style:0,mode:'free',invert:false,musicLevel:.64,airLevel:.65,actionLevel:.72,sword:'tinglan' as SwordId,hair:'C3' as Hairstyle,gauze:false,clock:'flow',quality:1,limit:30,zoom:5.65,sensitivity:1,effects:true,music:true,fps:false,mute:false,calm:false,words:true}
try{Object.assign(opt,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
if(![0,1,2,3].includes(opt.style))opt.style=0
if(opt.mode!=='level')opt.mode='free'
// Respect mute preferences from before the three volume controls were introduced.
if(opt.music===false)opt.musicLevel=0
if(opt.effects===false)opt.airLevel=opt.actionLevel=0
opt.music=opt.effects=true
if(![0,1,2].includes(opt.quality))opt.quality=1
if(!Number.isFinite(opt.zoom)||opt.zoom<3.3||opt.zoom>12)opt.zoom=5.65
if(!Number.isFinite(opt.sensitivity)||opt.sensitivity<.35||opt.sensitivity>2)opt.sensitivity=1
for(const field of ['musicLevel','airLevel','actionLevel'] as const)opt[field]=clamp(Number.isFinite(opt[field])?opt[field]:.65)
if(!isSword(opt.sword))opt.sword='tinglan'
if(isSword(destination))opt.sword=destination
if(destination&&isSword(requestedSword))opt.sword=requestedSword

const requestedHair=query.get('hair')
if(destination&&(requestedHair==='C2'||requestedHair==='C3'))opt.hair=requestedHair
if(opt.hair!=='C2')opt.hair='C3'
if(destination&&query.has('gauze'))opt.gauze=query.get('gauze')==='on'
if(![24,30,60].includes(opt.limit))opt.limit=30
async function setup(){
 await startOpening()
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,innerWidth/innerHeight,.218,7500)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'default'})
 const pilot=new Pilot(),sounds=new Soundscape(),keys=new Set<string>()
 let trial:WindFlight|undefined
 let elapsed=0,visual=0,started=false,open='',down=false,hide=false,tip=0,noticeAt=0
 let lastUpdate=0,hudTime=0,frames=0,measure=0,qualityFactor=1,clicked=false,expectedLockLoss=0
 let frameRate=0,tab=0,nested=false,viewing=false,fromSettings=false,pan=false
 let studio:ReturnType<typeof gallery>|undefined
 let returnFocus:HTMLElement|null=null
 const sliders=['zoom','sensitivity','musicLevel','airLevel','actionLevel'] as const
 const checks=['mute','fps','calm','words','invert'] as const
 // Advancing a paused scene by dt=0 still submits a full frame. Stop scheduling
 // entirely until a menu edit, resize, resume or restored graphics context.
 let scheduled=0,deadline=0,force=true,running=false,lastInput=0,targetHz=0
 // Sleep between idle frames instead of polling at the display's refresh rate.
 // Controls invalidate a pending nap and get the very next animation frame.
 let wakeTimer=0
 function requestDraw(){
   if(running&&!scheduled&&!document.hidden)scheduled=requestAnimationFrame(tick)
 }
 function wakeInput(){
   lastInput=performance.now()
   if(wakeTimer){clearTimeout(wakeTimer);wakeTimer=0;requestDraw()}
 }
 function refresh(){
   force=true;wakeInput();requestDraw()
 }
 function scheduleIdle(){
   wakeTimer=0;requestDraw()
 }
 function tick(stamp:number){
   scheduled=0
   if(document.hidden||(open&&!force))return
   // Auto-repeat and a held key against a rail must not pin the scene at
   // full rate. A release still gets full-rate frames until both feet settle.
   const driving=pilot.walking?(!pilot.motor.idle||keys.has('KeyR')):keys.size>0
   const active=started&&(trial||driving||pilot.speed>.3||pilot.backwards>.02||pilot.ground>0&&pilot.ground<1||Math.abs(pilot.lift)>.2||
      pilot.orbit||pilot.mode==='tour'||pilot.mode==='landing'||spell.present&&(!spell.active||spell.age<(spell.camera>0?9:2.6))||
      story.busy||story.guided||story.ride||pilot.meeting>.01||stamp-lastInput<(pilot.walking?920:1850))
   const hz=viewing?(stamp-lastInput<1000?Math.min(opt.limit,30):12):active?opt.limit:started&&(pilot.review||spell.active)?15:10
   if(hz!==targetHz||force){deadline=stamp;targetHz=hz}
   if(stamp+.75>=deadline){
     const period=1000/hz
     deadline+=period
     if(deadline<=stamp)deadline=stamp+period
     force=false
     frame(stamp)
   }
   if(!open){
     const delay=deadline-performance.now()-16
     if(hz<=30&&delay>5)wakeTimer=window.setTimeout(scheduleIdle,delay)
     else requestDraw()
   }
 }
 let slow=0
 const tLoad=new T.TextureLoader()
 const gl=renderer.getContext()
 // Parallel assets account for 40 points. Use byte progress for the large
 // model, and count decode/binding separately from network completion.
 let assets=2,download=0
 const ready=<Asset>(weight:number,value:Asset)=>{
   assets+=weight
   if(assets+download<42)advance(assets+download)
   return value
 }
 const [tex,rock,model]=await Promise.all([
   tLoad.loadAsync('/heaven.png').then(t=>ready(2,t)),
   tLoad.loadAsync('/granite.png').then(t=>ready(4,t)),
   loadQinglan(gl.getParameter(gl.SAMPLES)>0,event=>{
     if(!event.lengthComputable||!event.total)return
     download=Math.min(30,Math.floor(30*event.loaded/event.total))
     advance(assets+download)
   }).then(rider=>{
     // A chunked response may not supply Content-Length.
     download=30
     return ready(4,rider)
   })
 ])
 env.rock.value=rock;rock.wrapS=rock.wrapT=T.MirroredRepeatWrapping
 const reflect=air(scene,tex)
 await checkpoint(42,'铺展山河')
 const terrainStart=scene.children.length
 makeLand(scene)
 daylight(0,'day',0)
 await checkpoint(50)
 const sect=makeWorld(scene)
 // Landscape transformations never change. Vertex shaders animate the water,
 // vegetation uses camera-facing sprites, and the halls swap only their geometry.
 for(const mesh of scene.children.slice(terrainStart)){
   mesh.updateMatrixWorld(true)
   mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
 }
 await checkpoint(61)
 const shadow=bakeSun(renderer,scene);shadow()
 sect.finish(renderer)
 await checkpoint(68,'唤醒灵脉')
 const realms=buildRealms(scene)
 realms.finish(renderer,sect.meshes[0].material as T.ShaderMaterial)
 await checkpoint(76,'开启天门')
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 const clouds=new Clouds(scene),sea=cloudSea(scene),wind=weather(scene);threshold(scene)
 await checkpoint(81,'御剑九霄')
 const hero=rider(scene,false,model,!legacy),whale=cloudWhale(scene,sect.meshes[0].material as T.Material),disciples=flock(scene),ship=skyJunk(scene)
 const trail=legacy?undefined:wake(scene,cam),oldTrail=legacy?comet(scene):undefined
 function showSword(id:SwordId){
    hero.sword?.select(id)
    trail?.select(id)
 }
 const aft=V(),across=V(),earRight=V(),toSound=V()
 function stereoSide(source:T.Vector3){
   return .84*toSound.subVectors(source,pilot.pos).normalize().dot(earRight)
 }
 const spell=new Ritual(cue=>sounds.spell(cue))
 const swords=createFormation(scene),render=portraitPass()
 let state=emptySave()
 if(!scenicEntry)try{state=restore(localStorage.getItem(saveKey))}catch{}
 let warned=false
 const journey=(save:typeof state)=>new Journey(save,s=>{
   if(scenicEntry)return
   try{localStorage.setItem(saveKey,JSON.stringify(s))}catch{if(!warned)notify('浏览器未允许本地存档');warned=true}
 },c=>sounds.story(c))
 let story=journey(state)
 const tide=windAndWater(scene),lights=beacons(scene,whale.root),friend=companion(scene)
 let peakTime=false,cameraFree=false,backwash=0,inside=false,wet=0
 pilot.lean=1
 buildUi();book(story)
 function resize(){
   refresh()
   const maxHeight=[756,1040,1500][opt.quality]
   const factor=Math.min(devicePixelRatio,maxHeight/innerHeight,Math.sqrt(maxHeight**2*1.74/(innerWidth*innerHeight)))*qualityFactor
   renderer.setPixelRatio(factor);renderer.setSize(innerWidth,innerHeight,false)
   cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 function sync(){
   refresh()
   showSword(opt.sword)
   $('swordRow').hidden=legacy
   model.selectHair(opt.hair)
   model.selectGauze(opt.gauze)
   model.selectDye(opt.style)
   pilot.level=opt.mode==='level'
   $('modeHint').textContent=pilot.level?'保持水平前进，Q 降、E 升，鼠标可自由俯仰。':'沿视线爬升或俯冲，Q 降、E 升。'
   document.querySelectorAll<HTMLButtonElement>('[data-mode],[data-style],[data-quality],[data-clock],[data-limit],[data-hair],[data-gauze],[data-sword]').forEach(el=>{
      const a=el.dataset
      const on=+a.style! ===opt.style||+a.quality! ===opt.quality||a.clock===opt.clock||Number(a.limit)===opt.limit||a.sword===opt.sword||a.mode===opt.mode||a.hair===opt.hair||a.gauze===(opt.gauze?'on':'off')
      el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))
   })
   for(const id of checks)$<HTMLInputElement>(id).checked=opt[id]
   for(const id of sliders){
     $<HTMLInputElement>(id).value=String(opt[id])
     $(id+'Value').textContent=id==='zoom'?opt.zoom.toFixed(1)+' m':Math.round(opt[id]*100)+'%'
   }
   sounds.setLevels(opt)
   $('sound').innerHTML=icon(opt.mute?'muted':'sound')
   $('fpsRead').hidden=!opt.fps
   if(!destination)try{localStorage.setItem(key,JSON.stringify(opt))}catch{}
 }
 function lock(){
   if(!started||open||viewing||document.pointerLockElement===canvas)return
   try{const p=canvas.requestPointerLock(); if(p)p.catch(()=>{})}catch{}
 }
 function release(){
   if(document.pointerLockElement){expectedLockLoss=performance.now()+340;document.exitPointerLock()}
   down=false;keys.clear();pilot.orbit=false
 }
 let escaped=0
 function switchTab(i:number){
   tab=i
   for(const el of document.querySelectorAll<HTMLElement>('[data-tab]')){
     const on=Number(el.dataset.tab)===tab
     el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))
   }
   for(const el of document.querySelectorAll<HTMLElement>('[data-sheet]'))el.hidden=+el.dataset.sheet! !==tab
   $('dialog').scrollTop=0
   sounds.setPaused(!!open&&i!==3)
   if(i===3&&open&&!document.hidden){sounds.start();sounds.update()}
 }
 function modal(name:string,back=false){
   nested=!!name&&name!=='settings'&&(nested||open==='settings')
   if(name&&!open)returnFocus=document.activeElement as HTMLElement
   open=name
   lastUpdate=frames=slow=0;measure=performance.now();refresh()
   if(name!=='settings')sounds.setPaused(!!name)
   if(name==='journal'||name==='map')sounds.feedback('paper')
   else if(name==='settings')sounds.feedback('click')
   if(name){
     release()
     if(name==='map'){chart(false);mapUpdate(pilot,whale.root.position)}
     if(name==='journal'||name==='settings')book(story)
     if(name==='settings')switchTab(back?tab:0)
   }else if(started)lock()
   panel(name,!started,nested)
   for(const id of ['intro','tools','guide'])$(id).inert=!!name||viewing||started
   if(name){
     const first=name==='settings'?document.querySelector<HTMLElement>('#tabs .active'):$('dialog').querySelector<HTMLElement>('.close')
     first?.focus({preventScroll:true})
   }else if(!started&&!viewing)returnFocus?.focus({preventScroll:true})
 }
 function close(){sounds.feedback('click');if(nested)modal('settings',true);else modal('')}
 function enterGallery(){
   fromSettings=open==='settings';release();viewing=true;modal('')
   sounds.start();sounds.chime()
   studio??=gallery(scene,hero,renderer,[whale.root,swords.root])
   studio.start();$('notice').classList.remove('shown')
   $('gallery').querySelector<HTMLElement>('button')!.focus({preventScroll:true})
 }
 function leaveGallery(){
   studio!.end();viewing=false;pan=down=false;modal(fromSettings?'settings':'',true)
 }
 function home(){
   release()
   if(destination){
     const url=new URL(location.href);url.search=url.hash=''
     location.replace(url.href);return
   }
   started=hide=inside=peakTime=cameraFree=false
   trial=undefined;spell.clear();whale.release();story=journey(story.save);book(story)
   Object.assign(pilot,new Pilot());pilot.lean=1
   elapsed=tip=hudTime=noticeAt=backwash=wet=0
   $('ui').classList.remove('playing','reading','clear','cinematic')
   $('itinerary').hidden=$('say').hidden=true
   $('notice').classList.remove('shown')
   returnFocus=null;modal('');sync()
 }
 function outfit(i:number){
   sounds.feedback('cloth')
   opt.style=i;sync();persistAccessory('style')
   if(started&&!open&&!viewing)notify('衣色 · '+options[i])
 }
 function equip(id:SwordId=opt.sword==='tinglan'?'fenxiao':'tinglan'){
   if(legacy)return
   sounds.feedback('equip')
   opt.sword=id;sync()
   persistAccessory('sword')
   if(started&&!open&&!hide&&!viewing)notify('佩剑 · '+swordNames[id])
 }
 function hairstyle(next:Hairstyle=opt.hair==='C3'?'C2':'C3'){
   sounds.feedback('clasp')
   opt.hair=next;sync()
   persistAccessory('hair')
   if(started&&!open&&!viewing)notify('青岚 · '+(opt.hair==='C3'?'半束半披':'松束高马尾'))
 }
 // The mountain shortcuts only persist explicit accessory choices.
 function persistAccessory(name:'gauze'|'hair'|'sword'|'style'){
   if(destination)try{
     const saved=JSON.parse(localStorage.getItem(key)||'{}')
     localStorage.setItem(key,JSON.stringify({...saved,[name]:opt[name]}))
   }catch{}
 }
 function start(tour=false){
   sounds.start()
   const launch=!started
   if(!started){
     started=true
     $('ui').classList.add('playing')
     tip=elapsed+9
   }
   modal('')
   if(launch)sounds.launch()
   else sounds.chime()
   if(tour)pilot.tour()
 }
 function peak(fly:boolean,entry=false){
   trial=undefined
   keys.clear();spell.clear();story.cancel();story.guided=false;cameraFree=true
   peakTime=true
   // Keep the mountain showcase framed on the gate, independent of map stops.
   place(pilot,V(-29,350,198),V(-3,304,-45))
   pilot.lean=pilot.reflection=pilot.meeting=pilot.shore=pilot.brake=pilot.cloud=0
   if(entry){
      const hour=query.get('clock')
      opt.clock=hour==='night'||hour==='dusk'||hour==='flow'?hour:'day';opt.zoom=5.65;opt.fps=false;opt.sensitivity=1;resize();sync()
      started=true
      $('ui').classList.add('playing')
      hide=true;$('ui').classList.add('clear')
   }else{start();sync()}
   if(fly)pilot.mountain()
   // Deep links use the normal pilot and flight controls, with a different starting point.
   if(entry&&destination==='realms'){
      peakTime=false;elapsed=41
      place(pilot,V(301,410,-205),V(414,448,-325))
      pilot.tour()
   }
   if(entry&&destination==='whale'){peakTime=false;elapsed=51;pilot.jump(-1,elapsed)}
   if(entry&&destination==='river')place(pilot,V(450,551,-75),V(865,603,-396))
   if(entry&&realmStop!==undefined)pilot.jump(realmStop,elapsed)
   if(entry&&destination==='walk'){
      peakTime=false
      pilot.approach(Math.max(0,dockEntry))
      hide=false;$('ui').classList.remove('clear')
   }
   if(entry&&destination==='wind')trial=new WindFlight(pilot)
   if(entry&&isSword(destination))trial=new SwordFlight(pilot)
   if(entry&&destination==='qinglan'){
      pilot.dir.x=pilot.yaw=-2.285
      pilot.dir.y=pilot.pitch=.02
      pilot.inspect(1,true)
   }
   tip=0
 }
 function manual(){
    trial=undefined
    spell.interrupt();story.cancel()
    if(story.scene)cameraFree=true
 }
 function follow(){
    trial=undefined
    pilot.inspect(0)
    if(!started&&story.step===8&&open!=='journal'){modal('journal');return}
    start()
    if(story.busy){story.guided=true;return}
    if(story.ride){manual();return}
    if(story.step===3)whale.anchor(V(446,506,-356),Math.PI*.5,true)
    if(story.take(pilot,whale.root)){
       spell.clear();keys.clear();tip=0;hide=false;cameraFree=false
       $('ui').classList.remove('clear','cinematic')
       pilot.brake=pilot.shore=pilot.meeting=pilot.reflection=0
    }
 }
 function call(){
   if(pilot.mode==='tour')pilot.tour()
   const a=pilot.dir.x
   const pos=pilot.pos.clone().add(V(90*cos(a)+68*sin(a),6,90*sin(a)-68*cos(a)))
   pos.y=Math.max(423,pos.y)
   whale.anchor(pos,Math.PI/2-a)
   sounds.story('call');story.say('长风传信，云鲸正向你游来。',3.6)
 }
 function interact(){
   if(story.east&&story.clock<0&&!(story.byWhale&&story.step===3)){
     spell.release()
     whale.anchor(V(394,414,-325),1.84)
   }
   story.respond()
 }
 function showcase(){
   trial=undefined
   start()
   keys.clear()
   story.cancel();story.guided=false;cameraFree=true;story.clearSpeech()
   spell.showcase(pilot)
   tip=0
   $('ui').classList.add('cinematic')
 }
 function summon(){
   trial=undefined
   pilot.inspect(0)
   if(spell.active){spell.release();return}
   if(pilot.mode==='landed'||pilot.mode==='landing')pilot.land()
   spell.summon(false);story.summon();tip=0
 }
 function jump(n:number,dock=-1){
    keys.clear()
    trial=undefined
    story.cancel();story.guided=false;story.clearSpeech();cameraFree=true
    if(n===-1){whale.release();peakTime=false}
    spell.clear()
    if(n===-1&&elapsed<10)elapsed=74
    if(dock>=0)pilot.approach(dock)
    else pilot.jump(n,elapsed)
    if(!started)start();else modal('')
    sounds.feedback('find')
    tip=0
    notify(dock>=0?'停靠 · '+restNames[dock]:n===-1?'云鲸过境':labels[n][0])
 }
 function click(e:MouseEvent){
    const b=(e.target as Element).closest('button')
    if(!b)return
    const d=b.dataset
    wakeInput()
    sounds.start()
    if(d.gauze)sounds.feedback('cloth')
    else if(d.tab!=null||d.mode||d.chart||d.limit||d.quality||d.clock||
      ['home','resetControls','replay','full','leaveGallery','keys'].includes(d.id??''))sounds.feedback('click')
    if(viewing&&d.id!=='leaveGallery')studio!.pick(d)
    if(d.tab!==undefined){switchTab(+d.tab);return}
    if(d.mode){opt.mode=d.mode;sync();return}
    if(d.style!=null){outfit(+d.style);return}
    if(isSword(d.sword)){equip(d.sword);return}
    if(d.hair==='C2'||d.hair==='C3'){hairstyle(d.hair);return}
    if(d.gauze){opt.gauze=d.gauze==='on';sync();persistAccessory('gauze');return}
    if(d.chart){chart(d.chart==='dock');return}
    if(d.stop!=null){jump(+d.stop,d.berth===undefined?-1:+d.berth);return}
    if(d.limit){opt.limit=+d.limit;slow=0;sync();return}
   if(d.quality){opt.quality=+d.quality;qualityFactor=1;resize();sync();return}
    if(d.clock){opt.clock=d.clock;sync();return}
    switch(d.id){
      case 'gallery':enterGallery();break
      case 'leaveGallery':leaveGallery();break
      case 'home':home();break
      case 'audition':sounds.preview();break
      case 'resetControls':opt.sensitivity=1;opt.zoom=5.65;opt.invert=false;opt.mode='free';sync();break
      case 'hair':hairstyle();break
      case 'start':start();break
      case 'peak':peak(true);break
      case 'summon':showcase();break
      case 'tour':story.cancel();start(true);break
      case 'follow':follow();break
      case 'invite':if(!started)start();else modal('');story.toggle();break
      case 'replay':
        if($('retell').hidden){$('retell').hidden=false;$('replay').textContent='确认重温';break}
        story.replay();whale.release();follow();break
      case 'journal':modal('journal');break
      case 'restart':trial=undefined;peakTime=false;story.cancel();story.guided=false;cameraFree=true;whale.release();spell.clear();elapsed=0;noticeAt=0;tip=8;hide=false;$('ui').classList.remove('clear');pilot.jump(0,0);start();break
      case 'keys':case 'map':case 'settings':modal(d.id);break
      case 'close':close();break
      case 'sound':opt.mute=!opt.mute;sync();if(!opt.mute){sounds.start();sounds.chime()}break
      case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('可按 F11 进入全屏'));break
    }
 }
 document.addEventListener('click',click)
 $('backdrop').addEventListener('click',e=>{if(e.target===$('backdrop'))close()})
 for(const id of checks)$<HTMLInputElement>(id).oninput=e=>{
   opt[id]=(e.target as HTMLInputElement).checked;sync()
 }
 for(const id of sliders)$<HTMLInputElement>(id).oninput=e=>{
   opt[id]=+(e.target as HTMLInputElement).value
   if(tab===3){opt.mute=false;opt.music=opt.effects=true}
   sync()
 }
 $<HTMLInputElement>('actionLevel').onchange=()=>sounds.preview()
  document.addEventListener('pointerlockchange',()=>{
   if(document.pointerLockElement===canvas){if(open||!started||viewing){release();return}clicked=true;return}
   if(started&&!viewing&&clicked&&!open&&performance.now()>expectedLockLoss){
     escaped=performance.now();modal('settings')
   }
   clicked=false
 })
 window.addEventListener('blur',()=>{keys.clear();down=false;pilot.orbit=false})
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
     sounds.ctx?.suspend().catch(()=>{})
     if(started&&!open&&!viewing)modal('settings')
     if(scheduled)cancelAnimationFrame(scheduled)
     if(wakeTimer)clearTimeout(wakeTimer)
     scheduled=wakeTimer=0
   }else{if(!open||open==='settings'&&tab===3)sounds.ctx?.resume().catch(()=>{});refresh()}
 })
 canvas.addEventListener('webglcontextrestored',refresh)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onmousedown=e=>{
   if(viewing){down=true;pan=e.button===2;wakeInput();return}
   if(e.button===1&&started&&!open){
     e.preventDefault();pilot.inspect(0);pilot.lookYaw=pilot.lookPitch=pilot.pitch=0;pilot.orbit=false;wakeInput();return
   }
   if(!started||open)return
   wakeInput()
   if(e.button===2){manual();pilot.orbit=true}
   else if(e.button===0){down=true;if(destination)sounds.start();if(!document.pointerLockElement)lock()}
 }
 window.addEventListener('mouseup',e=>{
   if(viewing){down=pan=false;return}
   if(e.button===2)pilot.orbit=false
   else down=false
 })
 window.addEventListener('mousemove',e=>{
   if(viewing){if(down){studio!.drag(e.movementX,e.movementY,pan);wakeInput()}return}
   if(!started||open||(!down&&!pilot.orbit&&!document.pointerLockElement))return
   if(Math.abs(e.movementX)+Math.abs(e.movementY)>710)return
   wakeInput()
   if(Math.abs(e.movementX)+Math.abs(e.movementY)>3)manual()
   pilot.turn(e.movementX*.0025*opt.sensitivity,e.movementY*.0021*opt.sensitivity*(opt.invert?-1:1))
 })
 canvas.addEventListener('wheel',e=>{if(viewing){studio!.zoom(e.deltaY);wakeInput();return}if(started&&!open){manual()
   if(pilot.review){
      pilot.reviewScale=clamp(pilot.reviewScale*Math.exp(.095*Math.sign(e.deltaY)),.64,1.65)
      refresh();return
   }
   opt.zoom=clamp(opt.zoom+Math.sign(e.deltaY)*.5,3.3,12);sync()}},{passive:true})
 document.addEventListener('keydown',e=>{
   if(!running||e.altKey||e.metaKey||e.ctrlKey)return
   if(!e.repeat)wakeInput()
   const c=e.code
   if(!e.repeat&&(c==='Escape'||(destination&&started&&!open)))sounds.start()
   if(e.key==='Enter'&&e.target instanceof HTMLAnchorElement){
     if(e.repeat)e.preventDefault()
     return
   }
   if(c==='Tab'&&(open||viewing)){
     const stops=[...(viewing?$('gallery'):$('dialog')).querySelectorAll<HTMLElement>('button,input,a[href]')].filter(el=>el.getClientRects().length>0)
     if(!stops.length)return
     const n=stops.indexOf(document.activeElement as HTMLElement)
     if(n<0||e.shiftKey&&n===0||!e.shiftKey&&n===stops.length-1){
       e.preventDefault();stops[e.shiftKey?stops.length-1:0].focus()
     }
     return
   }
   if(c==='Escape'&&!e.repeat){
      if(viewing)leaveGallery()
      else if(performance.now()-escaped>260){if(open)close();else modal('settings')}
      return
   }
   if(open){
      if(!e.repeat&&((open==='journal'&&c==='KeyJ')||(open==='map'&&c==='KeyM')))close()
      return
   }
   if(!e.repeat&&(started||viewing)){
      if(/^Digit[1234]$/.test(c)){outfit(Number(c.at(-1))-1);return}
      if(c==='KeyK'){equip();if(viewing)studio!.pick({sword:opt.sword});return}
      if(c==='KeyL'){hairstyle();return}
   }
   if(viewing){
     if(!e.repeat&&c==='KeyH'){studio!.pick({id:'hideGallery'});refresh()}
     return
   }
   if(!started){
     if(c==='Space'){e.preventDefault();return}
     if(c==='Enter'&&e.target instanceof HTMLButtonElement)return
     if(!e.repeat&&['Enter','KeyW','KeyG'].includes(c)){
       e.preventDefault();start(c==='KeyG');if(c==='KeyW')keys.add(c)
     }
     return
   }
   if(c==='Space'){e.preventDefault();return}
   if(c.startsWith('Arrow')||c==='Enter')e.preventDefault()
   if(e.repeat)return
   if(c==='KeyJ'){modal('journal');return}
   if(c==='KeyM'){modal('map');return}
   if(movementKeys.includes(c))keys.add(c)
   if(movementKeys.includes(c)&&!c.startsWith('Shift')){pilot.inspect(0);manual()}
   if(c==='KeyP'){
      manual()
      pilot.inspect((pilot.review+1)%3)
      if(!hide)notify(['跟随御剑','全身 · 拖动环顾','近看 · 滚轮缩放'][pilot.review])
      return
   }
   if(c==='KeyT'){follow();return}
   if(c==='KeyC')interact()
   if(c==='KeyV'){manual();call()}
   if(c==='KeyY')story.toggle()
   if(c==='KeyZ'){if(story.scene)cameraFree=true;summon()}
   if(c==='KeyX'&&spell.active){spell.interrupt();spell.change();notify('变阵 · '+spell.name)}
   if(c==='KeyF'){
      if(pilot.mode==='free'&&onArray(pilot.pos)){sounds.chime();modal('map')}
      else {
        const was=pilot.mode
        notify(pilot.land())
        if(pilot.mode==='landing'){spell.clear();tip=0}
        if(was==='landed')sounds.launch()
      }
   }
   if(c==='KeyG'){pilot.tour();tip=0}
   if(c==='KeyH'){hide=!hide;$('ui').classList.toggle('clear',hide)}
 })
 document.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('resize',resize);resize();sync()
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();modal('settings');notify('图形设备正在恢复')})

 function frame(stamp:number){
   let dt=lastUpdate?clamp((stamp-lastUpdate)/1000,0,.1):.016
   lastUpdate=stamp
   if(open)dt=0
   visual+=dt
   if(started&&!viewing)elapsed+=dt
   env.time.value=visual
   const audition=open==='settings'&&tab===3
   if(viewing){
     studio!.render(visual)
     if(stamp>hudTime){sounds.update();hudTime=stamp+125}
     frames++
     if(stamp-measure>1000){
        const fps=Math.round(frames*1000/(stamp-measure))
        measure=stamp;frames=0
        canvas.dataset.stats=JSON.stringify({mode:'gallery',fps,style:opt.style,sword:opt.sword,hair:opt.hair,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,audio:sounds.loaded})
     }
     return
   }
   const front=elapsed%720
   const rain=smooth(274,297,front)*(1-smooth(328,354,front))*(1-smooth(305,940,Math.hypot(pilot.pos.x-(front-302)*8,pilot.pos.z-290)))
   whale.update(started?(peakTime&&elapsed<60?elapsed+19*(1-smooth(15,60,elapsed)):elapsed):sin(visual*.061)*3.5,visual,dt,started?story:undefined)
   ship(elapsed+91)
   if(started&&!open){
     const prevMode=pilot.mode,prevStep=pilot.motor.steps
     trial?.advance(pilot,dt)
     if(!story.steer(pilot,dt))pilot.move(dt,trial?.keys??keys,whale.root,story.holdStill)
     if(prevMode==='landing'&&pilot.mode==='landed')sounds.land(pilot.focus)
     if(prevMode==='landed'&&pilot.walking&&pilot.motor.steps>prevStep)sounds.footstep(pilot.speed>1.12,pilot.focus)
     story.advance(dt,pilot,whale.root.position)
     if(pilot.brake>.4&&backwash<.4)sounds.story('brake')
     backwash=pilot.brake
     if(!story.scene)cameraFree=false
     if(pilot.rerouting){pilot.rerouting=false;notify('前路受阻，已交还控制。飞入开阔处再按 G 云游。')}
     if(pilot.home>1){
       spell.clear();pilot.jump(0,elapsed);keys.delete('KeyR');notify('已返回御剑广场')
     }
     if(pilot.home>.28&&$('notice').textContent!=='即将返回御剑广场')notify('即将返回御剑广场')
   }
   daylight(elapsed,opt.clock,Math.max(story.storm,opt.clock==='rain'?1:opt.clock==='flow'?rain:0),story.night,opt.calm)
   lights(story,pilot,dt,opt.calm)
   spell.advance(dt,pilot.speed)
   const meet=story.scene&&!cameraFree&&!spell.active&&started
   pilot.meeting=meet?smooth(.75,2.6,story.reunion)*(1-smooth(11.2,13,story.reunion)):0
   pilot.reflection=started?Math.max(story.reveal,story.water&&story.step>=6?1:0):0
   const climb=story.ride?.chapter===1?story.ride.t:0
   const swell=smooth(1.1,2.1,climb)*(1-smooth(2.42,3.47,climb))
   pilot.cloud=damp(pilot.cloud,Math.max(swell,clouds.inside(pilot.pos)),7.5,dt)
   if(inside&&pilot.cloud<.28){inside=false;sounds.story('cloud')}
   if(!inside&&pilot.cloud>.58){inside=true;if(started&&!open)sounds.enterCloud()}
   pilot.camera(cam,hero.root,dt,visual,!started,opt.zoom,spell,model.portrait)
   whale.detail(cam)
   steerClear(cam.position,whale.root,.4)
   const close=pilot.meeting
   const greet={opacity:0,age:0,raise:0,glance:close*.71,reach:close*smooth(4.45,6.3,story.reunion)*(1-smooth(9.6,11,story.reunion))*.87,nod:close*(.23+smooth(5,6.5,story.reunion)*(1-smooth(8,10,story.reunion)))}
   const grounded=pilot.mode==='landed'
   hero.update(visual,0,grounded?.017*pilot.motor.flow:Math.max(started?0:.16,pilot.airflow),
      grounded?.072*pilot.motor.turn:pilot.bank,close?greet:spell,grounded?0:pilot.brake,grounded?0:pilot.dir.y,pilot)
   hero.sword?.unfold(1-smooth(.03,.85,pilot.ground))
   const trialFocus=trial?.frame(pilot,cam,hero.root,model.portrait())??0
   if(trialFocus===0)trial=undefined
   disciples(elapsed,hero.root,started?story:undefined,cam)
   if(pilot.ground<.85)hero.sword?.detail(cam.position.distanceToSquared(hero.root.position)<30||cam.fov<39)
   friend(story,pilot,dt,whale.root,started)
   if(spell.present||swords.root.visible)swords.update(spell,hero.root,cam,hero.tip(),visual,opt.sword==='fenxiao',opt.calm)
   aft.copy(hero.tail).applyQuaternion(hero.root.quaternion).add(hero.root.position)
   across.set(1,0,0).applyQuaternion(hero.root.quaternion)
   const focus=Math.max(.69*trialFocus,spell.focus,pilot.meeting*.89,pilot.review===2?.93:pilot.review?.68:0)
   oldTrail?.(aft,across,pilot.speed,opt.style,dt)
   trail?.update(aft,across,grounded?0:pilot.speed,dt,pilot.brake,opt.calm,focus)
   const opacity=clouds.inside(cam.position)
   $('mist').style.opacity=String(Math.max(opacity*.24,swell*.38))
   wet=tide(pilot,visual,dt,Math.max(opacity,pilot.cloud))
   if(stamp>hudTime||audition){
     hudTime=stamp+(hide?155:72)
     if(started){
       $('ui').classList.toggle('cinematic',spell.camera>.02||pilot.meeting>.07)
       storyHud(story,opt.words,hide)
       if(!hide){
          if($('xkey').hidden===spell.active){
             $('zmode').textContent=spell.active?'收剑':'召剑'
             $('xkey').hidden=!spell.active
          }
          if(spell.active&&$('pattern').textContent!=='变阵 · '+spell.name)$('pattern').textContent='变阵 · '+spell.name
          updateHud(pilot,whale.root.position)
          const tipsOff=elapsed>tip||!$('arrayHint').hidden||grounded||pilot.mode==='tour'||story.guided
          if($('tip').hidden!==tipsOff)$('tip').hidden=tipsOff
       }
       if(!open&&elapsed>noticeAt&&spell.camera<=.02&&!story.guided&&!story.busy){
         const d=elapsed%300
         if(d>=46&&d<47){notify('东台钟响　·　万剑赴远山');noticeAt=elapsed+6}
         if(d>=69&&d<70&&pilot.pos.distanceTo(whale.root.position)<520){notify('云鲸过境');noticeAt=elapsed+6}
         if(Math.abs(pilot.pos.z-gateAt.z)<75&&Math.abs(pilot.pos.x-gateAt.x)<117*gateScale&&Math.abs(pilot.pos.y-gateAt.y)<118*gateScale){
           notify('天门悬开　·　踏雪岭');sounds.gate();noticeAt=elapsed+20
         }
       }
     }
     if(!started||audition)sounds.update()
     else if(!open){
       earRight.set(1,0,0).applyQuaternion(cam.quaternion)
       const falls=labels[3][1],dock=berth(pilot.pos)
       sounds.update({
         time:elapsed,grounded,bank:pilot.bank,cloud:pilot.cloud,
         speed:grounded?0:Math.hypot(pilot.speed-pilot.backwards,pilot.lift),
         falls:pilot.pos.distanceTo(falls),fallsPan:stereoSide(falls),
         whale:pilot.pos.distanceTo(whale.root.position),whalePan:stereoSide(whale.root.position),
         temple:dock>=0,water:Math.max(wet,pilot.shore,(dock===10||dock===5) ? .57 : 0),
         rain:env.rain.value,night:env.night.value,flash:env.flash.value,
         guided:story.guided||story.busy,focus:Math.max(spell.focus,pilot.meeting,story.busy?.86:0)
       })
     }
   }
   wind(60*pilot.airflow*(1-.7*pilot.cloud))
   sect.update(cam)
   realms.update(cam,opt.quality)
   reflect(renderer,cam,opt.quality,pilot.pos,pilot.dir.x,pilot.speed,pilot.reflection,grounded)
   sea(renderer,cam,opt.quality,visual,targetHz<=15)
   render(renderer,scene,cam,focus,hero.root,pilot.meeting>.002?friend.subject:swords.root)
   frames++
   if(stamp-measure>1000){
    frameRate=Math.round(frames*1000/(stamp-measure))
    measure=stamp;frames=0
    if(started&&!open&&opt.quality===1&&targetHz>=24){
      slow=frameRate<Math.min(28,targetHz*.84)?slow+1:0
      if(slow>=3&&qualityFactor>.71){qualityFactor=Math.max(.7,qualityFactor-.1);resize();slow=0}
    }
    if(opt.fps)$('fpsRead').textContent=frameRate+' FPS · '+canvas.width+' × '+canvas.height
    canvas.dataset.stats=JSON.stringify({review:pilot.review,style:opt.style,hair:opt.hair,gauze:opt.gauze,sword:legacy?'原剑':swordNames[opt.sword],audio:sounds.loaded,steps:pilot.motor.steps,standing:grounded&&pilot.motor.idle,edge:grounded&&pilot.motor.blocked,targetHz,berth:pilot.mode==='landed'?pilot.focus:null,bank:+pilot.bank.toFixed(2),brake:+pilot.brake.toFixed(2),chapter:story.step,follow:story.partner,ride:story.ride?.chapter,guide:story.hint,lights:story.lamps,duet:+story.reunion.toFixed(1),echo:story.replies,spell:spell.stage,age:+spell.age.toFixed(2),formation:spell.name,shot:+spell.camera.toFixed(2),fps:frameRate,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,mode:pilot.mode,time:+elapsed.toFixed(2),xyz:pilot.pos.toArray().map(Math.round),speed:Math.round(pilot.speed)})
   }
 }
 if(destination)peak(destination==='fly',true)
 await checkpoint(93)
 frame(performance.now())
 finishOpening()
 running=true;lastInput=measure=performance.now()
 // The home scene is already drawn. Do not submit a second identical frame.
 if(!started&&!viewing){
   force=false;targetHz=10;deadline=measure+100
 }
 requestDraw()
}
setup().catch(failOpening)
