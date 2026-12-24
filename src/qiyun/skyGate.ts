import {V} from '../forms'
import {Kit,amber,light,ink,stone,gilt,gold,blue,decor,lantern,sides as two} from './kit'
import {roof,brackets} from './roof'

// The gate and the sanctuary share the same roofs and atlas as the sect.
// At a distance keep only the swept outline and a gilded lip for each tier.
function silhouette(b:Kit,x:number,y:number,z:number,w:number,d:number,k:number){
 for(let a=0;a<4;a++){
   const s=a<2?1:-1,front=a%2===0
   const e=(q:number,t:number,drop=0)=>V(x+w*(front?q:s)*(.5-.256*t),
     y+k*(t*14+(1-t)*5*q**4-drop),z+d*(front?s:q)*(.5-.496*t))
   for(let j=0;j<8;j++){
     const u=j*.25-1,v=u+.25
     b.face(e(u,0),e(v,0),e(v,1),e(u,1),0x1b425b)
     b.face(e(u,0,1.25),e(v,0,1.25),e(v,0),e(u,0),gold)
   }
 }
 b.box(x,y+14*k,z,w*.516,1.42*k,k,gilt)
}
function hanger(b:Kit,x:number,y:number,z:number,h:number,k:number,c:number){
  b.bar(V(x,y,z),V(x,y-h*.28,z),k*.25,gilt)
  b.post(x,y-h*.35,z,k*1.35,h*.11,amber,k*.46)
  b.post(x,y-h*.42,z,k*.77,h*.07,gold,k*1.7)
  b.post(x,y-h*.6,z,k*1.62,h*.18,c,k*.72,5)
  b.post(x,y-h,z,.035,h*.4,c,k*1.62,5)
  b.post(x,y-h*.62,z,k*1.71,h*.04,gilt,k*1.71)
}
export function shrine(b:Kit,x:number,y:number,z:number,w:number,n:number,alt:boolean,deep=false,far=false){
 const f=w/95,d=w*.56
 const back=alt?0x482b2a:0x194967
 let cy=y
 for(let j=0;j<n;j++){
  const q=Math.pow(.784,j),ww=w*q,dd=d*q,k=f*q
  b.box(x,cy+1.3*k,z,ww*.832,2.6*k,dd*.85,deep?ink:stone)
  b.box(x,cy+2.7*k,z,ww*.853,.78*k,dd*.872,gold)
  b.box(x,cy+9.4*k,z,ww*.654,13.3*k,dd*.57,back)
  if(!far)for(const s of two){
   for(let t=-3;t<=3;t++){
     const px=x+t*ww*.089
     b.box(px,cy+9.35*k,z+s*dd*.292,ww*.075,10*k,1.47*k,alt?0xf1a153:0x75a9a3)
     if(b.fine)b.panel(px,cy+9.6*k,z+s*(dd*.292+.8*k),ww*.065,10.3*k,decor.screen,s)
   }
   for(let t=-3;t<=3;t++){
     let px=x+t*ww*.112
     b.post(px,cy+1.8*k,z+s*dd*.36,.86*k,15*k,alt?0x862c1f:0x254668,.78*k)
     b.post(px,cy+12.87*k,z+s*dd*.36,.87*k,3.48*k,gold,1.55*k)
   }
   for(let u of two)lantern(b,x+s*ww*.427,cy+15.84*k,z+u*dd*.405,1.26*k)
  }
  b.box(x,cy+15.4*k,z,ww*.84,3.88*k,dd*.86,blue)
  b.box(x,cy+16.36*k,z,ww*.85,.64*k,dd*.875,gold)
  if(deep&&!far)brackets(b,x,cy+17.4*k,z,ww*.82,dd*.77,k,8,4,false)
  if(far)silhouette(b,x,cy+18*k,z,ww,dd,k)
  else roof(b,x,cy+18*k,z,ww,dd,14*k,k,j===n-1?(deep?'main':'wing'):'eave')
  cy+=24*k
 }
}
export function heaven(b:Kit,far=false){
 const slate=0x253245,base=0x162438,trim=0xb07b3e,deep=0x0e192e
 const slab=(x:number,y:number,w:number,h:number,d:number,c:number,z=0)=>b.box(x,y,z,w,h,d,c)
 const line=(pts:number[][],z:number,r:number,col:number)=>{
   if(!far)b.curve(pts.map(([x,y])=>V(x,y,z)),r,col,r,4)
 }
 // Frame datum is (0,0,0). Square negative space is 240 x 240.
 for(const s of two){
  const x=147*s
  slab(150*s,0,48,283,51,slate)
  slab(x+s*21,0,15,245,63,base)
  for(const [a,w,z,c] of [[124,4,56,base],[125,5,59,base],[130,3,64,slate],[166,7,72,slate],[170,1.6,74,trim]]){
     slab(s*a,0,w,258,z,c)
  }
  const strip=(z:number,d:number,y:number,h:number,layer:number,c:number)=>b.box(s*(layer+1.04),y,z,2.08,h,d,c)
  strip(0,51,0,236,123,base)
  strip(0,27,0,236,122,deep)
  if(!far)for(const s1 of two){
     strip(25*s1,5.5,0,235,120.7,slate)
     strip(27.6*s1,1.2,0,232,120,trim)
     strip(18*s1,6,0,222,121,slate)
     strip(13*s1,1.5,0,221,120.7,trim)
     strip(10*s1,.75,0,219,120.7,trim)
     for(const sign of two){
       const q=(y:number,z:number)=>V(s*121.6,sign*y,z*s1)
       const pts=[q(0,5),q(25,5),q(35,0),q(48,6),q(76,6),q(89,0)]
       b.curve(pts,.67,trim,.92,4)
     }
  }
  if(!far)for(const y of [0,101,-101]){
     strip(0,56,y,11,120.4,base)
     for(const t of two)strip(0,57,y+6*t,1.5,120,trim)
     strip(0,47,y,6.5,120.25,deep)
     for(let j=-2;j<=2;j++)strip(j*8.6,2.9,y,3.8,120.03,j?gold:light)
  }
  slab(x,0,28,228,59,base)
  slab(x,0,24,229,61,trim)
  slab(x,0,21,219,63,deep)
  for(const t of two){
   const dy=t>0?1:1.43
   for(let k=0;k<(t>0?3:5);k++){
    slab(s*(181+5*k),t*(145-(t>0?14:19)*k),15,20+4*k,46,base)
    slab(s*(180+5*k),t*(151-(t>0?14:19)*k),17,3,53,trim)
   }
   slab(x+s*5,t*116,63,24*dy,77,base)
   slab(x+s*3,t*116,59,20*dy,82,slate)
   slab(x,t*116,37,15*dy,83,trim)
   slab(x,t*116,33,13*dy,85,deep)
   for(let j=0;j<3;j++)slab(x+s*7,t*(99-(t<0?3:0)+j*3.7),60+j*3.2,j===1?2.1:4.4,77+j*2.55,j===1?trim:slate)
   for(const a of two){
     for(const g of two){
       const pts=[[0,0],[0,3],[4,3],[4,-3],[13,-3],[13,3],[9,3],[9,.3]]
       line(pts.map(([dx,dy])=>[x+dx*g,t*116+dy]),43*a,.76,trim)
       line([[x+g*9,t*88],[x+g*9,t*68],[x,t*54]],33*a,.74,trim)
     }
   }
  }
  for(const a of two){
   b.panel(x,0,32.1*a,19.4,100,decor.frieze,a)
   for(const q of two)line([[x,q*46],[x+8,q*21],[x,q*12],[x-8,q*21],[x,q*46]],a*34,.85,trim)
   b.diamond(x,0,34*a,15,light)
   for(const q of two){
     b.diamond(x+q*23,0,36*a,5.3,gold)
     slab(x+q*23,0,1.7,178,1.5,trim,a*36)
   }
  }
  if(s>0)for(const e of two){
   slab(0,138*e,252,36,58,slate)
   slab(0,125*e,248,3.5,66,base)
   slab(0,129*e,276,2.1,68,trim)
   slab(0,146*e,377,11,71,base)
   slab(0,152*e,394,3.5,76,trim)
   slab(0,155*e,408,5,83,slate)
   for(const u of two){
     b.panel(0,137*e,35*u,212,10.1,decor.frieze,u)
   }
  }
  slab(x,-146,77,18,89,base);slab(x,-146,74,12,92,slate)
  for(let j=0;j<4;j++)slab(x,-157-j*7,75-j*12,8,86-j*14,j%2?base:slate)
  hanger(b,x,-177,0,45,3.93,light)
  slab(x,162,52,9,49,base);slab(x,166,58,2,53,trim);shrine(b,x,167,0,66,1,true,false,far)
  for(const u of two){
   hanger(b,s*198,153,29*u,63,2.65,gold)
   if(u===1)for(let i=0;i<5;i++){
    slab(s*(177+3.85*i),-128-4*i,23+4*i,5,62+i*7,slate)
   }
  }
 }
 // Relief plaque and a slender frontal diamond suspended in front of the lintel.
 slab(0,141,59,27,79,base);slab(0,142,53,22,82,trim)
 slab(0,142,50,19,84,deep)
 for(const u of two){b.diamond(0,142,43*u,9.5,light);for(let s of two)line([[s*18,145],[s*8,145],[s*6,142],[s*8,139],[s*14,139]],u*43,.92,trim)}
 shrine(b,0,157,0,166,3,true,true,far)
 for(const s of two){
   for(let i=0;i<9;i++){
     const x=s*(60+i*8.5)
     b.box(x,163,31,1.54,11,1.54,slate);b.box(x,168,31,2.22,1.1,2.3,trim)
   }
   b.box(92*s,166,31,67,1.2,1.2,trim)
 }
 for(let i=0;i<7;i++)slab(0,-121.65-i*2.97,120+6.4*i,3.18,8.1,i%4===0?trim:slate,33+i*6.6)
}
