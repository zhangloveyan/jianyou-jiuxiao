// Bake same-level walking areas from the detailed meshes, never at game startup.
// Each record contains [first Z, last Z, left X, right X, ...] in eighths
// of a metre. Consecutive equal rows share the same record.
import {Scene,Matrix4,Vector3,Box3,Mesh,InstancedMesh} from 'three'
import {makeLand,rests,restNames,resolve} from '../src/land'
import {buildRealms} from '../src/realms'
import {makeWorld} from '../src/yunque/world'
import {writeFileSync} from 'node:fs'
const scene=new Scene()
makeLand(scene);makeWorld(scene);buildRealms(scene);scene.updateMatrixWorld(true)

const {min,max,abs,round,ceil,floor}=Math,S=8
// Search windows only. The deck perimeter, holes and solids come from triangles.
// The curved bridge and the magic circle use analytical surfaces.
const windows=[
 [-59,59,-8,88],[-29,33,-37,27],[-56,56,-56,56],[-12,10,-17,4],
 [-42,32,-61,8],[-39,37,-55,20],[-42,42,-74,18],null,[-57,57,-57,10],
 [-56,56,-58,9],null,[-22,22,-38,6]
]
const mat=new Matrix4(),box=new Box3(),point=new Vector3()
function bake(id:number,range:number[]){
 const q=rests[id], [l,r,t,b]=range.map(x=>x*S),w=r-l+1,h=b-t+1
 const support=new Uint8Array(w*h),solid=new Uint8Array(w*h)
 const area=new Box3(new Vector3(q.x+l/S,q.y-.05,q.z+t/S),new Vector3(q.x+r/S,q.y+2.65,q.z+b/S))
 const put=(map:Uint8Array,x:number,z:number)=>{
   if(x>=0&&x<w&&z>=0&&z<h)map[z*w+x]=1
 }
 // Draw the edges too. Even a vertical railing or a very thin pillar
 // must survive the projection to the horizontal walk surface.
 function edge(ax:number,az:number,bx:number,bz:number){
    const n=max(1,ceil(max(abs(bx-ax),abs(bz-az))*2))
    for(let j=0;j<=n;j++)put(solid,round(ax+(bx-ax)*j/n),round(az+(bz-az)*j/n))
 }
 function project(a:Vector3,b:Vector3,c:Vector3){
   const low=min(a.y,b.y,c.y),high=max(a.y,b.y,c.y)
   if(high<-.04||low>2.65)return
   const wall=high>.006
   if(!wall&&low<-.04)return
   const ax=a.x,az=a.z,bx=b.x,bz=b.z,cx=c.x,cz=c.z
   if(wall){
     edge(ax,az,bx,bz);edge(bx,bz,cx,cz);edge(cx,cz,ax,az)
   }
   const d=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
   if(abs(d)<1e-8)return
   const x0=max(0,ceil(min(ax,bx,cx))),x1=min(w-1,floor(max(ax,bx,cx)))
   const z0=max(0,ceil(min(az,bz,cz))),z1=min(h-1,floor(max(az,bz,cz)))
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
     const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/d,v=((z-az)*(bx-ax)-(x-ax)*(bz-az))/d
     if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)put(wall?solid:support,x,z)
   }
 }
 const va=new Vector3(),vb=new Vector3(),vc=new Vector3()
 scene.traverse(o=>{
   if(!(o instanceof Mesh)||o.material.transparent||o.name.includes('远景'))return
   const g=o.geometry, pos=g.attributes.position,idx=g.index?.array
   if(!pos)return
   if(!g.boundingBox)g.computeBoundingBox()
   for(let inst=0;inst<(o instanceof InstancedMesh?o.count:1);inst++){
     if(o instanceof InstancedMesh){o.getMatrixAt(inst,mat);mat.premultiply(o.matrixWorld)}else mat.copy(o.matrixWorld)
     if(!box.copy(g.boundingBox!).applyMatrix4(mat).intersectsBox(area))continue
     const at=(p:Vector3,i:number)=>{
       p.fromBufferAttribute(pos,idx?idx[i]:i).applyMatrix4(mat).sub(q)
       p.x=p.x*S-l;p.z=p.z*S-t
       return p
     }
     for(let j=0;j<(idx?idx.length:pos.count);j+=3){
       const a=at(va,j),b=at(vb,j+1),c=at(vc,j+2)
       if(min(a.x,b.x,c.x)>=w||max(a.x,b.x,c.x)<0||min(a.z,b.z,c.z)>=h||max(a.z,b.z,c.z)<0)continue
       project(a,b,c)
     }
   }
 })
 // The jetty has 4 cm seams between consecutive 1.49 m boards.
 if(id===5)for(let k=w;k<support.length-w;k++)if(support[k-w]&&support[k+w])support[k]=1
 const safe=new Uint8Array(w*h)
 // Inset for sleeves, long hair, boots and the curved path of the hips.
 // Keep clear of the game's separate flying hulls when mounting again.
 const pad=6
 for(let z=pad;z<h-pad;z++)next:for(let x=pad;x<w-pad;x++){
    const k=z*w+x
    if(!support[k]||solid[k])continue
    for(let dz=-pad;dz<=pad;dz++)for(let dx=-pad;dx<=pad;dx++){
       if(dx*dx+dz*dz>pad*pad)continue
       const j=k+dz*w+dx
       if(!support[j]||solid[j])continue next
    }
    point.set(q.x+(x+l)/S,q.y+.85+(id===6?.45:id===8?.12:0),q.z+(z+t)/S)
    if(!resolve(point))safe[k]=1
 }
 const seed=-t*w-l,queue=[seed]
 if(!safe[seed]){
   const near=Array.from(safe.keys()).filter(i=>safe[i]).sort((a,b)=>dist(a)-dist(b))
   function dist(k:number){return (k%w+l)**2+(floor(k/w)+t)**2}
   console.warn(restNames[id], 'unsafe spawn',near.length,near.length?[near[0]%w+l,floor(near[0]/w)+t]:[])
   return []
 }
 safe[seed]=2
 for(let j=0;j<queue.length;j++){
   const k=queue[j]
   for(const d of [1,-1,w,-w])if(safe[k+d]===1){safe[k+d]=2;queue.push(k+d)}
 }
 const spans:number[][]=[]
 for(let z=0;z<h;z++){
   const line=[z+t,z+t]
   for(let x=0;x<w;x++)if(safe[z*w+x]===2){
     line.push(x+l)
     while(safe[z*w+x+1]===2)x++
     line.push(x+l)
   }
   if(line.length===2)continue
   const prev=spans.at(-1)
   if(prev&&prev[1]===z+t-1&&prev.length===line.length&&line.every((n,i)=>i<2||prev[i]===n))prev[1]=z+t
   else spans.push(line)
 }
 console.log(restNames[id],(queue.length/S**2).toFixed(1),'m2',spans.length,'strips',spans.find(row=>row[0]<=0&&row[1]>=0)?.join(','))
 return spans
}
const data=windows.map((range,id)=>range?bake(id,range):[])
if(data.some((rows,i)=>windows[i]&&!rows.length))throw new Error('Inspect unsafe landings before updating the bake.')
writeFileSync('src/walkAreas.json','[\n'+data.map(rows=>JSON.stringify(rows)).join(',\n')+'\n]\n')
