import * as T from 'three'
import {cos,sin,TAU,mix,smooth} from './forms'
import {smith,surface,stationZ,forgedSword,type Knot} from './forge'
import {emberSurface} from './fenxiaoMaterial'

export const fenxiaoTail=stationZ(1495)
const obsidian=0x181722, iron=0x333440, steel=0x727587, silver=0xc5cad6
const brass=0x80421d, gold=0xda8b3f, pale=0xffcf82, light=0xffe5ac, recess=0x401f18
const ruby=0xed1d27, lacquer=0x9a1013, wine=0x4b0a11

export function fenxiaoGeometry(coarse=false){
 const {put,surfaceGrid,stroke,lathe,triangle,finish}=smith(coarse)
 // Forged tip, recessed fire channel, then two stepped shoulders at the root.
 // The broad central flats are shared by every stance on the sword.
 const stations=[
    [31,.04,.01],[75,12,.27],[108,21,.48],[131,28,.64],[188,43,.98],
    [258,47,1],[476,54,1],[608,60,1],[751,64,1],[885,68,1],
    [943,70,1],[964,73,1],[969,68,1],[982,63,1],[999,61,1],[1016,64,1],
    [1033,72,1],[1045,61,1],[1063,54,1],[1082,52,1],[1101,39,1],[1122,22,1]
 ]
 for(const s of [-1,1])for(const f of [-1,1]){
   // The angled burnished faces meet at the tip in a spear point.
   const section=[
     [0,13.5,ruby],[.073,13.5,ruby],[.154,13.5,lacquer],[.205,13.5,wine],
     [.205,13.5,recess],[.23,13.5,brass],[.247,13.5,pale],[.252,13.5,obsidian],
     [.286,13.5,obsidian],[.31,13.5,iron],[.56,13.5,iron],[.722,13.5,obsidian],
     [.79,13.5,iron],[.81,13.2,steel],[.814,12.8,obsidian],[.837,12,iron],
     [.84,11.9,steel],[.933,5.8,steel],[.963,3.4,silver],[.97,2.9,gold],[1,0,pale]
   ]
   for(const [start,end] of [[0,4],[4,16],[16,section.length]]){
     surfaceGrid(stations.length-1,end-start,(i,j)=>{
       const [u,w,h]=stations[i],[r,y,c]=section[start+j]
       const vein=.205*w*smooth(110,320,u)
       const x=r<=.205?vein*r/.205:mix(vein,w,(r-.205)/.795)
       const taper=(1-smooth(108,188,u))*smooth(31,108,u)
       const lift=(1-smooth(206,533,u))*Math.max(0,1-r/.8)*6.5
       const tooth=Math.max(0,1-r/.84)*taper*40
       return put(u-tooth,s*x,f*h*(y+lift),c,start?surface.blade:surface.inlay,u,s*(start?r:r/.205))
     },false,s*f<0)
   }
   // Gold cloud curls inlaid flush with the deck underneath the back boot.
   function trace(path:number[][],col:number,width:number,high:number){
     stroke(path.map(([u,x,w])=>[u,x,f*high,w*width]),s,col,.095,3,6)
   }
   const lines=[
     [[491,18,.08],[596,20,.49],[638,28,1],[671,31,.6],[731,29,1],[780,34,2.1],[806,40,.25]],
     [[688,50,.1],[742,48,1.2],[769,44,2],[792,32,3.8],[821,29,4],[836,34,2],[823,41,1.3],[826,45,.16]],
     [[785,52,.14],[809,50,2.2],[824,44,3.7],[853,37,3],[875,39,2],[891,48,.14]],
     [[768,29,.1],[799,21,1.3],[822,20,1.9],[852,26,2.9],[864,34,2.9],[888,36,2.1],[920,28,.18]],
     [[844,55,.24],[868,51,1.48],[908,38,4.1],[936,37,3.6],[960,47,1.8],[982,47,.15]],
     [[883,53,.2],[919,48,1.65],[945,50,2.3],[963,56,1.3]]
   ]
   for(const p of lines){
     if(!coarse)trace(p,brass,1.24,13.48)
     trace(p,pale,.63,13.64)
   }
 }
 // Broad sculpted ridges follow the dragon's neck and branch into swept horns.
 // The mirrored keel spans both faces so the guard also reads edge-on.
 function crest(s:number,path:Knot[],base:number,top:number,rim:number,red=false){
   const step=coarse?2:5,n=(path.length-1)*step
   const centers=new T.CatmullRomCurve3(path.map(([u,x,h])=>new T.Vector3(u,x,h)),false,'catmullrom',.49).getPoints(n)
   const cross=[[-1,0,brass],[-.92,.32,rim],[-.76,.43,base],[-.32,.69,base],[.08,1,top],
     [.22,.93,top],[.67,.44,base],[.88,.31,rim],[1,0,brass]]
   const a=coarse?cross.filter((_,i)=>![2,5].includes(i)):cross
   let dx=0,du=0,h=0
   for(const f of [-1,1])surfaceGrid(n,a.length,(i,j)=>{
      const p=centers[i]
      if(!j){
        const m=centers[Math.max(0,i-1)],l=centers[Math.min(n,i+1)]
        const k=Math.min(path.length-2,Math.floor(i/step)),t=i/step-k
        const w=mix(path[k][3],path[k+1][3],t)/Math.hypot(l.x-m.x,l.y-m.y)
        du=(m.y-l.y)*w;dx=(l.x-m.x)*w;h=p.z
      }
      const [r,v,c]=a[j]
      return put(p.x+du*r,s*(p.y+dx*r),f*v*h,c,red?surface.jewel:surface.metal,r,v)
   },false,s*f<0)
 }
 // Cast scale mail. Each plate overlaps the preceding row with a convex
 // crown, a shaded recess and a fine lip picked out in polished gold.
 function scale(u:number,x:number,s:number,f:number,h:number,length:number,w:number){
   const n=coarse?4:8,m=coarse?5:9
   const rows=[[0,.02,.08,brass],[.08,.39,.52,gold],[.23,.75,.82,pale],
     [.44,.95,1,gold],[.68,1,.84,gold],[.81,.93,.49,brass],[.9,.75,.27,recess],
     [.95,.66,.11,recess],[1,.52,.03,obsidian]]
   surfaceGrid(n,m,(i,j)=>{
     const [t,r,lift,c]=rows[coarse?2*i:i],a=j/(m-1)*2-1
     const y=h+lift*(1-.79*a*a)*6-1.9*a*a-3.5*t*t
     return put(u+t*length,s*(x+r*w*a+(t-.5)*x*.2),f*y,
       j===0||j===m-1?brass:j===1&&!coarse?pale:c)
   },false,s*f<0)
 }
 for(const f of [-1,1]){
   for(let row=0;row<4;row++){
     const x=row*12.9, count=[6,6,5,3][row]
     for(let i=0;i<count;i++){
       const u=950+row*7.1+i*22.7
       for(const s of row?[1,-1]:[1])scale(u,x,s,f,14+1.85*i-row*.56,35,10.8)
     }
   }
 }
 // Chased collar behind the last scales and an open throat in each guard.
 const seg=coarse?14:32
 lathe([[1044,1,obsidian],[1060,16,recess],[1086,27,brass],[1100,31,iron],[1137,30,iron],
    [1156,26,brass],[1169,21,obsidian],[1180,19,iron]],seg)
 for(const s of [-1,1]){
   // The spine ends in a gilded arrow, clear of the tip of the rear heel.
   for(const f of [-1,1]){
     const line=(p:Knot[],c:number,d=1)=>stroke(p.map(([u,x,h,w])=>[u,x,h*f,w]),s,c,d,3,6)
     line([[887,16,13.46,.08],[921,18,13.6,.65],[944,15,15,2.3],[965,0,18,2.7]],pale,.55)
     line([[928,35,13.4,.09],[954,24,16,2.8],[971,12,18,3.6],[982,0,20,2.4]],gold,.53)
     line([[957,57,13.3,.1],[982,49,16,2.2],[1019,48,16,3.5],[1040,54,17,2.6],
        [1066,46,18,3.1],[1084,26,22,2.7]],pale,.68)
     line([[1057,0,23,.25],[1081,22,24,4],[1098,40,19,3.7],[1104,52,16,.2]],brass,1.25)
   }
   // Back-swept pair of crimson spurs. A triangular negative space remains
   // between the jaw, the collar and the flared shoulder of the blade.
   crest(s,[[1083,4,29,8],[1112,31,32,24],[1131,59,24,18],[1125,78,19,16],
     [1101,83,18,14],[1080,76,10,5]],brass,light,pale)
   crest(s,[[1122,7,24,11],[1141,33,18,12],[1152,50,12,8],[1171,56,1,.15]],obsidian,gold,brass)
   crest(s,[[1127,62,9,8],[1155,86,14,15],[1184,95,12,16],[1204,125,7,9],[1221,137,4,5],[1240,141,.1,.11]],brass,pale,light)
   crest(s,[[1138,63,4,.1],[1159,79,15,6.1],[1187,92,13,10],[1205,124,8,5.7],[1226,139,.1,.13]],wine,ruby,lacquer,true)
   crest(s,[[1133,58,.1,.4],[1155,76,10,5],[1191,84,8,4],[1202,111,4,2],[1228,140,.2,.14]],recess,gold,pale)
   // Snout, swept brow, antler and whiskers. Bulbs are cast into the
   // surrounding gold, with a separate hot garnet for each eye.
   stroke([[1056,67,0,1],[1064,71,0,6],[1076,74,0,7.4],[1099,83,0,12],
     [1119,85,0,12.4],[1142,83,0,8.3],[1156,94,0,1]],s,gold,1.25,4,9)
   crest(s,[[1064,69,3,1],[1084,65,6,3.6],[1102,70,10,6.7],[1115,79,11,2.2]],brass,pale,gold)
   crest(s,[[1085,83,5,2],[1099,96,9,9.3],[1111,111,6.4,7.3],[1122,123,3.2,4],[1129,135,.1,.1]],brass,light,gold)
   crest(s,[[1104,87,6,3],[1125,99,14,12],[1147,107,10,7],[1171,111,5,4],[1185,121,.14,.1]],brass,pale,gold)
   crest(s,[[1114,92,9,2],[1132,118,6,5.4],[1153,122,3,3.3],[1169,133,.1,.1]],obsidian,pale,brass)
   stroke([[1065,72,0,2],[1059,67,0,2.6],[1063,60,0,.26]],s,light,1.8)
   stroke([[1072,69,0,2],[1074,61,0,.14]],s,pale,2)
   stroke([[1098,64,0,1],[1083,57,0,2.7],[1070,57,0,1.5],[1056,63,0,.1]],s,gold,1.6)
   for(const f of [-1,1]){
     const line=(p:Knot[],c:number,d=1,k=0)=>stroke(p.map(([u,x,h,w])=>[u,x,h*f,w]),s,c,d,3,7,k)
     line([[1084,0,30,3],[1110,34,32,5.4],[1127,56,24,4.7],[1127,73,19,4],[1111,81,18,.45]],pale,.8)
     line([[1100,0,32,2.7],[1129,30,26,3.7],[1136,49,21,3],[1131,72,14,.2]],gold)
     line([[1112,0,31,.4],[1140,26,23,2.2],[1152,33,18,2.5],[1164,27,9,.3]],pale)
     line([[1060,68,4,.9],[1067,73,7,3.2],[1078,74,9,2.7],[1094,83,16,2.7],[1107,93,15,.25]],light,.72)
     line([[1071,69,6,.7],[1082,70,9,1.84],[1096,77,15,3.5],[1110,81,18,3.7],[1126,79,17,.2]],recess)
     line([[1085,73,11,.2],[1094,77,18,2.2],[1100,79,19,.25]],ruby,1,surface.jewel)
     line([[1079,79,9,.1],[1095,86,16,4.9],[1107,97,14,4.8],[1114,111,7,.15]],pale)
     line([[1100,81,17,.2],[1119,92,16,3.3],[1138,92,15,3.1],[1165,100,9,.15]],light)
     line([[1107,84,18,.1],[1133,87,16,3.4],[1150,82,13,2.8],[1175,93,10,.14]],gold)
     line([[1101,73,14,.5],[1112,68,14,2.5],[1118,57,11,2.4],[1107,44,9,1.8],[1086,43,8,.19]],gold)
     if(!coarse)for(let i=0;i<4;i++){
       line([[1099+i*7,85+i,17,.2],[1112+i*7,100,13-i*.82,2.4],[1127+i*7,107,7,.1]],i%2?brass:pale,.88)
     }
   }
 }
 // Crossing leather bands wind around the grip rather than being painted on.
 const radius=(t:number)=>19.4+2.15*(2*t-1)**2
 lathe([[1169,17,iron],[1201,21,obsidian],[1262,19.4,iron],[1311,19.4,obsidian],
   [1375,21.4,iron],[1406,19,obsidian],[1429,.5,gold]],seg,surface.cord)
 for(const [u,dir] of [[1174,1],[1393,-1]]){
    const ring=[[-10,18,recess],[-7,25,brass],[-5,30,pale],[-2,31,gold],[1,26,brass],
      [6,25,iron],[13,25,obsidian],[17,26,gold],[19,29,light],[22,29,gold],[23,24,brass],
      [28,24,obsidian],[31,25,pale],[33,23,gold],[36,18,recess]].map(([p,r,c])=>[p*dir+u,r,c])
    lathe(dir>0?ring:ring.reverse(),seg)
    if(!coarse)for(let j=0;j<10;j++){
      const a=j*TAU/10,x=26*cos(a),y=26*sin(a)
      stroke([[u+2*dir,x,y,.1],[u+8*dir,x,y,2.75],[u+15*dir,x,y,.1]],1,gold,1,3,6)
    }
 }
 for(const hand of [-1,1]){
    const n=coarse?60:154
    const sections=coarse?[[-1,0,wine],[-.35,1,ruby],[1,0,wine]]:
      [[-1,0,wine],[-.93,.78,gold],[-.81,.91,lacquer],[-.55,1,ruby],[.56,.94,lacquer],[.94,.69,wine],[1,0,wine]]
    surfaceGrid(n,sections.length,(i,j)=>{
       const [x,y,c]=sections[j],t=i/n
       const a=hand*(t*3.25*TAU-.36)+TAU*.25
       const r=radius(t)+.15+1.48*y+hand*.77*cos(a*2)
       return put(1204+157*t+x*(hand>0?5.6:3.35),r*cos(a),r*sin(a),c,surface.cord)
    },false,hand<0)
 }
 // The point-cut spinel is pinched between four claws. Duplicate vertices
 // per face to retain crisp facet normals at any LOD, including GLB export.
 for(const s of [-1,1]){
   crest(s,[[1394,0,19,17],[1410,14,16,14],[1432,31,13,9],[1451,39,8,5],[1477,25,5,4],
     [1495,0,1,.2]],obsidian,gold,pale)
   stroke([[1406,5,0,2],[1429,25,0,4.8],[1452,40,0,3],[1471,30,0,2.7],[1496,0,0,1.2]],s,pale,1.86)
   for(const f of [-1,1]){
     stroke([[1399,3,18*f,3],[1414,5,20*f,3.2],[1434,17,18*f,4.5],[1451,38,9*f,2.3],
         [1460,37,6*f,.37]],s,pale,1.1)
     stroke([[1405,1,15*f,2],[1419,1,20*f,3.1],[1427,5,18*f,3.6],[1440,8,18*f,.12]],s,gold,1)
     stroke([[1451,36,7*f,.3],[1464,23,13*f,2],[1482,11,11*f,2.93],[1496,0,2*f,.46]],s,gold)
   }
 }
 for(const f of [-1,1])for(let i=0;i<8;i++){
   // Octagonal girdle, table and a small asymmetric cut on the crown.
   const cut=(k:number,r:number,h:number)=>{
     const a=k*TAU/8,x=cos(a),z=sin(a)
     const l=r*(k%2?.836:1)
     return [1453+l*z*37,l*x*35,h*f,l*z,l*x]
   }
   const face=(a:number[],b:number[],c:number[],tone:number)=>{
     const pt=(p:number[])=>put(p[0],p[1],p[2],tone,surface.jewel,p[3],p[4])
     // A collapsed row would leave isolated points in a facet's normals.
     triangle(pt(a),pt(b),pt(c),f>0)
   }
   const a=cut(i,1,0),b=cut(i+1,1,0),d=cut(i,.68,16),e=cut(i+1,.68,16),q=cut(i,0,27)
   face(a,b,d,i%2?lacquer:ruby);face(d,b,e,i%2?ruby:wine);face(d,e,q,i%2?wine:ruby)
 }
 return finish()
}

export function fenxiao(inGame=false){
 return forgedSword('焚霄',fenxiaoGeometry,emberSurface,inGame)
}
