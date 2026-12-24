import {gateAt,arrayAt,sanctuaries,landmarkHulls} from './realms/layout'
import {tree,treetops} from './canopy'
import * as T from 'three'
import { Batch, V, Vec, clamp, mix, abs, pow, sin, cos, TAU, max, min, noise, rng, tint, blend, smooth, gold, pearl, blue, gilt, ivory, env, atmosphere } from './forms'
import {needle,tower,bridge,palace,rail} from './palace'
import {cascade} from './air'

export const start=V(0,97,640)
export {gateAt}
// Authored flat contact points, distinct from the map's distant viewing positions.
export const rests=[V(0,95.022,640),V(212,349,-165),V(827,520,-1280),
 V(185.5,422.62,-311.225), V(231,299,97.5), V(128,194.08,437), V(-558,379.55,131.4),
 arrayAt.clone().add(V(0,0,164)), V(40,342.71,-248.625), V(-296,578,-476),
 V(0,30,362), V(-44,560.78,-511.8)]
export const restYaw=[0,-.87,.63,-1.6,-1.24,0,-1.24,0,-1.3,.32,Math.PI/2,1.75]
export const restStops=[0,5,7,16,17,18,19,15,4,11,1,12]
export const restNames=['御剑广场','天池东台','避风台','问剑台','炼丹仙宫','灵舟渡口','上古遗迹','天门外坛','主殿前庭','悬空仙宫','廊桥水镇','藏经塔']
export function berth(p:Vec){
 let result=-1,d=85*85
 for(let i=0;i<rests.length;i++){
    const n=rests[i].distanceToSquared(p)
    if(n<d&&p.y>=rests[i].y-2){d=n;result=i}
 }
 return result
}
export const labels:[string,Vec][]=[
 ['御剑广场',start],['廊桥水镇',V(0,28,365)],['悬碑林',V(-487,225,164)],['三叠云瀑',V(124,174,-41)],['栖云宗',V(65,378,-230)],['天池东台',rests[1]],['天门',gateAt],['避风台',rests[2]],['回风峡',V(801,163,116)],['瀑后洞天',V(-135,94,-15)],['踏雪岭',V(721,620,-1543)],['悬空仙宫',V(-295,588,-491)],['藏经塔',V(-44,591,-526)],['接引山门',V(-2,306,-6)],['悬玉断阶',V(-348,420,-177)],
 ['传送法阵',arrayAt],...sanctuaries.map(({name,at}):[string,Vec]=>[name,at])]
type Hull={x:number,y:number,z:number,w:number,h:number,d:number,round:boolean}
export const hulls:Hull[]=[]
function wall(x:number,y:number,z:number,w:number,h:number,d:number,round=false){
 hulls.push({x,y,z,w:w/2,h:h/2,d:d/2,round})
}
// The pilot and the follow camera each make several sweeps per frame. Static
// solids are inserted in original order, with padding for every standard probe.
const tileSize=48,padding=1.25
const cells=new Map<number,number[]>()
const tile=(v:number)=>Math.floor(v/tileSize)
const cellKey=(x:number,z:number)=>x*65536+z
let indexed=-1
function indexHulls(){
 cells.clear()
 for(let i=0;i<hulls.length;i++){
   const a=hulls[i]
   for(let x=tile(a.x-a.w-padding);x<=tile(a.x+a.w+padding);x++){
     for(let z=tile(a.z-a.d-padding);z<=tile(a.z+a.d+padding);z++){
       const key=cellKey(x,z),list=cells.get(key)
       if(list)list.push(i)
       else cells.set(key,[i])
     }
   }
 }
 indexed=hulls.length
}
// Sweeping by short substeps prevents tunneling even at the fastest descent.
export function resolve(p:Vec,rad=.75,cam=false){
 if(indexed!==hulls.length)indexHulls()
 let touched=false
 let key=cellKey(tile(p.x),tile(p.z))
 let nearby=rad<=padding?cells.get(key):undefined
 for(let i=0;i<(rad>padding?hulls.length:nearby?.length??0);i++){
   const id=nearby?nearby[i]:i,a=hulls[id]
   const x=p.x-a.x,z=p.z-a.z,y=p.y-a.y
   const dx=a.w+rad-abs(x),dy=a.h+rad-abs(y),dz=a.d+rad-abs(z)
   if(dx<0||dy<0||dz<0)continue
   if(a.round){
     const u=x/(a.w+rad),v=z/(a.d+rad),len=Math.hypot(u,v)
     if(len>=1)continue
     if(dy<(1-len)*min(a.w,a.d))p.y+=Math.sign(y||1)*dy
     else {p.x=a.x+(len?x/len:a.w+rad);p.z=a.z+(len?z/len:0)}
   }else if(dy<=dx&&dy<=dz)p.y+=Math.sign(y||1)*dy
   else if(dx<dz)p.x+=Math.sign(x||1)*dx
   else p.z+=Math.sign(z||1)*dz
   touched=true
   // Ejection can cross a tile boundary. Continue past the same solid in the
   // new tile, retaining the exact order of the old linear collision pass.
   if(nearby){
      const next=cellKey(tile(p.x),tile(p.z))
      if(next!==key){
         key=next;nearby=cells.get(key)
         i=-1
         if(nearby)while(i+1<nearby.length&&nearby[i+1]<=id)i++
      }
   }
 }
 if(abs(p.z-362)<10+rad&&abs(p.x)<155){
   const deck=7+23*(.5+.5*cos(p.x*TAU/310))
   if(p.y>deck-3.7-rad && p.y<deck+.55+rad){
     p.y=p.y>=deck-1?deck+.56+rad:deck-3.71-rad;touched=true
   }
 }
 p.y=clamp(p.y,cam?.46:1.07,1250)
 return touched
}

let random=rng(7331)
const loam=0x649958,clay=0x839da2
function cliff(b:Batch,x:number,z:number,y:number,rx:number,rz:number,bottom=-28,kind=0,quality=1){
 b.rock=true;const floating=kind===1,snow=kind===2
 const alpine=snow||!quality,far=quality&&!snow&&!floating&&x!==0&&Math.abs(x-810)>223
 const n=quality?42:43,k=quality?14:12,seed=random()*137
 let prev=0
 const H=y-bottom
 for(let j=0;j<=k;j++){
   const t=j/k,top=j===k,first=b.p.length/3
   for(let i=0;i<n;i++){
     const a=TAU*i/n,ca=cos(a),sa=sin(a)
     const ridges=noise(19*ca+seed,16*sa+seed)
     const rough=noise(8*ca+seed+.65*t,8*sa+seed)
     const scale=floating?.037+.96*pow(t,.67):1.19-.31*t+.057*cos(t*15)
     let v=(top?.83+rough*.2:scale*(.61+.477*rough+.204*ridges+.128*random()))
     if(far)v*=1.14*(1-.77*t*t)
     if(alpine)v*=.07+.93*pow(1.-t,.65)
     const dy=top?0:H*(random()-.5)*.64/k
     let c=blend(0x39516a,0xa3a79a,clamp((rough*.53+ridges*.46)*.93+random()*.13))
     if(random()<.06)c=clay
     if(t>.69&&random()<.41||top)c=tint(loam,.64+random()*.62)
     if(snow&&t>.71+random()*.18)c=0xb5d4ee
     const jag=alpine?H*t*(rough*.151+ridges*.13-.263):far?H*t*(rough*.23+ridges*.08-.137):0
     b.vertex(x+rx*(ca*v+(alpine?.31:0)*sin(seed)*t*t),bottom+t*H+dy+jag,z+rz*sa*v,tint(c,.63+.39*t))
   }
   if(j)b.connect(prev,first,n)
   prev=first
 }
 const c=b.vertex(x+(alpine?.31:0)*rx*sin(seed),y-(alpine?.15*H:0),z,snow?0xe3eff9:loam)
 for(let i=0;i<n;i++)b.i.push(c,prev+(i+1)%n,prev+i)
 if(quality){
   for(let j=0;j<19;j++){
     const a=j*TAU/19,t=.53+.49*random(),r=rx*(.062+.163*random())
     const v=snow?.71*(1-t):floating?t*.9:far?.91*(1-.44*t*t):.865
     const u=x+v*rx*cos(a),w=z+v*rz*sin(a),h=bottom+H*t
     if(!snow&&random()<.83)tree(b,u,h,w,min(20,r)*(.65+random()*.65))
     const hh=(floating?H*t*.63:H*t)+2
     if(far||snow){
       for(let q=0;q<6;q++){
          const ax=q/5,f=.09+.9*(1-ax)**.57
          const jj=b.p.length/3
          for(let l=0;l<11;l++){
            const p=TAU*l/11,d=f*(.73+.52*noise(l*1.7,q*.33+seed))
            b.vertex(u+(cos(p)*d+.47*(1-ax))*r,h-hh*(1-ax)+.16*r*d*sin(l*3.8),w+sin(p)*d*r,tint(snow&&ax>.73?0xc9deef:0x587088,.78+d*.44))
          }
          if(q)b.connect(jj-11,jj,11)
       }
       continue
     }
     b.post(u,h-hh,w,r*(floating?.03:1.48),hh,snow?0xf2fbff:tint(clay,random()*.43+.59),snow?.15:r*.8,7)
     if(!snow)b.oval(u,h-.02*r,w,r*.85,r*.34,r*.85,tint(loam,.77+random()*.39),7,4)
   }
 }
 b.rock=false; if(snow||!quality||far){for(let j=0;j<9;j++) {const a=far?1.01-.0078*j*j:1.02-.103*j;wall(x,bottom+H*(j+.5)/9,z,rx*a*1.97,H/9,rz*a*1.97,true)}}else if(!floating) wall(x,(bottom+y)/2,z,rx*1.75,H,rz*1.75,true)
 else {
   for(let j=0;j<5;j++){
    const a=(j+.7)/5
    wall(x,bottom+H*(j+.5)/5,z,rx*a*1.7,H*.2,rz*a*1.7,true)
   }
 }
}
function building(b:Batch,x:number,y:number,z:number,w:number,l=1,rich=false,open=false){
 palace(b,x,y,z,w,l,rich,open)
 const h=w*(l===1?.48:l===2?.78:1.22)
 wall(x,y+h/2,z,w*.766,h,w*.54)
}
export function island(b:Batch,x:number,y:number,z:number,r:number,tall=false){
 cliff(b,x,z,y,r,r*.83,y-r*1.07,1,1)
 const w=r*1.03
 b.post(x,y,z,r*.77,2,ivory,r*.83,12)
 b.post(x,y+.88,z,r*.86,.78,gold,r*.86,12)
 building(b,x,y+2,z,w,tall?4:2,true)
 for(let n=0;n<6;n++){
   const a=n*TAU/6+.24
   const v=V(x+r*.79*cos(a),y,z+r*.64*sin(a))
   if(n%2)tree(b,v.x,v.y+1,v.z,r*.27,true,true)
   const tip=V(x+r*.14*cos(a),y-r*.91,z+r*.14*sin(a))
   b.curve([v,V(v.x,y-.214*r,v.z),tip],r*.012,gold,r*.02)
   needle(b,v.x,y-r*.22,v.z,r*.37)
 }
 needle(b,x,y-1.03*r,z,.44*r)
}
export const flagMat=new T.ShaderMaterial({
 uniforms:env,side:T.DoubleSide,
 vertexShader:`uniform float time;varying vec2 tc;varying vec3 p;
 void main(){tc=uv;vec3 a=position;float f=1.-uv.y;
  mat4 transform=modelMatrix;
  #ifdef USE_INSTANCING
    transform=modelMatrix*instanceMatrix;
  #endif
  a.x-=f*(.13*sin(3.9*f-time*1.7+transform[3].x)+.57*f);
  a.z+=f*(.076*sin(13.*f+uv.x*2.-time*2.5));
  a.y+=f*(sin(uv.x*3.14159)*.057+.02*cos(uv.x*5.+time));
  p=(transform*vec4(a,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:atmosphere+`varying vec2 tc;varying vec3 p;
 void main(){
  vec2 t=tc-.5;float v=abs(t.x);
  float kite=abs(abs(t.x)+abs(t.y-.16)*3.-.267);
  vec3 c=mix(vec3(.018,.22,.28),vec3(.069,.53,.62),.5+.49*sin(8.*t.y+2.*t.x));
  if(v>.44||abs(v-.355)<.012||kite<.037||v+abs(t.y-.16)*4.<.139||v<.012&&t.y<.3)c=vec3(1.,.82,.45);
  if(t.y<-.338&&v<.37)c=vec3(.96,.927,.8);
  gl_FragColor=vec4(aerial(c*(1.-night*.48),p),1.);
 }`
})
// One draw per group of poles. Keep a generous bound for the blown-out hems.
function streamers(scene:T.Scene,count:number){
 const geo=new T.PlaneGeometry(.207,1,10,24)
 geo.translate(0,-.5,0)
 geo.boundingSphere=new T.Sphere(V(-.28,-.5,0),.91)
 const flags=new T.InstancedMesh(geo,flagMat,count)
 flags.count=0;scene.add(flags)
 return flags
}
function banner(scene:T.Scene,b:Batch,x:number,y:number,z:number,h:number,flags=streamers(scene,1)){
 tower(b,x,y,z,h)
 const k=x>0?-1:1
 const a=x+k*.233*h
 b.rod(V(x,y+.95*h,z),V(a+k*h*.151,y+h*.95,z),.024*h,gold)
 flags.setMatrixAt(flags.count++,new T.Matrix4().makeScale(h*.84,h*.724,h).setPosition(a,y+.93*h,z))
 wall(x,y+h*.5,z,h*.14,h,h*.14)
}

function terrace(scene:T.Scene){
 const flags=streamers(scene,6)
 const b=new Batch(),y=95
 cliff(b,0,690,89,86,55)
 b.box(0,y-3,680,115,6,92,ivory)
 b.box(0,y-2,680,116,.39,93,gold)
 wall(0,y-3,680,115,6,92)
 for(let i=-10;i<=10;i++)for(let j=0;j<17;j++)
   b.box(i*5.44,y-.008,636.7+j*5.4,5.418,.06,5.378,tint(0xcdd9da,.958+random()*.106))
 for(let i=0;i<5;i++){
  const a=i*2.61+2.4
  for(const s of [-1,1]){
    b.box(s*a,95.013,654,.051,.021,39.6,gold)
    b.box(0,95.013,635+i*.44,114,.021,.061,gold)
  }
 }
 // Flush brass inlays keep the plaza's foot contacts on the tile surface.
 const inlayStart=b.p.length
 for(let j=0;j<6;j++){
   const r=3.66+j*(j===5?1.37:1.72)
   for(let k=0;k<8;k++){
    const a=TAU*k/8
    b.rod(V(r*cos(a),95.063,651+r*sin(a)),V(r*cos(a+TAU/8),95.063,651+r*sin(a+TAU/8)),.063,gold,undefined,4)
   }
 }
 for(let k=inlayStart+1;k<b.p.length;k+=3)b.p[k]=95.022+(b.p[k]-95.063)*.024
 for(const s of [-1,1]){
   rail(b,s*6.7,y,634,s*49,0,1.73,14)
   for(let j=0;j<3;j++)banner(scene,b,s*(12.84+j*15),y,636,10+j*2,flags)
   building(b,s*41,y,673,27,2,true)
   for(let i=0;i<4;i++)tree(b,s*(23+i*8),y,641+random()*11,9+i*1.42,true,true)
 }
 building(b,0,y,704,45,2,true)
 b.mesh(scene)
}

const stoneColor=0xa6babc
function town(scene:T.Scene){
 const b=new Batch()
 bridge(b,0,362,310,7,23,17)
 for(const j of [1,7,13,31,37,43])wall((j/44-.5)*310,10,362,5.6,26,16)
 for(let j=0;j<20;j++){
   const t=j*TAU/20
   const x=195*cos(t)-11,z=364+182*sin(t)
   if(abs(x)<119)continue
   const y=3+random()*2
   b.post(x,-11,z,72,11+y,stoneColor,69,13)
   b.rock=true;b.post(x,y-.7,z,70,.95,0xa69b65,70,13);b.rock=false
   wall(x,(y-10)*.5,z,136,y+10,136,true)
   for(let i=0;i<8;i++){
     const a=i*2.4+.32,u=x+cos(a)*47,v=z+sin(a)*47
     if(i%3===0)tree(b,u,y,v,10+random()*10,i%2===0)
     else if(abs(v-362)>20)building(b,u,y,v,17+random()*12,i%4===1?2:1)
   }
   if(abs(z-362)>22)building(b,x,y,z,31,2)
   if(j%3===0)b.mesh(scene)
 }
 for(let i=0;i<10;i++){
   const x=random()*135-67,z=i<4?176+random()*135:406+random()*110
   b.oval(x,.15,z,1.89,.95,7.1,0x734935,9,5);b.box(x,1,z,3.5,.3,10,0xb38051)
   b.post(x,1,z-1,.106,7,bronze)
   b.face(V(x,1.9,z),V(x+3.5,2,z-2),V(x+2.62,7,z-2),V(x,8,z),pearl)
 }
 b.mesh(scene)
}
const bronze=0x65412e
function shelterDeck(b:Batch){
 const {x,y,z}=rests[2],rim=0x8ab7c4,outerSides=16,innerSides=20
 const edge=(h:number)=>b.ring(x,h,z,54,54,outerSides,rim)
 const inset=(color:number)=>b.ring(x,y,z,47,47,innerSides,color)
 b.connect(edge(y-3),edge(y),outerSides)

 // Join the two outlines in angular order. The rim has a hole for the
 // pale stone, so only one surface covers each part of the walk plane.
 const outer=edge(y),inner=inset(rim)
 let i=0,j=0
 while(i<outerSides||j<innerSides){
   const a=outer+i%outerSides,c=inner+j%innerSides
   if((i+1)/outerSides<=(j+1)/innerSides){
     i++
     b.i.push(a,c,outer+i%outerSides)
   }else{
     j++
     b.i.push(a,c,inner+j%innerSides)
   }
 }
 const top=inset(0xb5d2de)
 for(let k=1;k<innerSides-1;k++)b.i.push(top,top+k+1,top+k)
}
function heaven(scene:T.Scene){
 const gateFlags=streamers(scene,12),valleyFlags=streamers(scene,12)
 const b=new Batch()
 landmarkHulls(wall)
 for(const s of [-1,1]){
   for(let i=0;i<6;i++){
     const x=810+s*(215+22*sin(i)),z=-1080+i*115,y=405+26*sin(i*1.6)-18*i
     if(i%2===0){
      cliff(b,x,z,y,70,57);building(b,x,y,z,63,3,true)
     }else island(b,x,y,z,47)
     banner(scene,b,x-s*33,y,z+18,25,gateFlags)
   }
 }
 b.mesh(scene)
 cliff(b,831,-1295,519,71,75,432,1)
 b.post(827,509,-1280,50,9,stoneColor,54,16)
 b.post(827,516,-1280,54.4,1.4,gold,54.4,16)
 shelterDeck(b)
 wall(827,514,-1280,107,12,107,true)
 needle(b,831,436,-1295,47)
 for(const s of [-1,1]){
   tower(b,827+s*37,520,-1260,20)
   rail(b,827+s*12,520,-1234,s*21,-10,2.2,9)
   b.curve([V(827+s*41,516,-1258),V(827+s*44,493,-1252),V(827+s*30,470,-1269)],.76,gilt)
   needle(b,827+s*44,493,-1252,27)
   palace(b,827+s*42,520,-1302,19,2,true,true)
 }
 building(b,828,520,-1310,27,1,true,true)
 for(const s of [-1,1])for(let i=0;i<6;i++){
    const z=-142+i*107,x=810+s*(158+random()*65)
    const h=184+random()*124
    cliff(b,x,z,h,110,147)
    building(b,x,h,z,66,2)
    banner(scene,b,x-s*60,h,z-10,40,valleyFlags)
 }
 b.mesh(scene)
}
function steles(scene:T.Scene){
 // Keep the approach to the memory stone clear even if the terrain seed changes.
 const b=new Batch(),pillar=rng(21893)
 for(let i=0;i<15;i++){
    const raw=-369-pillar()*277,y=116+pillar()*143,z=-80+pillar()*434
    const h=45+pillar()*119,w=h*.264
    const x=z>145&&z<338&&raw< -405&&raw> -545?raw-119:raw
    wall(x,y,z,w,h,w*.38)
    b.box(x,y,z,w,h,w*.38,blue)
    b.box(x,y+h*.42,z,w*1.14,4,w*.45,gold)
    for(const s of [-1,1]){
      b.box(x+w*.436*s,y,z,1.18,h,w*.42,gold)
      for(let j=0;j<6;j++){
        const v=y+h*(.31-j*.124)
        for(const k of [-1,1])b.curve([V(x+k*w*.22,v+w*.06*cos(j+i),z+s*w*.207),V(x+(j%2?.052:-.052)*w,v+w*.12,z+s*w*.207),V(x+k*w*.12,v-w*.079,z+s*w*.207),V(x,v-w*.16,z+s*w*.207)],.56,j%3?gilt:0x80d2d9)
        b.box(x,v+(j%2?-1:1)*w*.081,z+s*w*.21,w*(.21+.25*sin(j*3+i)),.75,.49,gold)
      }
    }
    needle(b,x,y-h/2,z,h*.19)
    b.box(x,y+h*.48,z,w*.88,h*.08,w*.426,stoneColor)
 }
 b.mesh(scene)
}
export function makeLand(scene:T.Scene,legacy?:typeof import('./summit').summit){
 terrace(scene)
 legacy?.(scene,wall,tree,banner)
 town(scene);heaven(scene);steles(scene)
 const b=new Batch()
 for(let j=0;j<42;j++){
   const a=j*TAU/42,dist=1690+random()*705
   const z=dist*sin(a)-245,x=dist*cos(a)+323
   const ht=144+random()*444+(z<-1400?224:0)
   cliff(b,x,z,ht,250+random()*288,287,-51,z<-1400?2:0,0)
   if(j%6===5)b.mesh(scene)
 }
 b.mesh(scene)
 for(const [x,z,y,r,d] of [[-357,551,161,188,240],[-565,556,288,198,190],[409,493,121,180,178],[522,194,94,168,214],[-456,-256,201,228,395],[-627,-64,304,140,169],[-312,969,329,247,217],[312,978,211,233,224],[730,-1571,594,198,155],[509,-1610,741,232,225],[1041,-1652,769,225,214],[1069,498,275,166,228],[173,-871,384,267,263],[-139,-829,198,214,245],[-549,-1045,287,305,178],[861,968,442,334,195],[-963,193,291,333,533]]){
    cliff(b,x,z,y,r,d,-43,z<-1300?2:0);b.mesh(scene)
 }
 groves(scene);cavern(scene)
 treetops(scene)
}

function groves(scene:T.Scene){
 random=rng(12895)
 const b=new Batch()
 const patch=(x:number,y:number,z:number,r:number,h:number,n:number,pink=false)=>{
   for(let j=0;j<n;j++){
     const a=j*2.4,d=r*Math.sqrt(random())
     const u=x+cos(a)*d,v=z+sin(a)*d*.82
     tree(b,u,y-.55,v,h*(.42+.8*random()),pink?random()<.67:random()<.07)
   }
 }
 for(const s of [-1,1]){
   patch(34*s,95,644,10,9,8,true)
   patch(810+s*186,405,-1080,16,19,8,true)
   for(let i=0;i<5;i++){
     const z=-142+i*107
     for(const h of hulls){
       if(h.z===z&&h.round&&Math.sign(h.x-810)===s&&h.w>80)
        patch(h.x-s*55,h.y+h.h,z,24,23,13)
     }
   }
   b.mesh(scene)
 }
 for(let j=0;j<20;j++){
   const t=j*TAU/20,x=195*cos(t)-11,z=364+182*sin(t)
   if(abs(x)<119)continue
   patch(x-24,4.9,z+21,18,14,8,j%3===0)
   patch(x+34,4.9,z-14,12,10,6,true)
 }
 for(const [x,y,z] of [[-285,161,526],[-379,161,421],[375,121,397],[334,121,525],[426,94,153],[-431,239,-53],[-324,329,854],[805,520,-1323]])patch(x,y,z,y===520?18:46,y===520?14:26,y===520?16:35)
 b.mesh(scene)
}
function cavern(scene:T.Scene){
 const b=new Batch()
 // An overhanging stone vault. Its west end opens to the forest of steles.
 for(let i=0;i<9;i++){
   const x=-65-23*i
   b.rock=true
   const h=135+8*sin(i*1.14)
   b.oval(x,h,-14,31,23,49,0x576d72,13,7)
   wall(x,h,-14,45,39,77)
   b.oval(x,58,-14,32,16,44,0x466763,13,7)
   wall(x,58,-14,44,29,77)
   for(const s of [-1,1]){
     if(s<0||i>=3){
       b.post(x,32,-14+s*37,23,h-21,0x476468,17,7)
       wall(x,h*.5+18,-14+s*37,27,h-23,27)
     }
   }
   b.rock=false
   tree(b,x,h+20,-10,14+random()*13,i%3===0)
   for(let j=0;j<6;j++){
      const s=j%2===0?1:-1,u=x+random()*18-9,z=-14+(random()*14+7)*s
      const height=random()*9+3
      b.post(u,69,z,height*.21,height+4,0x6cecef,.04,5)
      b.post(u,h-15-height,z,.06,height+10,0x64adc7,3,5)
   }
 }
 b.oval(-162,72,-14,108,1.6,21,0x5cf6fa,31,6)
 b.mesh(scene)
}
