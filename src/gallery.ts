import * as T from 'three'
import {V,clamp,env} from './forms'
import {daylight} from './air'
import type {rider} from './hero'
import {$} from './ui'

// Reparent the one skinned rider. Cache a defocused view of the real courtyards
// once per lighting/size change, keeping all world simulation out of this loop.
export function gallery(world:T.Scene,hero:ReturnType<typeof rider>,renderer:T.WebGLRenderer,exclude:T.Object3D[]){
 const stage=new T.Scene(),cam=new T.PerspectiveCamera(25,1,.035,72)
 const landscape=new T.PerspectiveCamera(56,1,.2,7500)
 const rt=new T.WebGLRenderTarget(640,360,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,depthTest:false,uniforms:{card:{value:rt.texture},...env},
   vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,.999,1.);}`,
   fragmentShader:`varying vec2 q;uniform sampler2D card;uniform float night,sunset;
   void main(){
      vec3 c=textureLod(card,q,2.56).rgb;
      vec3 mist=mix(vec3(.78,.91,.95),vec3(.18,.26,.47),night);
      mist=mix(mist,vec3(1.,.75,.58),sunset);
      c=mix(c,mist,.18+.32*(1.-smoothstep(.2,.71,q.y)));
      c*=1.-.22*dot(q-.55,q-.55);
      gl_FragColor=vec4(c,1.);
   }`
 }))
 bg.frustumCulled=false;bg.renderOrder=-9;stage.add(bg)
 const slab=new T.Mesh(new T.CylinderGeometry(2,1.87,.18,80),new T.ShaderMaterial({
   uniforms:{...env,rock:{value:env.rock.value},floating:{value:0}},
   vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 p;uniform float night,sunset,floating;uniform sampler2D rock;
    float ring(float d,float s){return 1.-smoothstep(s,s+fwidth(d),abs(d));}
    void main(){
     float r=length(p.xz),t=atan(p.z,p.x),a=mod(t,.785398)-.392699;
     vec3 c=mix(vec3(.73,.84,.85),vec3(.95,.96,.96),texture2D(rock,p.xz*.24).y);
     float v=ring(r-1.94,.021)+ring(r-1.8,.008)+ring(r-1.47,.006)+ring(r-.68,.006);
     v+=ring(r*cos(a)-1.35,.01)+ring(abs(r*sin(a))+.45*abs(r-1.52)-.14,.012);
     if(p.y<.089)c=mix(vec3(.13,.36,.41),vec3(.9,.66,.35),ring(p.y+.01,.011));
     else c=mix(c,vec3(.78,.55,.26),min(v,1.));
     float shade=exp(-r*r*4.)*.29+(1.-floating)*.33*exp(-r*r*36.);
     c*=mix(vec3(1.),vec3(.37,.57,.86),night)*mix(vec3(1.),vec3(1.,.81,.65),sunset);
     gl_FragColor=vec4(c*(1.-shade),1.);
   }`
 }))
 slab.position.y=-.09;stage.add(slab)
 let head=0,tilt=0,height=.91,distance=6.02,last='',view=0,sky='day',wind=1,fly=false
 const feet={ground:1}
 function sync(){
    for(const [name,on] of Object.entries({sky,wind,pose:fly?'fly':'idle',view})){
      for(const el of $('gallery').querySelectorAll<HTMLElement>('[data-'+name+']')){
        const hit=el.dataset[name]===String(on)
        el.classList.toggle('active',hit);el.setAttribute('aria-pressed',String(hit))
      }
    }
 }
 function frameView(index:number){
   view=index
   if(view!==4){
     head=view===3?Math.PI:view===2?.1:.24
     tilt=view===2?.005:.057
     distance=[6.16,2.67,1.11,6.16][view]
     height=[.9,1.39,1.595,.9][view]
   }
   sync()
 }
 function start(){
   last='';stage.add(hero.root);hero.root.position.set(0,0,0)
   $('gallery').classList.remove('bare')
   $('gEquip').append($('equipment'))
   $('gallery').hidden=false;$('ui').classList.add('viewing')
   frameView(0)
 }
 function end(){
   world.add(hero.root);$('sEquip').append($('equipment'))
   $('gallery').hidden=true;$('ui').classList.remove('viewing')
   hero.sword?.unfold(1)
 }
 function pick(d:DOMStringMap){
   if(d.view){frameView(+d.view);if(view===4){head=.82;tilt=.12;distance=5.62;height=1.06}}
   else if(d.sky)sky=d.sky
   else if(d.wind)wind=+d.wind
   else if(d.pose||d.sword){fly=!!d.sword||d.pose==='fly';if(d.sword)frameView(0)}
   else if(d.id==='hideGallery')$('gallery').classList.toggle('bare')
   sync()
 }
 function drag(dx:number,dy:number,pan=false){
    if(view!==4)frameView(4)
    if(pan)height=clamp(height+dy*.0014*distance,.05,1.98)
    else{head+=dx*.009;tilt=clamp(tilt+dy*.006,-.32,.96)}
 }
 function zoom(delta:number){
    if(view!==4)frameView(4)
    distance=clamp(distance*Math.exp(Math.sign(delta)*.119),.71,10)
 }
 function render(t:number){
   const w=innerWidth,h=innerHeight,aspect=w/h,portrait=w<=570
   daylight(0,sky,0,0,true)
   const key=sky+w+'x'+h
   if(last!==key){
     last=key
     landscape.aspect=aspect;landscape.updateProjectionMatrix()
     landscape.position.set(-86,415,132);landscape.lookAt(101,389,-190)
     rt.setSize(Math.round(400*aspect),400)
     const visible=exclude.map(obj=>obj.visible)
     for(const obj of exclude)obj.visible=false
     renderer.setRenderTarget(rt)
     try{renderer.render(world,landscape)}
     finally{renderer.setRenderTarget(null);exclude.forEach((obj,i)=>obj.visible=visible[i])}
   }
   const bare=$('gallery').classList.contains('bare')
   const offset=bare||portrait?0:clamp(.154*aspect, .19,.32)/aspect
   cam.setViewOffset(w,h,-offset*w,(bare?0:portrait?.168:.032)*h,w,h)
   const d=distance*(fly&&distance>5?1.22:1)*(portrait&&!bare?1.69:1)
   const y=height+(fly?.247:0)
   cam.position.set(0,y+d*Math.sin(tilt),-d*Math.cos(tilt));cam.lookAt(0,y,0)
   hero.root.rotation.set(0,head,0);hero.root.position.y=fly?.285+.021*Math.sin(1.65*t):-.002
   hero.sword?.unfold(fly?1:0);hero.sword?.detail(true)
   slab.material.uniforms.floating.value=+fly
   feet.ground=fly?0:1
   hero.update(t,0,[0,.105,.48][wind],0,undefined,0,0,feet)
   renderer.render(stage,cam)
 }
 return {start,end,pick,drag,zoom,render,frameView}
}
