import {V, type Vec} from '../forms'

// One set of landmarks for scenery, map selection, collision and story cues.
export const gateAt=V(1330,782,-840), gateScale=1.75
export const atGate=(x:number,y:number,z:number)=>V(x,y,z).multiplyScalar(gateScale).add(gateAt)
export const arrayAt=atGate(0,-139.92,194)
export const sanctuaries=[
  {key:'swordcourt',name:'问剑台',id:2,r:50,at:V(183,418,-317),eye:V(-51,44,116),aim:V(-7,29,0)},
  {key:'elixir',name:'炼丹仙宫',id:4,r:42,at:V(226,299,70),eye:V(-52,39,101),aim:V(-11,20,0)},
  {key:'harbor',name:'灵舟渡口',id:5,r:44,at:V(124,195,390),eye:V(-26,43,131),aim:V(-4,6,23)},
  {key:'ruins',name:'上古遗迹',id:6,r:51,at:V(-559,380,103),eye:V(22,40,111),aim:V(-8,17,3)}
] as const
export type Sanctuary=typeof sanctuaries[number]
export const gateView:[Vec,Vec]=[atGate(-44,43,619),atGate(0,-36,56)]
export const arrayView:[Vec,Vec]=[atGate(116,124,430),atGate(-9,-125,174)]
export const gateside=6, arrayStop=15
export const realmStops=new Map<string,number>([
 ['gate',gateside],['array',arrayStop],
 ...sanctuaries.map(({key},i):[string,number]=>[key,arrayStop+1+i])
])

export function onArray(p:Vec){
  const dx=p.x-arrayAt.x,dz=p.z-arrayAt.z
  return p.y>=arrayAt.y-.1&&p.y<arrayAt.y+36&&dx*dx+dz*dz<141*141
}

type Wall=(x:number,y:number,z:number,width:number,height:number,depth:number,round?:boolean)=>void
export function landmarkHulls(wall:Wall){
 const k=gateScale
 const block:Wall=(x,y,z,w,h,d,round=false)=>{
   const p=atGate(x,y,z)
   wall(p.x,p.y,p.z,w*k,h*k,d*k,round)
 }
 // The 240-unit opening is measured in local jade-carving coordinates.
 block(0,141,0,347,44,51)
 block(0,166,35,86,55,33)
 block(0,-136,0,326,28,57)
 for(const s of [-1,1]){
    block(s*145,0,0,50,290,57)
    for(const t of [-1,1])block(s*145,t*129,0,62,33,62)
    for(let i=0;i<10;i++){
       const u=i/9
       block(s*(180+183*u),34+u*134,-10-24*u,21,143-121*u,16)
    }
    for(const [x,z,h] of [[186,57,147],[188,109,43],[186,165,107],[189,218,45],[175,265,51],[139,311,49]])
       block(x*s,-146+h/2,z,19,h,19)
    for(let j=0;j<3;j++)block(s*(246+50*j),-46+j*20,43-24*j,16,84-15*j,16)
 }
 // Clip the four corners in strips, keeping the centre clear above each step.
 block(0,-157,149,421,22,260)
 for(const s of [-1,1])for(let j=0;j<7;j++)block(0,-157,149+s*(135.5+10.7*j),410-20*j,22,10.71)
 block(0,-143,194,286,6.16,286,true)
 for(let i=0;i<12;i++)block(0,-135-i*.95,30+i*5,130+5*i,26-i*1.9,5.1)
 for(let j=0;j<16;j++)block(0,-147.9-1.74*j,353+j*5.2,109+j*1.8,2.2,5.3)
 for(const {id,r,at:p} of sanctuaries){
    const body:Wall=(x,y,z,w,h,d,round=false)=>wall(p.x+x,p.y+y,p.z+z,w,h,d,round)
    for(let j=0;j<4;j++){
       const width=r*(1.75-.28*j)
       body(0,-r*.108*(2*j+1),0,width,r*.216,width*.87,true)
    }
    if(id===2){
       for(let j=0;j<3;j++)body(0,.45+1.58*j,0,50-8*j,1.08,50-8*j,true)
       body(0,38,0,8,49,4);body(0,59,0,25,4,4)
       body(0,68,0,3,14,3)
    }else if(id===4){
       body(0,2.55,0,42,5.1,42,true)
       body(0,23,0,35,21,35,true);body(0,36.5,0,21,8,21,true)
       for(const s of [-1,1])body(s*28,6,-8,23,14,12)
    }else if(id===5){
       body(-6,4.6,-4,39,11,16)
       body(4,-2,45,17,2,30)
       body(-18,-2,34,26,2,9);body(21,-2,45,18,2,9)
       body(40,1,38,14,7,48);body(-41,15,25,9,4,28)
    }else{
       body(0,27,0,8,21,6)
       for(const s of [-1,1])body(26*s,7,9,4,14,4)
    }
 }
}
