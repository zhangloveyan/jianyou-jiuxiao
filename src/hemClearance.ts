import * as T from 'three'
import {V} from './forms'

// The boot, knee and upper thigh move on the production leg rig. Work in
// sword coordinates after skinning. Only the rigged textile layers move.
const guardCode=`
 attribute float woven;
 uniform vec3 legs[6];
 void avoid(inout vec3 v,vec3 a,vec3 b,float r1,float r2,vec3 n){
   vec3 ab=b-a;
   float k=clamp(dot(v-a,ab)/dot(ab,ab),0.,1.);
   vec3 diff=v-(a+ab*k);
   float proj=dot(diff,n);
   float radius=mix(r1,r2,k);
   float dist=length(diff);
   float over=radius-dist;
   if(over>-.014){
     float overlap=max(over,0.)+pow(max(0.,.014-abs(over)),2.)/.056;
     vec3 outDir=normalize(n*(1.2-min(1.,proj/radius))+diff/radius);
     float u=dot(diff,outDir);
     float amount=-u+sqrt(max(0.,u*u+overlap*(overlap+2.*dist)));
     v+=outDir*min(amount,.098)*smoothstep(-.014,.002,over);
   }
 }
 vec3 freeHem(vec3 p){
   if(abs(woven)<.5)return p;
   vec3 n=abs(woven)<1.5?vec3(woven,0.,0.):vec3(0.,0.,sign(woven));
   vec3 v=p;
   for(int j=0;j<2;j++){
      int i=j*3;
      avoid(v,legs[i],legs[i+1],.09,.061,n);
      avoid(v,legs[i+1],legs[i+2],.061,.041,n);
   }
   float guard=smoothstep(.27,.49,v.z)*(1.-smoothstep(.94,1.05,v.z));
   float sword=1.-smoothstep(.124+.18*guard,.188+.18*guard,abs(v.x));
   v.y+=max(.054+.05*guard-v.y,0.)*sword;
   return mix(p,v,1.-smoothstep(.79,.958,p.y));
 }
`
export function guard(root:T.Group,rig:Map<string,T.Bone>){
 const legs=Array.from({length:6},()=>V()),joints=['ThighL1','KneeL1','AnkleL1','Thigh1','Knee1','Ankle1'].map(n=>rig.get(n)!)
 const toSword=new T.Matrix4()
 const patch=new Set<T.Material>()
 const types:Record<string,number>={HemL:-1,HemR:1,Apron:-2,HemC:2,Over:2,Ribbon:2}
 root.traverse(o=>{
   if(!(o instanceof T.SkinnedMesh)||!o.name.startsWith('C_'))return
   const geo=o.geometry,index=geo.attributes.skinIndex,weights=geo.attributes.skinWeight
   const mask=new Float32Array(index.count)
   for(let i=0;i<index.count;i++){
     for(let j=0;j<4;j++){
       if(weights.getComponent(i,j)<.01)break
       const name=o.skeleton.bones[index.getComponent(i,j)].name.slice(0,-1)
       if(types[name]){mask[i]=types[name];break}
     }
   }
   if(!mask.some(Boolean))return
   geo.setAttribute('woven',new T.BufferAttribute(mask,1))
   const mat=o.material as T.Material
   if(!patch.has(mat)){
     mat.onBeforeCompile=shader=>{
       shader.uniforms.legs={value:legs}
       shader.vertexShader=guardCode+shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\n transformed=freeHem(transformed);')
     }
     mat.customProgramCacheKey=()=> 'qinglan-clearance'
     patch.add(mat)
   }
 })
 function pose(){
   root.updateWorldMatrix(true,false)
   toSword.copy(root.matrixWorld).invert()
   for(let i=0;i<6;i++)joints[i].getWorldPosition(legs[i]).applyMatrix4(toSword)
 }
 return pose
}
