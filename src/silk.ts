import * as T from 'three'
import {Batch,V,Vec,sin,cos,abs,smooth,mix,blend,tint} from './forms'

// Layered split skirt. The upper panels fit the hips; bias-cut hems respond to the moving air.
export function skirt(parent:T.Group,style:number,colors:number[]){
 const [main,dark,light,accent,metal]=colors
 const b=new Batch()
 const layers:{pos:T.BufferAttribute;geo:T.BufferGeometry;s:number;l:number}[]=[]
 const n=18,m=24
 for(const s of [-1,1])for(let l=0;l<3;l++){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
       const f=j/m,u=i/n
       const border=i===0||i===n||j===m
       const line=(i===2||i===n-2||j===m-2)
       const fabric=l===0?blend(light,style===1?0x86b6dd:main,.28*f):l===1?main:dark
       const motif=smooth(.6,1,f)*smooth(.52,1,cos(19*u+sin(f*17)*1.7))
       const dye=tint(blend(fabric,accent,motif*.4),.95+.09*cos(17*u+1.3*sin(6*f))-.12*f)
       const id=b.vertex(0,0,0,border?metal:line?blend(dye,metal,.43):dye)
       if(i&&j)b.quad(id-n-2,id-n-1,id,id-1)
    }
    const mesh=b.mesh(parent);mesh.frustumCulled=false
    const pos=mesh.geometry.attributes.position as T.BufferAttribute
    pos.setUsage(T.DynamicDrawUsage)
    layers.push({s,l,pos,geo:mesh.geometry})
 }
 return (t:number,sp:number,bank:number,wind:number)=>{
   for(const {pos,geo,s,l} of layers){
      for(let j=0;j<=m;j++){
         const f=j/m,f2=f*f,a=1.7*t+s*1.3-5*f
         for(let i=0;i<=n;i++){
           const u=i/n
           const hem=l===0?.736+.22*u+.092*sin(5.6*u): l===1?.511+.241*u:.384+.159*u
           const len=(hem+.042*s+.027*sin(u*5.8))*(style===1?1.09:1)
           const beta=l===0?mix(-.305,2.21,u)+.19*f2:l===1?mix(.186,2.14,u)+f*.66:mix(-.25,1.57,u)+f*.76
           const pleat=.023*sin(19*u+f*2+sin(a)*.57)*f
           const offset=.011*l
           const flow=(.171+sp*.52+wind*.23)*f2
           const width=.156+.048*smooth(0,.25,f)+.114*f+offset+pleat
           const x=s*width*sin(beta)-.174*bank*f2+.05*f2*sin(a+.67*u)
           const y=1.015-f*len+.08*f2*(u+sin(a)*.4)+flow*.2+.033*f2*sin(a+4.*u)
           let z=-cos(beta)*(.139+offset+.061*smooth(0,.57,f)+pleat)-.019*f+flow*(.19+1.34*u)
           // Let the fabric rest on the leading knee and wrap toward the heel.
           const front=1-smooth(.13,.229,abs(x+.048))
           const knee=.135+.097*smooth(0,.59,1-y)+.013*l-.057*smooth(.63,.85,1-y)
           z=mix(z,Math.min(z,-knee+pleat+.016*s),front*(1-smooth(.72,1.47,beta)))
           pos.setXYZ(j*(n+1)+i,x,y,z)
         }
      }
      geo.computeVertexNormals();pos.needsUpdate=true
   }
 }
}
