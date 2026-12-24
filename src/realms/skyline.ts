import * as T from 'three'
import {Batch,V} from '../forms'

// Reuse the carved outline including both moored boats. A distant island
// needs a single draw, no local shadow lookup and no transparent passes.
// The bins and remapping tables are discarded immediately after loading.
export function skyline(scene:T.Scene,root:T.Group,relief:T.Mesh,kept:number){
 const out=new Batch(),p=V()
 for(const part of root.children){
   if(part instanceof T.Points){
     // Each tuft has one broad crown and four smaller clusters.
     const {position,hue,diam}=part.geometry.attributes
     for(let i=0;i<position.count;i+=20){
       const c=(hue.getX(i)*255<<16)|(hue.getY(i)*255<<8)|Math.round(hue.getZ(i)*255)
       const d=diam.getX(i)*.83
       out.oval(position.getX(i),position.getY(i),position.getZ(i),d,d*.53,d,c,5,2)
     }
   }
   if(!(part instanceof T.Mesh))continue
   const g=part.geometry as T.BufferGeometry
   const {position,dye}=g.attributes
   const cells=new Map<number,number>(),ids=new Int32Array(position.count).fill(-1)
   const mesh=g.index!.array,n=part===relief?kept:mesh.length
   const {round}=Math
   const point=(i:number)=>{
     if(ids[i]!==-1)return ids[i]
     p.fromBufferAttribute(position,i).applyMatrix4(part.matrix)
     const key=round(p.x*.68)+256*(round(p.y*.68)+256*round(p.z*.68))
     let j=cells.get(key)
     if(j===undefined){
       const c=dye.array,k=4*i
       out.rock=!!c[k+3]
       j=out.point(p,(c[k]<<16)|(c[k+1]<<8)|c[k+2])
       cells.set(key,j)
     }
     return ids[i]=j
   }
   for(let i=0;i<n;i+=3){
     const a=point(mesh[i]),b=point(mesh[i+1]),c=point(mesh[i+2])
     if(a!==b&&a!==c&&b!==c)out.i.push(a,b,c)
   }
   out.rock=false
 }
 const far=out.mesh(scene)
 far.name=root.name+' · 远景'
 far.position.copy(root.position)
 far.updateMatrixWorld(true)
 far.matrixAutoUpdate=far.matrixWorldAutoUpdate=far.visible=false
 return far
}
