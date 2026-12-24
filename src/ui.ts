import {onArray} from './realms/layout'
import {chapters,journal,Journey} from './story'
import {labels,berth,restNames,restStops,rests} from './land'
import {Pilot,compass,flightPath,arrival} from './flight'
import {Vec,sin,cos} from './forms'
export const glyphs:Record<string,string>={
  sound:'<path d="M3 10h4l5-5v14l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14"/>',
  muted:'<path d="M3 10h4l5-5v14l-5-5H3z M16 9l6 6m0-6l-6 6"/>',
  settings:'<path d="M10 2h4l.7 2.8 2.3 1.3 2.8-.8 2 3.5-2 2.2v2l2 2.2-2 3.5-2.8-.8-2.3 1.4L14 22h-4l-.7-2.7L7 17.9l-2.8.8-2-3.5 2-2.2v-2l-2-2.2 2-3.5 2.8.8 2.3-1.3z"/><circle cx="12" cy="12" r="3.8"/>',
  full:'<path d="M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5"/>',
  keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h1m4 0h1m4 0h1M6 12h1m4 0h1m4 0h1M9 15h6"/>',
  map:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15m6-12v15"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  go:'<path d="M2 17c4 1 7-5 10-4 2-5 4-7 10-8-5 2-7 10-9 11-4-2-7 2-11 1Z M11 14C9 10 5 10 2 10q5 1 7 5M13 16l-4 5"/>',
  blade:'<path d="M12 1 9.9 6l.8 9.5h2.6l.8-9.5zM6 14q6 5 12 0m-6 3v6"/>',
  reset:'<path d="M6 6a9 9 0 1 1-2 9M6 2v5h5"/>'
}
export const icon=(key:string)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key]+'</svg>'
export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export const options=['墨岚','月华','绯夜','紫宸']
const help=[['W S','前进 · 刹停后倒飞'],['A D','左右压弯'],['Q E','下降 · 上升'],['Shift','配合 W、Q、E 加速'],['鼠标','转向与俯仰'],['右键','按住环顾'],['中键','镜头回正'],['滚轮','调整镜头距离'],['F','停靠 · 起飞 · 阵中传送'],['WASD','落地行走 · Shift 快走'],['Z X','召剑或收剑 · 变阵'],['K L','切换飞剑 · 发型'],['1 2 3 4','切换衣色'],['P','全身 · 近看 · 跟随'],['G','自动云游'],['M','山河图'],['J T','旧渡册 · 循迹前往'],['C','敲钟 · 摇铃'],['V Y','唤鲸 · 邀请同行'],['R','长按回广场'],['H','隐藏界面'],['Esc','暂停 · 返回上层']]
function range(name:string,id:string,min=0,max=1,step=.01){
 return `<label class="row slider"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><output id="${id}Value"></output></label>`
}
function switches(id:string,list:string[],values:string[]){
 return '<div class="segments">'+list.map((v,i)=>'<button data-'+id+'="'+values[i]+'">'+v+'</button>').join('')+'</div>'
}
function equipment(){
 return `<div id="equipment">
   <div class="row" id="swordRow"><div>飞剑 <kbd>K</kbd></div><div class="blades" role="group" aria-label="选择飞剑">
    <button data-sword="tinglan"><img alt="" src="/mark-tinglan.png">听澜</button>
    <button data-sword="fenxiao"><img alt="" src="/mark-fenxiao.png">焚霄</button></div></div>
   <div class="row"><div>衣色</div><div class="clothes" role="group" aria-label="切换衣色">${options.map((s,i)=>'<button class="outfit" data-style="'+i+'" title="数字键 '+(i+1)+'"><i></i>'+s+'</button>').join('')}</div></div>
   <div class="row"><div>发型 <kbd>L</kbd></div>${switches('hair',['半束半披','松束高马尾'],['C3','C2'])}</div>
   <div class="row"><div>飘带</div>${switches('gauze',['金带','金带与青纱'],['off','on'])}</div>
 </div>`
}
const menus=['游历','行装','画面','声音','操作']
function wardrobe(){
 return `<section id="gallery" aria-label="观仙阁" hidden>
    <div id="gHeader"><button data-id="leaveGallery"><span>‹</span> 返回</button><span>观仙阁</span><button data-id="hideGallery">隐藏界面 <kbd>H</kbd></button></div>
    <aside id="gOptions">
      <div class="gName">青岚 <em>栖云宗</em></div>
      <div id="gEquip"></div>
      <div class="row"><div>姿态</div>${switches('pose',['静立','御剑'],['idle','fly'])}</div>
      <div class="row"><div>时辰</div>${switches('sky',['白昼','晚霞','月夜'],['day','dusk','night'])}</div>
      <div class="row"><div>风势</div>${switches('wind',['无风','清风','长风'],['0','1','2'])}</div>
    </aside>
    <div id="gDock">
      <div id="gViews">${['全身','半身','面部','背面','自由'].map((v,i)=>'<button data-view="'+i+'">'+v+'</button>').join('')}</div>
      <div>拖动环看　·　滚轮缩放　·　右键拖动调整高度</div>
    </div>
 </section>`
}
export function buildUi(){
 const tools=[['sound','声音'],['full','全屏'],['settings','设置']]
 $('ui').innerHTML=`
 <div id="mist"></div><div id="vignette"></div>
 ${wardrobe()}
 <div id="intro">
  <section class="headline">
   <div class="tag"><i></i><span>栖云宗</span><b>◆</b><span>御剑行</span><i></i></div>
   <h1>剑游九霄<small>云<br>篆</small></h1>
   <div class="launches"><button class="primary" data-id="start"><span>${icon('blade')}起剑</span></button>
   <div class="sideLaunch"><button data-id="tour" class="secondary">${icon('go')} 自在云游</button>
   <i></i><button data-id="gallery" class="secondary"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.4"><path d="M1 11Q8 9 12 3q4 6 11 8Q12 14 1 11ZM5 12v7m14-7v7M9 13v6m6-6v6M2 20h20M12 1v3"/></svg>观仙阁</button></div></div>
  </section>
 </div>
 <div id="authorCorner">
  <div id="tools">${tools.map(([id,name])=>'<button class="tool" id="'+id+'" data-id="'+id+'" aria-label="'+name+'" title="'+name+'">'+icon(id)+(id==='settings'?'<span>设置</span>':'')+'</button>').join('')}</div>
  <a id="authorX" class="author-link" href="https://x.com/ancle_z" target="_blank" rel="noopener noreferrer" title="在 X 上查看 Ancle_Z" aria-label="游戏作者 Ancle_Z 的 X 主页，在新标签页打开">
   <svg class="author-seal" viewBox="0 0 48 48" aria-hidden="true">
    <path class="seal-field" fill="#0a2d3bb8" stroke="currentColor" stroke-width="1" d="M24 1 47 24 24 47 1 24Z"/>
    <path d="M9 20 20 9M28 9l11 11M39 28 28 39M20 39 9 28" stroke="currentColor" opacity=".52" fill="none" stroke-width=".85"/>
    <path d="M24 0 26.1 2.1 24 4.2 21.9 2.1ZM24 43.8 26.1 45.9 24 48 21.9 45.9Z" fill="currentColor"/>
    <path fill="currentColor" transform="translate(14.1 14.1) scale(.825)" d="M18.901 1.153h3.68l-8.04 9.19L24 22.847h-7.406l-5.8-7.584-6.638 7.584H.475l8.6-9.83L0 1.154h7.594l5.243 6.932zM17.61 20.644h2.039L6.486 3.24H4.298z"/>
   </svg>
   <span class="author-copy"><span class="author-caption">游戏作者</span><span class="author-name">Ancle_Z<svg class="author-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 13 13 3M4.5 3H13v8.5"/></svg></span></span>
  </a>
 </div>
 <div id="guide"><button class="textBtn" data-id="keys">${icon('keys')}操作指引</button></div>
 <div id="flightHud">
   <div id="compass"><div id="tape"></div><span>◆</span></div>
   <div id="poi"></div>
   <div class="gauges"><div id="place"></div><div class="speed"><b id="km">0</b> km/h <em></em><span>海拔</span> <strong id="height">0</strong> m</div>
   <div class="meter"><i id="bar"></i></div></div>
   <div class="shortcuts"><span><kbd>Z</kbd> <span id="zmode">召剑</span></span><span id="xkey" hidden><kbd>X</kbd> <span id="pattern">变阵</span></span><span><kbd>G</kbd> <span id="gmode">云游</span></span><span><kbd>M</kbd> 山河图</span><span><kbd>Esc</kbd> 设置</span></div>
   <div id="arrayHint" hidden></div>
   <div id="tip">按住 <kbd>W</kbd> 前进　<kbd>S</kbd> 刹停　<kbd>Q</kbd> 降　<kbd>E</kbd> 升　<kbd>Shift</kbd> 加速</div>
   <div id="touring">自在云游　·　按 WASD 接管</div>
 </div>
 <div id="itinerary" hidden><div id="act"></div><div id="intent"></div></div>
 <div id="say" role="status" hidden></div>
 <div id="notice" role="status"></div>
 <div id="backdrop" hidden>
  <section id="dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">
    <div class="trim"></div><button data-id="close" class="close" aria-label="关闭">${icon('close')}</button>
    <h2 id="dialogTitle"></h2>
    <div data-panel="keys" class="keys">${help.map(([code,n])=>'<div><span>'+code.split(' ').map(s=>'<kbd>'+s+'</kbd>').join(' ')+'</span>'+n+'</div>').join('')}</div>
    <div data-panel="settings">
      <nav id="tabs" aria-label="设置分类">${menus.map((label,i)=>'<button data-tab="'+i+'">'+label+'</button>').join('')}</nav>
      <div id="sheets">
        <div data-sheet="0">
          <div class="trips">
            <button data-id="peak"><img alt="" src="/trip0.jpg"><b>破云见山门</b><small>御风入云　·　自动云游</small></button>
            <button data-stop="11"><img alt="" src="/trip1.jpg"><b>悬空仙宫</b><small>凌虚观星　·　自由飞行</small></button>
            <button data-id="summon"><img alt="" src="/trip2.jpg"><b>万剑归宗</b><small>云巅起阵　·　运镜展示</small></button>
            <button data-id="follow"><img alt="" src="/trip3.jpg"><b>第十三声 <span id="chapterMark"></span></b><small>循迹赴约　·　故事</small></button>
          </div>
          <div class="subActions"><button data-id="map">${icon('map')}山河图</button><button data-id="journal">旧渡册</button><button data-id="restart">${icon('reset')}重迎云鲸</button></div>
        </div>
        <div data-sheet="1" hidden><div id="sEquip">${equipment()}</div>
          <button class="accentBtn" data-id="gallery">进入观仙阁　›</button></div>
        <div data-sheet="2" hidden>
      <div class="row"><div>画质</div><div class="segments"><button data-quality="0">流畅</button><button data-quality="1">均衡</button><button data-quality="2">精细</button></div></div>
      <div class="row"><div>时辰</div><div class="segments"><button data-clock="flow">流转</button><button data-clock="day">白昼</button><button data-clock="dusk">晚霞</button><button data-clock="night">月夜</button><button data-clock="rain">雷雨</button></div></div>
      <div class="row"><div>帧率上限</div><div class="segments"><button data-limit="24">24 帧</button><button data-limit="30">30 帧</button><button data-limit="60">60 帧</button></div></div>
          <div class="row toggles"><label>显示帧率<input type="checkbox" id="fps"></label><label>减弱闪光<input type="checkbox" id="calm"></label><label>故事字幕<input type="checkbox" id="words"></label></div>
          <button class="accentBtn" data-id="full">${icon('full')} 切换全屏</button>
        </div>
        <div data-sheet="3" hidden>
          ${range('背景音乐','musicLevel')}${range('环境声','airLevel')}${range('动作音效','actionLevel')}
          <div class="row toggles"><label>全部静音<input type="checkbox" id="mute"></label><button data-id="audition">${icon('sound')} 试听剑鸣</button></div>
          <p>《踏云行》　竹笛、古筝与弦乐</p>
        </div>
        <div data-sheet="4" hidden>
          <div class="row"><div>飞行方式</div>${switches('mode',['自由御剑','平稳御剑'],['free','level'])}</div>
          <div id="modeHint"></div>
          ${range('镜头距离','zoom',3.3,12,.1)}${range('转向灵敏度','sensitivity',.35,2,.05)}
          <div class="row toggles"><label>反转上下视角<input type="checkbox" id="invert"></label><button data-id="keys">${icon('keys')} 操作指引</button></div>
          <button class="accentBtn" data-id="resetControls">${icon('reset')} 恢复默认操作</button>
        </div>
      </div>
    </div>
    <div data-panel="journal" id="journal">
       <div id="book"></div>
       <div class="bookActions"><button class="toShore" data-id="follow" id="toShore"></button><button id="invite" data-id="invite">邀她同行</button><button id="replay" data-id="replay">重温故事</button></div>
       <p id="retell" hidden>再按一次重温，从桥下开始。已解锁的同行和设置会保留。</p>
    </div>
    <div data-panel="map"><div class="chartTools"><div class="segments"><button data-chart="fly">云端观景</button><button data-chart="dock">落地游览</button></div><span id="chartHint"></span><button data-id="journal">旧渡册 ›</button></div>
    <div id="mapArea"></div></div>
    <footer><button id="returnHome" data-id="home">‹　返回初始页面</button><button class="primary small" data-id="close"><span id="resume">返回</span></button></footer>
  </section>
 </div>
 <div id="fpsRead" hidden></div>
 `
 $('tape').innerHTML=Array.from({length:73},(_,i)=>{
  const t=(i+12)%24
  const label=t%3?'':['北','东北','东','东南','南','西南','西','西北'][t/3]
  return '<div style="left:'+((i-12)*48)+'px">'+(label||'˙')+'</div>'
 }).join('')
 drawMap()
}
// The label stays in the same place when switching from a viewpoint to its landing.
const anchors=[[31,93],[17.5,76],[7.5,55],[54,62],[37,35],[55,49],[84,26],[76,10],[79,71],[18,66],
 [53,10],[22,25],[32,13],[24.5,51.5],[9,39],[79,46],[51,26],[54,75],[53,86],[12,86]]
function drawMap(){
 const path=flightPath.getSpacedPoints(162).map((p,i)=>{const [x,y]=coords(p);return (i?'L':'M')+(x*9).toFixed(1)+' '+(y*4.2).toFixed(1)}).join(' ')
 $('mapArea').innerHTML=`<svg aria-hidden="true" viewBox="0 0 900 420" preserveAspectRatio="none">
 <path id="mapRoute" d="${path}" stroke="#ffe5a1" stroke-dasharray="5 7" stroke-width="2" opacity=".7" fill="none"/>
 <g id="mapGuides" fill="#ffe299" stroke="#ffe2a0" stroke-width="1.35"></g></svg><div id="mapSites"></div>
 <button data-stop="-1" id="mapWhale">追随云鲸</button><span id="whaleSpot">◆</span><span id="mapPlayer">➤</span>`
 chart(false)
}
const coords=(p:Vec)=>[clampPct(31+p.x*.046),clampPct(62+p.z*.034)]
const clampPct=(t:number)=>Math.max(5,Math.min(94,t))
export function chart(dock:boolean){
 const mode=dock?'dock':'fly'
 if($('mapSites').dataset.mode===mode)return
 for(const el of document.querySelectorAll<HTMLElement>('[data-chart]')){
   const active=el.dataset.chart===mode
   el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active))
 }
 $('chartHint').textContent=dock?'点选停靠处　·　十二处均可行走':'点地标前往　·　◇ 可停靠　·　➤ 当前位置'
 let guides='',sites=''
 for(const [i,[name,p]] of labels.entries()){
   const index=restStops.indexOf(i)
   if(dock&&index<0)continue
   const [x,y]=coords(dock?rests[index]:p),[u,v]=anchors[i]
   const text=dock?restNames[index]:(index>=0?'◇ ':'')+name
   guides+=`<line x1="${9*u}" y1="${4.2*v}" x2="${9*x}" y2="${4.2*y}"/><circle cx="${9*x}" cy="${4.2*y}" r="3.7" stroke="#594326"/>`
   sites+=`<button data-stop="${i}" ${dock?`data-berth="${index}"`:''} style="left:${u}%;top:${v}%">${text}</button>`
 }
 $('mapGuides').innerHTML=guides
 $('mapSites').innerHTML=sites
 $('mapSites').dataset.mode=mode
 $('mapRoute').toggleAttribute('hidden',dock)
 $('mapWhale').hidden=$('whaleSpot').hidden=dock
}
export function mapUpdate(f:Pilot,whale:Vec){
 const [a,b]=coords(f.pos),[c,d]=coords(whale)
 $('whaleSpot').style.cssText='left:'+c+'%;top:'+d+'%'
 $('mapPlayer').style.cssText='left:'+a+'%;top:'+b+'%;transform:rotate('+(compass(f.dir.x)-90)+'deg)'
}
let timer=0
export function notify(s:string){
 clearTimeout(timer)
 $('notice').textContent=s;$('notice').classList.add('shown')
 timer=window.setTimeout(()=>$('notice').classList.remove('shown'),1800)
}
export function panel(name:string,title:boolean,nested=false){
 // Escape releases the flight pointer. Keep the same link in the active focus order.
 const author=$('authorX'),paused=!title&&name==='settings'
 const host=$(paused?'dialog':'authorCorner')
 if(author.parentElement!==host)host.appendChild(author)
 author.inert=!!name&&!paused
 $('returnHome').hidden=title||name!=='settings'
 $('dialog').scrollTop=0
 $('backdrop').hidden=!name
 $('dialog').classList.toggle('mapOn',name==='map'||name==='journal')
 $('dialogTitle').textContent=({settings:'云游设置',keys:'操作指引',map:'山河图',journal:'第十三声 · 旧渡册'} as Record<string,string>)[name]
 document.querySelectorAll<HTMLElement>('[data-panel]').forEach(el=>el.hidden=name!==el.dataset.panel)
 $('resume').textContent=nested?'返回设置':title?'返回':'继续御剑'
}
function textIfChanged(id:string,value:string){
 const node=$(id)
 if(node.textContent!==value)node.textContent=value
}
export function updateHud(f:Pilot,whale:Vec){
 textIfChanged('km',String(Math.round(Math.hypot(f.speed-f.backwards,f.lift)*3.6)))
 textIfChanged('height',String(Math.round(f.pos.y)))
 $('bar').style.width=Math.min(100,100*f.speed/60)+'%'
 $('tape').style.transform='translateX('+(-compass(f.camYaw)*3.2)+'px)'
 const active=f.mode==='tour'
 textIfChanged('gmode',active?'接管':'云游')
 $('touring').hidden=!active
 // Only two winners are shown. No cloned points or lists to sort per HUD refresh.
 let near='九霄云海',nearest=320*320,to='',meters=Infinity
 const x=sin(f.camYaw),z=-cos(f.camYaw)
 for(let i=0;i<=labels.length;i++){
   const p=i===labels.length?whale:labels[i][1],name=i===labels.length?'云鲸':labels[i][0]
   const d2=p.distanceToSquared(f.pos)
   if(d2<nearest){nearest=d2;near=name}
   const dist=Math.round(Math.sqrt(d2))
   if(dist<=50||dist>=meters)continue
   const dx=p.x-f.pos.x,dz=p.z-f.pos.z
   if(dx*x+dz*z>.958*Math.sqrt(dx*dx+dz*dz)){to=name;meters=dist}
 }
 const portal=f.mode==='free'&&onArray(f.pos),landed=f.mode==='landed',landing=f.mode==='landing'
 const stop=landed||landing?f.focus:berth(f.pos)
 const hint=$('arrayHint')
 const off=(!portal&&stop<0)||f.mode==='tour'||!!f.review
 if(hint.hidden!==off)hint.hidden=off
 if(!hint.hidden)textIfChanged('arrayHint',portal?'F　启阵 · 选择去向':landed?(f.motor.blocked?'前方止步　·　换个方向或按 F 起剑':'WASD　行走　·　Shift　快走　·　F　起剑'):landing?'F　取消停靠':'F　停靠 · '+restNames[stop])
 textIfChanged('place',portal?'传送法阵':landed?'已停靠　'+restNames[f.focus]:arrival(f.pos)??near)
 textIfChanged('poi',to?to+'　'+meters+' m':'')
}

export function book(s:Journey){
 $('chapterMark').textContent=s.step===8?'终':s.step?'续':''
 $('book').innerHTML=chapters.slice(0,s.step+1).reverse().map((c,k)=>{
    const i=s.step-k
    return '<article><b>'+String(i+1).padStart(2,'0')+'　'+c+'</b><p>'+journal[i]+'</p></article>'
 }).join('')
 $('invite').hidden=!s.save.unlocked||s.step===7
 $('invite').textContent=s.partner?'独自云游':'邀她同行'
 $('toShore').textContent=s.busy?'回到当下':s.step===8?'返回广场':'循迹 · '+chapters[s.step]
 $('retell').hidden=true;$('replay').hidden=s.step===0
 $('replay').textContent='重温故事'
 $('book').scrollTop=0
}
export function storyHud(s:Journey,words:boolean,hidden:boolean){
 const sentence=words?s.lastLine:''
 const prompt=s.hint
 const show=s.guided||s.water&&s.step>0||s.east||s.byWhale&&s.step>1||s.byGate&&s.step===5
 $('itinerary').hidden=hidden||!show||!prompt
 textIfChanged('act','第十三声　·　'+chapters[s.step])
 textIfChanged('intent',prompt)
 $('say').hidden=hidden||!sentence
 textIfChanged('say',sentence)
 $('say').classList.toggle('overWater',s.water&&s.step<7)
 $('ui').classList.toggle('reading',!!sentence&&!hidden)
}
