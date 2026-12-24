import * as T from 'three'
import {shade,solid,V} from '../forms'
import {hulls} from '../land'
import {shapes} from '../qiyun/buildings'
import {courtBounds} from '../qiyun/flight'
import {Kit} from '../qiyun/kit'
import {atlas,gilded} from '../qiyun/surfaces'
import {Garden} from './garden'
import {ground,observatory,satellites} from './halls'
import {setting,causeways,skyways} from './bridges'

export function makeWorld(scene:T.Scene){
 const first=scene.children.length
 hulls.push(...courtBounds(false))
 const list=shapes()
 Object.assign(list[3],{x:-2,y:298.16,z:-6})
 const meshes:T.Mesh[]=list.map(piece=>{
    const mesh=new T.Mesh(piece.geometry[0],solid)
    mesh.name=piece.name
    mesh.position.set(piece.x,piece.y,piece.z);scene.add(mesh)
    return mesh
 })
 function group(name:string,build:(b:Kit)=>void,detail=false){
    const b=new Kit(detail);build(b)
    const m=new T.Mesh(b.buffer(),solid)
    m.name=name;meshes.push(m);scene.add(m)
    return m
 }
 const rock=new Garden(scene)
 rock.ridge();rock.islands()
 group('天池东台 · 山间亭廊',ground)
 group('玉虹长桥',causeways)
 const gallery=group('临风观星楼',observatory,true)
 const fullGallery=gallery.geometry
 const saved=hulls.length,far=new Kit(false)
 observatory(far);hulls.length=saved
 const compactGallery=far.buffer(),target=V(-296,604,-501)
 group('五重藏经塔 · 西亭',satellites)
 group('浮玉阶与凌虚桥',skyways)
 group('垂晶穹架',b=>{
   setting(b,-282,444,-482,111,80,103)
   setting(b,-44,480,-526,45,42,74)
   setting(b,-492,509,-563,35,31,62)
   setting(b,363,427,-485,31,38,64)
 })
 const objects=scene.children.slice(first)
 function finish(renderer:T.WebGLRenderer){
   const mat=gilded(renderer,scene,meshes,atlas())
   mat.fragmentShader=shade+mat.fragmentShader
    .replace('float d=0.;','float d=0.;if(max(abs(clip.x-.5),abs(clip.y-.5))>.497){d=9.*lightAt(q,ndl);}else ')
    .replace('vec3(.13,.86,.97)+vec3(.59,.5,.4)*(rim+l*.57+.18*cos(time*1.65))',
      '(vec3(.02,.41,.64)+vec3(.14,.47,.43)*(.5+.5*n.x)+vec3(.33,.49,.47)*(rim+.56*l+.13*cos(time*1.65))+pow(spec,34.)*.91)')
    .replace('gl_FragColor=vec4(aerial(rgb,wp),1.);',`
     vec3 cool=rgb*vec3(.28,.425,.62);
     if(kind>2.5&&kind<4.5)cool=rgb*.98;
     if(kind>5.5&&albedo.r>.64&&albedo.g>.38)cool+=albedo*vec3(.78,.54,.29);
     rgb=mix(rgb*mix(vec3(1.),vec3(1.09,.83,.76),sunset),cool,night);
     rgb*=1.-rain*.19;
     float side=keySide(n,lit);
     vec3 tint=skyLight(rgb,wp,n,side,albedo);
     if(n.y>.69&&albedo.r>.45&&albedo.b>.365&&wp.y<=362.){
       vec3 paving=albedo*(vec3(.63,.79,.965)+side*vec3(.33,.237,.097));
       float phase=.5+.5*cos(.075*wp.z+.084*wp.x);
       paving*=.926+.055*phase+.09*grain;
       vec2 tile=wp.xz/vec2(4.,3.3);
       vec2 seam=abs(fract(tile+.5)-.5)/max(fwidth(tile),vec2(.01));
       paving*=1.-.133*(1.-smoothstep(.04,.71,min(seam.x,seam.y)));
       paving+=vec3(.017,.012,-.012)*sunset;
       tint=mix(tint,paving,(.36*smoothstep(-55.,130.,wp.z)+.62)*(1.-night));
     }
     if(kind>2.5&&kind<4.5)tint=mix(tint,rgb+albedo*.16,night);
     if(n.y>.86&&kind>1.5&&kind<2.5)tint*=mix(1.,.78+.245*(.5+.5*cos(wp.z*.067)),night);
     if(kind>5.5&&albedo.r>albedo.b+.12)tint+=albedo*vec3(.44,.32,.21)*night;
     rgb=softLight(rgb,tint,wp);
     gl_FragColor=vec4(aerial(rgb+flash*.28,wp),1.);`)
   meshes.forEach(o=>o.material=mat)
 }
 function update(cam:T.Camera){
   gallery.geometry=cam.position.distanceToSquared(target)>490**2?compactGallery:fullGallery
   for(let i=0;i<list.length;i++){
     const m=meshes[i],item=list[i]
     m.geometry=item.geometry[cam.position.distanceToSquared(m.position)>item.range**2?1:0]
   }
 }
 return {objects,meshes,finish,update}
}
