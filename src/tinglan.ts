import * as T from 'three'
import {TAU,sin,cos,mix,smooth} from './forms'
import {smith,stationZ,forgedSword,surface,type Knot} from './forge'
import {jadeSurface} from './tinglanMaterial'

export const tinglanTail=stationZ(1495)
const silver=0xd7ebff, edge=0xeffaff, steel=0x7595bc, shade=0x334e6b
const gold=0xf4bf72, pale=0xffdd99, bronze=0x955629, teal=0x123a4c, ink=0x0b1f30
const enamel=0x397886, water=0x29cdb9, stone=0x38ebcb

export function tinglanGeometry(coarse=false){
 const {put,surfaceGrid,stroke,lathe,finish}=smith(coarse)
 // A continuous section through the double-edged blade. The flat in the
 // middle of the blade lies at y=.014 to match both skinned boots.
 const stations=[
    [48,.02,.015],[74,7,.27],[119,16,.51],[170,24,.69],[242,32,.83],
    [350,41,.95],[464,48,1],[540,52,1],[600,54,1],[735,57,1],
    [826,59,1],[934,60,1],[995,59,1],[1058,56,1],[1106,39,.95]
 ]
 for(const side of [-1,1])for(const face of [-1,1]){
   const profile=[
     [0,13.5,water],[.365,13.5,water],[.417,13.5,water],[.43,13.5,water],
     [.43,13.5,shade],[.454,13.5,shade],[.47,13.5,edge],[.51,13.5,silver],
     [.84,13.5,steel],[.86,13.5,steel],[.863,13.4,shade],[.885,12.8,shade],
     [.896,11.9,silver],[.985,2,edge],[1,0,silver]
   ]
   // Split the jade and steel exactly at the seam so neither the shading
   // model nor the geometric normals interpolate across it.
   for(const [from,to] of [[0,4],[4,profile.length]]){
     surfaceGrid(stations.length-1,to-from,(i,j)=>{
       const [u,w,h]=stations[i], [r,y,col]=profile[j+from]
       const neck=smooth(78,222,u),half=w*.43*neck
       const x=from?mix(half,w,(r-.43)/.57):r*w*neck
       const ridge=(1-smooth(330,540,u))*Math.max(0,1-r/.86)*3.6
       return put(u,x*side,(y+ridge)*h*face,col,from?surface.blade:surface.inlay,u,side*r/.43)
     },false,side*face<0)
   }
 }
 lathe([[1072,.1,bronze],[1093,20,bronze],[1143,22,ink],[1168,16,teal],
    [1172,16,ink],[1210,15,teal],[1264,14,teal],[1320,15.7,ink],
    [1358,17,teal],[1360,17,bronze],[1384,10,bronze],[1398,1,gold]],32,surface.cord)
 for(const [u,r,wide] of [[1168,22,1],[1355,21,-1],[1370,16,-.55]]){
   const ring=[[ -11,.76,bronze],[-9,.98,gold],[-7,1,pale],[-5,.94,bronze],
     [-3,.92,teal],[2,.93,teal],[4,.99,gold],[6,.99,pale],[8,.82,bronze],[11,.70,gold]]
     .map(([off,k,c])=>[u+off*wide,r*k,c])
   lathe(wide>0?ring:ring.reverse())
 }
 for(const [offset,radius,col] of [[0,1.15,gold],[4,.56,pale],[-5,.75,ink]]){
   const n=coarse?58:132,segments=coarse?4:6
   surfaceGrid(n,segments,(i,j)=>{
     const u=1175+175*i/n,a=(u+offset-1173)*TAU/49.4,b=j*TAU/segments
     const r=14.4+1.75*Math.pow((u-1260)/90,2)+radius*cos(b)
     return put(u+radius*sin(b),r*cos(a),r*sin(a),col)
   },true)
 }
 for(const [u,r,dir] of [[1176,16,1],[1350,15,-1]])for(const f of [-1,1])for(const s of [-1,1]){
   stroke([[u,0,f*r,2.2],[u+10*dir,7,f*(r-2),2.35],[u+18*dir,6,f*(r-1.4),1.48],
     [u+27*dir,0,f*(r-.44),.1]],s,gold)
 }
 // Planar bezels and domed jade cabochons.
 function gem(u:number,rx:number,rz:number,h:number,rise:number,c:number,cut=false){
   for(const s of [-1,1]){
     const n=coarse?6:14,m=coarse?20:48
     surfaceGrid(n,m,(i,j)=>{
       const a=j*TAU/m,t=i*Math.PI/(2*n),r=Math.cos(t)*.9999+.0001
       const x=r*cos(a),l=r*sin(a)*(cut?1-.38*x:1)
       return put(u+rz*l,rx*x,s*(h+rise*sin(t)),c,2,l,x)
     },true,s<0)
   }
 }
 // The raised ridgeline is part of each quill. Two gold wires follow its
 // edges, framing a scalloped face and a darker bevel on the reverse.
 function quill(side:number,path:Knot[],base:number,light:number,wire:number){
   const step=coarse?2:6,n=(path.length-1)*step
   const curve=new T.CatmullRomCurve3(path.map(([u,x,h])=>new T.Vector3(u,x,h)),false,'catmullrom',.52)
   const centers=curve.getPoints(n)
   const rims:Knot[][]=[[],[]]
   const section=[[-1,0,bronze],[-.94,.26,light],[-.70,.43,base],[-.22,.68,base],[.22,1,light],
     [.32,.96,light],[.8,.5,base],[.96,.25,base],[1,0,bronze],[.87,-.33,base],[0,-.55,base],[-.88,-.33,base]]
   let w=0,du=0,dx=1
   surfaceGrid(n,section.length,(i,j)=>{
     const p=centers[i]
     if(!j){
       const a=centers[Math.max(0,i-1)],b=centers[Math.min(n,i+1)],len=Math.hypot(b.x-a.x,b.y-a.y)
       const k=Math.min(path.length-2,Math.floor(i/step)),t=i/step-k
       w=mix(path[k][3],path[k+1][3],t)
       du=(a.y-b.y)/len*w;dx=(b.x-a.x)/len*w
       if(i%(step/2)===0)for(const [l,s] of [[0,-1],[1,1]]){
         rims[l].push([p.x+s*du*.956,p.y+s*dx*.956,p.z+.079*w,wire*Math.min(1,w/4)])
       }
     }
     const [f,y,c]=section[j]
     return put(p.x+du*f,side*(p.y+dx*f),p.z+w*y*.422,c)
   },true,side<0)
   for(const rim of rims)stroke(rim,side,gold,1.25,3,6)
 }
 for(const s of [-1,1]){
   // The long waves lie flush under the rider. Only the arabesques aft
   // of the heel rise above the deck.
   for(const f of [-1,1]){
     const trace=(knots:Knot[],c=gold)=>stroke(knots.map(([u,x,h,w])=>[u,x,(u<941?13.47:h)*f,w]),s,c,.114)
     trace([[560,0,13.35,.08],[652,9,13.4,.55],[715,18,13.4,.88],[782,16,13.4,.89],
       [831,7,13.35,1.1],[874,4,13.4,1.2],[923,14,13.6,1.5],[982,16,14,2.6],[1058,5,17,3]])
     trace([[722,18,13.35,.12],[781,27,13.44,.88],[814,32,13.5,1.35],[854,30,13.64,1.48],
       [908,10,13.7,1.15],[978,8,14,1.87],[1064,2,20,2.37]],pale)
     trace([[766,25,13.34,.1],[816,25,13.47,.97],[878,17,13.59,1.29],[924,24,13.9,1.2],
       [969,41,14.5,1.72],[1027,42,17,2.87],[1097,24,17,1.9]])
     trace([[829,38,13.43,.1],[867,42,13.4,1.41],[907,31,13.55,1.73],[952,30,14,1.48],[1001,36,16,.43]])
   }
   // Hollow scroll between the ricasso and the wing root.
   stroke([[896,57,0,.2],[933,59,0,2.5],[974,61,0,3.6],[996,74,0,3.2],
     [1028,81,0,3.3],[1054,74,0,2.4],[1075,76,0,1.3],[1104,92,0,.2]],s,gold,2.4)
   stroke([[1076,54,3,6],[1059,63,4,4],[1038,75,4,5],[1014,73,4,4],[1008,65,4,3.5],
     [1018,58,4,3.1],[1031,59,4,4.2],[1035,65,4,3.2],[1029,67,4,2.15],[1026,64,4,1]],s,pale,1.55)
   stroke([[1040,75,3,.3],[1051,76,3,2],[1068,68,3,3.6],[1091,70,3,8],[1110,75,3,1]],s,bronze,1.27)
   quill(s,[[924,4,12,.2],[981,13,12,10],[1029,19,12,18],[1077,35,11,26],[1117,55,8,21],[1158,64,8,.15]],teal,enamel,2)
   // Three pale flight feathers and a raised, ink-blue inner fan.
   quill(s,[[1088,39,0,5],[1110,74,-1,19],[1155,99,-5,21],[1206,110,-5,16],
     [1239,126,-2,10],[1254,150,4,.14]],steel,edge,1.36)
   quill(s,[[1099,49,1,6],[1134,77,1,18],[1182,93,-4,18],[1227,100,0,11],[1248,116,1,.12]],silver,edge,1.19)
   quill(s,[[1106,43,0,3],[1149,66,1,17],[1188,80,1,13],[1215,81,0,6],[1233,91,0,.1]],steel,edge,1.25)
   quill(s,[[1084,24,10,11],[1106,66,11,21],[1140,95,10,20],[1181,110,8,13],
      [1215,127,9,7],[1227,147,9,.1]],ink,enamel,1.64)
   quill(s,[[1092,30,11,9],[1112,60,14,18],[1141,84,14,17],[1177,96,12,12],[1207,115,12,.1]],ink,teal,1.6)
   quill(s,[[1103,34,13,6],[1122,62,16,13],[1156,77,15,11],[1196,94,14,.1]],teal,steel,1.34)
   quill(s,[[1079,16,9,3],[1079,44,14,11],[1098,78,17,11],[1128,108,12,.09]],steel,edge,1.64)
   // Traces on the raised barbs follow the curves of the three inner feathers.
   stroke([[1091,47,18,1.8],[1103,71,21,1.54],[1131,94,19,1.13],[1178,110,13,.75],
      [1211,126,12,.09]],s,pale,.81)
   stroke([[1098,40,17,.5],[1116,69,22,1.8],[1144,86,21,1.2],[1171,96,17,.8],[1196,108,14,.12]],s,pale)
   stroke([[1105,40,17,.2],[1124,65,21,1.37],[1150,77,20,1.02],[1175,83,16,.18]],s,gold)
   stroke([[1129,48,4,5],[1147,58,6,5],[1174,67,5,2.6],[1187,67,4,.1]],s,pale,1.5)
   stroke([[1116,36,13,2.7],[1134,51,14,4],[1158,59,10,3.3],[1167,53,10,3.6],
     [1163,47,12,3.4],[1154,47,12,2.1],[1157,51,13,.56]],s,gold,1.5)
   // Lower frame gives a recognisable wing silhouette in chase and underside views.
   quill(s,[[1020,13,-13,.1],[1066,31,-13,13],[1105,57,-14,20],[1145,78,-13,12],
     [1179,89,-9,.12]],ink,enamel,2)
   stroke([[1031,20,-16,.2],[1092,36,-19,2.7],[1132,69,-21,1.7],[1170,86,-12,.17]],s,pale,1)
 }
 lathe([[1014,6,teal],[1056,19,ink],[1080,26,bronze],[1113,29,teal],[1148,24,ink],[1161,19,gold]])
 for(const f of [-1,1])for(const s of [-1,1]){
   const filigree=(path:Knot[],c=gold,d=1)=>stroke(path.map(([u,x,y,w])=>[u,x,f*y,w]),s,c,d)
   filigree([[965,0,13.5,.2],[1011,2,14,2.1],[1036,10,17,3],[1054,13,20,2.5],[1070,11,23,4],[1090,21,21,3]],pale)
   filigree([[998,0,15,.2],[1031,18,19,1.6],[1043,20,19,2.3],[1057,16,22,1.7],[1065,9,24,.1]])
   for(let i=0;i<3;i++){
      const u=1066+i*13,x=21+i*4
      filigree([[u-15,x-7,17,.9],[u-3,x+7,19,2.1],[u+5,x+10,19,2.3],[u+8,x+3,22,1.4],[u+6,x-5,24,.46]])
   }
   filigree([[1074,1,22,5],[1080,16,24,6],[1094,25,26,5],[1110,28,26,5],[1128,25,26,5],[1143,16,24,5],[1147,0,22,5]],bronze,1.6)
   filigree([[1077,0,28,2.3],[1083,15,31,2.6],[1096,22,31,2.7],[1111,24,31,2.7],[1128,21,31,2.7],[1141,13,30,2.3],[1144,0,29,2.1]],pale,1.32)
   filigree([[1128,19,21,2.5],[1144,27,23,3],[1154,23,21,2.4],[1151,16,22,1.6],[1146,19,23,.32]],pale)
   filigree([[1134,20,19,.56],[1146,17,22,2.2],[1161,0,23,2.47]])
   filigree([[1144,10,24,.9],[1152,1,26,2],[1146,1,25,.3]])
 }
 gem(1110,23,33,25,20,stone)
 // The jade drop is captured at the narrow end. Open negative space
 // separates the outer wires from the gem on both sides.
 for(const s of [-1,1]){
   stroke([[1363,0,0,7],[1384,8,0,9],[1406,24,0,6],[1424,31,0,5],
     [1447,32,0,3.2],[1472,24,0,4],[1495,0,0,1.4]],s,gold,1.45,5,9)
   stroke([[1381,6,3,2],[1402,9,2,5],[1428,26,2,3.7],[1447,31,1,.51]],s,teal,1.5)
   stroke([[1384,3,0,2.1],[1402,18,0,2.17],[1418,34,0,2.24],[1441,38,0,1.74],[1456,31,0,.24]],s,pale,1.4)
   stroke([[1378,0,0,3],[1404,1,0,2.7],[1418,7,0,2.2],[1425,0,0,1.5]],s,pale,1.9)
   stroke([[1421,0,0,1],[1433,14,0,2.3],[1453,27,0,2.9],[1471,17,0,2.2],
     [1487,8,0,.75]],s,pale,1.5)
   stroke([[1448,31,0,1.6],[1453,25,0,2.7],[1455,18,0,1.1]],s,gold,1.5)
 }
 gem(1454,23,17,0,16,stone,true)
 return finish()
}

export function tinglan(inGame=false){
 return forgedSword('听澜',tinglanGeometry,jadeSurface,inGame)
}
