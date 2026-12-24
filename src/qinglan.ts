import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {env,V} from './forms'
import {bindFlight} from './posture'
import {bindHair} from './hair'
import {guard} from './hemClearance'
import {streamers} from './gauze'

// Keep C's authored albedo, brows, hair masks and metal response. The sky and
// terrain use custom shaders, so the physically lit rider has its own daylight rig.
function portraitLight(root:T.Group) {
 const sky=new T.HemisphereLight(0xeef5ff,0xffe3d0,2)
 const key=new T.DirectionalLight(0xfff3e8,1.45)
 const rim=new T.DirectionalLight(0xffd5a7,1.62)
 const fill=new T.DirectionalLight(0xd4edff,.78)
 // Keep the soft fill in local space so the face is readable when backlit.
 fill.position.set(.32,.59,-1)
 rim.position.set(-.8,.34,.62)
 root.add(sky,key,key.target,rim,rim.target,fill,fill.target)
 const day=new T.Color(0xfff3e8),gold=new T.Color(0xffbd8b),moon=new T.Color(0xb9d6ff)
 const bounce=new T.Color(0xffe3d0),blue=new T.Color(0x657eb8)
 const inverse=new T.Quaternion()
 return ()=>{
    const night=env.night.value, dusk=env.sunset.value, rain=env.rain.value, lightning=env.flash.value
    inverse.copy(root.parent!.quaternion).invert()
    key.position.copy(env.sun.value).applyQuaternion(inverse)
    // Three derives a hemisphere light's axis from its world position.
    sky.position.copy(root.parent!.position).negate()
    sky.position.y+=1
    sky.position.applyQuaternion(inverse)
    key.color.copy(day).lerp(gold,dusk).lerp(moon,night)
    sky.groundColor.copy(bounce).lerp(blue,night)
    sky.intensity=2.10-.84*night-.47*rain+lightning*2
    key.intensity=1.52-.72*night-1.02*rain
    rim.intensity=1.53+.22*dusk-.64*night-.55*rain
    rim.color.copy(gold).lerp(moon,night)
    fill.intensity=.94-.27*night
 }
}

// Adjust the cool dyed fabric in linear light while leaving skin, gilt and gauze intact.
// Share one uniform among both sides and the profile of the existing atlas.
function silkDye(root:T.Group){
 const tone={value:0},seen=new Set<T.Material>()
 root.traverse(mesh=>{
   if(!(mesh instanceof T.SkinnedMesh))return
   const mat=mesh.material as T.MeshStandardMaterial
   if(!mat.name.startsWith('Brocade')||seen.has(mat))return
   seen.add(mat)
   const compile=mat.onBeforeCompile,base=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>base+'-silk'
   mat.onBeforeCompile=(shader,renderer)=>{
     compile.call(mat,shader,renderer)
     shader.uniforms.silkTone=tone
     shader.fragmentShader='uniform float silkTone;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(silkTone>.5){
          vec3 c=diffuseColor.rgb;
          float v=dot(c,vec3(.22,.66,.12));
          float mask=smoothstep(.025,.19,(c.b-c.r)/(.014+v))*(1.-smoothstep(.45,.8,v));
          vec3 tint=silkTone<1.5?vec3(.49,.72,.85):silkTone<2.5?vec3(.51,.031,.046):vec3(.237,.084,.40);
          vec3 dyed=tint*pow(max(.0001,v*6.4),.77)+.16*c;
          diffuseColor.rgb=mix(c,dyed,mask);
          totalEmissiveRadiance=mix(totalEmissiveRadiance,.17*dyed,mask);
        }`)
   }
 })
 return (index:number)=>{tone.value=index}
}
export async function loadQinglan(msaa:boolean,onProgress?:(event:ProgressEvent)=>void){
 const {scene:root}=await new GLTFLoader().loadAsync('/qinglan-c.glb',onProgress)
 const joints=new Map<string,T.Bone>()
 root.traverse(node=>{
    if(node instanceof T.SkinnedMesh){
       // Avoid computing a CPU-skinned bounding sphere each time the pose changes.
       node.frustumCulled=false
       const mat=node.material as T.MeshStandardMaterial
       if(mat.map)mat.map.anisotropy=4
       // The shoulder and leg plates were baked from a brighter exposure.
       if(mat.name.startsWith('Skin')){
          mat.color.multiplyScalar(.85)
          mat.emissive.multiplyScalar(.86)
       }
       if(mat.alphaTest>0)mat.alphaToCoverage=msaa
    }
    if(node instanceof T.Bone)joints.set(node.name,node)
 })
 const pose=bindFlight(joints),light=portraitLight(root),hair=bindHair(root,joints,msaa)
 const clear=guard(root,joints),gauze=streamers(joints.get('Balance')!,joints)
 const palm=joints.get('PalmTip')!,point=V()
 function update(...args:Parameters<typeof pose>){
    const {air,dt}=pose(...args)
    clear();gauze.update(args[0],dt,air)
    hair.update(args[0],args[1],args[2],args[4]??0,args[5]??0)
    light()
    const ground=args[6]?.ground??0
    shade.visible=ground>.92
    if(shade.visible){
       const motor=args[6]?.motor
       if(motor&&ground===1){
          // Use solved contacts directly in character space. No bone-tree
          // update or matrix inversion per shoe. Tilt the shadow on the arch.
          const {x,z,a}=motor.root,c=Math.cos(a),s=Math.sin(a)
          for(let i=0;i<2;i++){
             const foot=motor.feet[i],dx=foot.x-x,dz=foot.z-z,shoe=i?shoeB:shoeA
             shoe.set(dx*c+dz*s,foot.y,dz*c-dx*s)
          }
          const slope=motor.slope
          if(slope)shade.quaternion.setFromUnitVectors(up,normal.set(-slope*c,1,slope*s).normalize()).multiply(flat)
          else shade.quaternion.copy(flat)
       }else{
          root.updateWorldMatrix(true,false)
          inv.copy(root.matrixWorld).invert()
          joints.get('AnkleL1')!.getWorldPosition(shoeA).applyMatrix4(inv)
          joints.get('Ankle1')!.getWorldPosition(shoeB).applyMatrix4(inv)
          shade.quaternion.copy(flat)
       }
       shade.material.uniforms.alpha.value=(ground-.92)*12.5
    }
 }
 // Contact shadows follow both planted shoes in local space, one cheap transparent draw.
 const shoeA=V(),shoeB=V(),inv=new T.Matrix4()
 const shade=new T.Mesh(new T.PlaneGeometry(1.48,1.86),new T.ShaderMaterial({
   depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,
   uniforms:{shoeA:{value:shoeA},shoeB:{value:shoeB},alpha:{value:0}},
   vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform vec3 shoeA,shoeB;uniform float alpha;
    float contact(vec3 ankle){
      vec2 d=(p-vec2(ankle.x,-ankle.z+.05))*vec2(11.,5.7);
      return .46*exp(-dot(d,d)*.73)*exp(-max(0.,ankle.y-.15)*17.);
    }
    void main(){gl_FragColor=vec4(.048,.078,.118,alpha*min(.68,contact(shoeA)+contact(shoeB)+.23*exp(-10.*dot(p,p))));}`
 }))
 shade.rotation.x=-Math.PI/2;shade.position.y=.012;shade.renderOrder=1;shade.visible=false;root.add(shade)
 const flat=shade.quaternion.clone(),up=V(0,1,0),normal=V()
 const neck=joints.get('Neck')!,target=V()
 return {root,update,selectDye:silkDye(root),selectHair:hair.select,selectGauze:gauze.show,tip:()=>palm.getWorldPosition(point),portrait:()=>neck.localToWorld(target.set(0,.038,-.018))}
}
export type Qinglan=Awaited<ReturnType<typeof loadQinglan>>
