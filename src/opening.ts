// The loading overlay lives in the initial HTML, before Three.js runs. Keep
// DOM references local so removing it also releases the large art layers.
const get=(id:string)=>document.getElementById(id)!
let shown=0
let terrainStarted=0

function specks(target:Element,points:[number,number][],scale:number){
 const fragment=document.createDocumentFragment()
 for(const [i,[x,y]] of points.entries()){
   const sparkle=i%11===0
   const dot=document.createElementNS('http://www.w3.org/2000/svg',sparkle?'use':'circle')
   if(sparkle){
     dot.setAttribute('href','#spark')
     dot.setAttribute('transform',`translate(${x} ${y}) scale(${.34*scale})`)
   }else{
     dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y))
     dot.setAttribute('r',String((.56+i%7*.18)*scale))
     dot.setAttribute('fill',i%3?'#ffdf95':'#c9f9ff')
   }
   dot.setAttribute('opacity',String(.52+i%5*.11))
   fragment.append(dot)
 }
 target.append(fragment)
}

export function startOpening(){
 const dots:[number,number][]=[]
 for(let i=1;i<=108;i++){
   const x=i*661%1672,y=i*i*29%941
   if(y<500&&(x>951||y>225)||y>760&&x>485&&x<1180)continue
   dots.push([x,y])
 }
 specks(get('motes'),dots,1)
 // Give the artwork a paint before the browser creates its WebGL context.
 return checkpoint(2)
}

// Read the actual SVG path just once. The sword follows its tangent. Two
// equal and opposite translations progressively reveal the stationary wake
// without repainting a blurred stroke or running JS for each animation frame.
function flyIn(root:HTMLElement){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!root.animate)return
 const path=root.querySelector<SVGPathElement>('#trail')!
 const length=path.getTotalLength()
 const poses:Keyframe[]=[],clips:Keyframe[]=[],art:Keyframe[]=[]
 const sparks:[number,number][]=[]
 for(let i=0;i<=48;i++){
   const t=i/48,d=t*length
   const p=path.getPointAtLength(d)
   const a=path.getPointAtLength(d-3),b=path.getPointAtLength(d+3)
   const angle=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2
   const x=p.x/1672*100,y=p.y/941*100
   poses.push({transform:`translate3d(${x}%,${y}%,0) rotate(${angle}rad) scale(${1.45-.42*t})`})
   // Keep the cut under the hilt. Uncover the last few sparks at the arch.
   const cut=100-x+.36-Math.max(0,t-.9)*21
   clips.push({transform:`translate3d(-${cut}%,0,0)`})
   art.push({transform:`translate3d(${cut}%,0,0)`})
   if(i>5)for(let j=0;j<2;j++){
     const k=2*i+j
     sparks.push([p.x+Math.sin(k*51)*20,p.y+Math.cos(k*17)*56*(1-t)])
   }
 }
 specks(get('embers'),sparks,.95)
 // Scale only the sweep speed to the work just measured. The homepage
 // always takes over on first render, even if the sword is still in flight.
 const duration=Math.min(920,Math.max(500,(performance.now()-terrainStarted)*.46))
 const timing:KeyframeAnimationOptions={duration,easing:'cubic-bezier(.24,.29,.42,1)',fill:'both'}
 root.querySelector('.sweep-clip')!.animate(clips,timing)
 root.querySelector('.sweep-art')!.animate(art,timing)
 root.querySelector('.comet')!.animate(poses,timing)
}

const reveals=[
 [24,'parting'],[42,'clearing'],[50,'opened'],[68,'alight'],[76,'ascending']
] as const

export function advance(percent:number,label?:string){
 const n=Math.floor(percent)
 if(n<=shown)return
 const root=get('loading')
 if(!root||root.classList.contains('failed'))return
 if(n===42)terrainStarted=performance.now()
 const width=538*n/100
 get('load-fill').setAttribute('width',String(width))
 get('edgeGlow').setAttribute('transform',`translate(${105+width} 37)`)
 get('load-percent').textContent=String(n)
 get('load-gauge').setAttribute('aria-valuenow',String(n))
 if(label)get('load-label').textContent=label
 for(const [at,name] of reveals){
   if(shown<at&&n>=at){
     root.classList.add(name)
     if(name==='ascending')flyIn(root)
   }
 }
 shown=n
}

// Yield after committing the new layers, before the next synchronous geometry
// or shader build. Never wait for a transition or advance on a wall clock.
export function checkpoint(percent:number,label?:string){
 advance(percent,label)
 return new Promise<void>(resolve=>requestAnimationFrame(()=>window.setTimeout(resolve,0)))
}

export function finishOpening(){
 const root=get('loading')
 advance(100)
 get('ui').inert=false
 root.inert=true
 root.classList.add('done')
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){root.remove();return}
 // Fallback also handles a tab hidden during the crossfade.
 const cleanup=window.setTimeout(()=>root.remove(),300)
 root.addEventListener('transitionend',e=>{
   if(e.target===root){
     clearTimeout(cleanup)
     root.remove()
   }
 })
}

export function failOpening(error:unknown){
 const root=get('loading')
 root.className='failed'
 root.setAttribute('role','alert')
 root.textContent='未能加载山河，请检查网络连接和浏览器硬件加速后刷新重试。'
 console.error(error)
}
