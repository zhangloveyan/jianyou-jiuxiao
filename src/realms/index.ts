import * as T from 'three'
import {solid,smooth} from '../forms'
import {skyJunk} from '../skyfolk'
import {skyline} from './skyline'
import {gateway} from './gate'
import {buildIsland} from './islands'
import {gateAt,gateScale,sanctuaries,type Sanctuary} from './layout'
import {engraving,sigilMap,lightColumns} from './sigil'
import {Relief,stoneLight} from './relief'

export function buildRealms(scene:T.Scene){
 const berth=new T.Scene()
 skyJunk(berth)
 const ship=berth.children[0] as T.Mesh
 function place(site?:Sanctuary){
   const root=new T.Group(),details=new T.Group()
   root.add(details)
   root.position.copy(site?.at??gateAt)
   root.scale.setScalar(site?1:gateScale)
   root.name=site?.name??'天门 · 通天神阙'
   const carving=new Relief(site?.id===5?.42:site?.id===4?.47:site?.62:1.96)
   if(site)buildIsland(details,carving,site,ship)
   else gateway(details,carving)
   lightColumns(details)
   const {geo,kept}=carving.levels()
   const masonry=new T.Mesh(geo,solid)
   masonry.name=root.name;root.add(masonry)
   // Keep the rock foundation, trees, sails and the inlaid compass when
   // distant. Group the emissive effects to cull them without traversing.
   for(const o of details.children.slice()){
     if(o instanceof T.Mesh&&o.material===solid||
        o instanceof T.Points&&!o.material.transparent||
        o instanceof T.Mesh&&o.material.uniforms?.mask===sigilMap)root.add(o)
   }
   scene.add(root)
   root.updateMatrixWorld(true)
   root.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false})
   const bounds=new T.Sphere(root.position.clone(),site?92:gateScale*580)
   const distant=site?skyline(scene,root,masonry,kept):null
   const near=site?206:1470
   return {root,masonry,details,kept,bounds,near,distant,far:site?2200:3350}
 }
 const sites=[place(),...sanctuaries.map(place)]
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 // Thin the silhouette into the mist on the climb out of the lower valley.
 // A common screen-space threshold keeps overlapping carvings in register.
 const reveal={value:1}
 function distantGate(root:T.Group){
   root.traverse(o=>{
     if(!(o instanceof T.Mesh||o instanceof T.Points))return
     const m=o.material as T.ShaderMaterial
     m.uniforms={...m.uniforms,reveal}
     const body=m.transparent?'gl_FragColor.a*=reveal*reveal;':`
       if(reveal<1.){
         float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
         if(grain>reveal)discard;
         gl_FragColor.rgb=mix(haze,gl_FragColor.rgb,reveal);
       }`
     m.fragmentShader='uniform float reveal;\n'+m.fragmentShader.replace(/}\s*$/,body+'}')
   })
 }
 function finish(r:T.WebGLRenderer,tiles:T.ShaderMaterial){
   sigilMap.value=engraving(r)
   for(const {masonry} of sites)masonry.material=stoneLight(r,tiles,masonry,masonry===sites[0].masonry)
   distantGate(sites[0].root)
 }
 function update(cam:T.Camera,quality:number){
   cam.updateMatrixWorld()
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const bias=quality===0?.77:quality===2?1.22:1
   const d=cam.position.distanceTo(gateAt)
   const altitude=smooth(472,725,cam.position.y)
   const limit=1320+980*altitude+455*smooth(345,833,cam.position.x)
   reveal.value=1-smooth(limit-452,limit,d)
   for(const s of sites){
     const d2=cam.position.distanceToSquared(s.root.position)
     const visible=(s!==sites[0]||reveal.value>0)&&d2<s.far*s.far&&(cam.position.y<155||frustum.intersectsSphere(s.bounds))
     if(s.distant){
       const swap=bias*(s.distant.visible?332:358)
       s.distant.visible=visible&&d2>swap*swap
     }
     s.root.visible=visible&&!s.distant?.visible
     if(!s.root.visible)continue
     const range=s.near*bias*(s.details.visible?1.06:1)
     const near=d2<range*range
     if(near===s.details.visible)continue
     s.details.visible=near
     s.masonry.geometry.setDrawRange(0,near?Infinity:s.kept)
   }
 }
 return {sites,finish,update}
}
