import {tuft} from './canopy'
import * as T from 'three'
import {Batch,V,Vec,TAU,rng,cos,sin,max,min,sqrt,noise,tint,blend,smooth,gold,gilt,ivory,bronze,pearl,clamp} from './forms'
import {roof,rail,tower,needle} from './palace'
import {cascade} from './air'
type Wall=(x:number,y:number,z:number,w:number,h:number,d:number,round?:boolean)=>void
type Tree=(b:Batch,x:number,y:number,z:number,h:number,pink?:boolean,detail?:boolean)=>void
type Banner=(s:T.Scene,b:Batch,x:number,y:number,z:number,h:number)=>void
const wallWhite=0xf4ecda,stone=0xadbec4, tile=0x203d5e, vermilion=0x923e2e,cedar=0x562a29
let flora=rng(1312),random=rng(724)
const g=(f:number)=>tint(0x405976,f)


// Elliptic rings follow a wandering spine. Sharp flutes and terraces persist
// between rings, so that each side of the ridge reads as a separate rock face.
function crag(b:Batch,x:number,z:number,base:number,height:number,rx:number,rz:number,
              dx:number,dz:number,flat:number,float:boolean,detail:number){
 const n=[10,22,53][detail], m=[5,12,26][detail],seed=random()*114
 b.rock=true
 let last=0
 const axis=V()
 for(let j=0;j<=m;j++){
    const t=j/m,first=b.p.length/3
    const top=flat+(1-flat)*Math.pow(1-t,.52)
    const scale=float?Math.pow(.016+.984*t,.69)*(.94+.13*sin(3*t)):top*(1.05-.1*t+.081*cos(t*8+seed)+.039*sin(t*24))
    axis.set(x+dx*(1-t)+.076*rx*sin(t*6),base+height*t,z+dz*(1-t)+.093*rz*sin(t*6))
    for(let i=0;i<n;i++){
       const a=i/n*TAU,u=cos(a),v=sin(a)
       const shape=noise(seed+2.82*u+t*.54,seed+v*3.29+t*.46)
       const rib=noise(9*u+seed+t,9*v+seed)
       const rough=noise(seed+5*u+t*5,v*8+seed)
       const r=scale*(.648+.493*shape+.18*rib+.096*rough+.024*random())
       const h=height*((shape-.5)*.122+(rough-.5)*.077+(.5-random())*.038)
       const y=axis.y+h*(1-smooth(.81,1,t)*flat)
       const lum=.67+.26*t+.31*shape+.153*rough
       const col=blend(g(lum),tint(0x948579,lum),smooth(.45,.93,rib)*.79)
       const px=axis.x+rx*u*r,pz=axis.z+rz*v*r
       b.vertex(px,y,pz,col)
       const lush=.18+.48*rough+.2*shape+.27*t+(j===m?.28:0)
       if(lush>.72&&t>(float?.705:.17)&&flora()<(detail===2?.27:.55)){
          const leaf=blend(0x104f40,0x769436,clamp(rough*.77+flora()*.4))
          const rad=clamp(rx*.195,2.5,12)*(.71+.69*flora())*(float?.79:1)
          for(let k=0;k<6;k++){
             const a=flora()*TAU,d=.55*rad*flora()
             tuft(px+cos(a)*d,y+.24*rad-d*.29,pz+sin(a)*d,rad*(.46+.74*flora()),tint(leaf,.674+flora()*.64))
          }
       }
    }
    if(j)b.connect(last,first,n)
    if(!j&&float){
      const c=b.vertex(axis.x,base-height*.04,axis.z,0x263c5b)
      for(let i=0;i<n;i++)b.i.push(c,first+i,first+(i+1)%n)
    }
    last=first
 }
 const c=b.vertex(axis.x,base+height,axis.z,0x416957)
 for(let i=0;i<n;i++)b.i.push(c,last+(i+1)%n,last+i)
 b.rock=false
}

// White-jade spans are open underneath. Each arch has its own intrados and
// key stone, rather than a wall with a dark painted recess.
function viaduct(b:Batch,wall:Wall,x:number,y:number,z:number,n:number,span:number,depth:number,h:number){
 const width=n*span
 b.box(x,y-1,z,width,2.1,depth,wallWhite);b.box(x,y-2,z,width,.55,depth+.7,gold)
 wall(x,y-1,z,width,2,depth)
 for(const s of [-1,1])rail(b,x-width/2,y,z+s*(depth/2-.32),width,0,2.45,n*6)
 for(let i=0;i<=n;i++){
   const u=x-width*.5+i*span,r=span*.087
   b.post(u,y-h,z,r*1.42,h-1,stone,r,8)
   b.box(u,y-.214*span,z,r*2.5,2.8,depth*.98,ivory)
   b.box(u,y-3,z,r*2.75,1,depth+1,gold)
   b.post(u,y,z-.32,r*.38,4,ivory,r*.38,6)
   wall(u,y-h/2,z,r*1.82,h,depth*.61)
   if(i===n)continue
   const p=(f:number,side:number,top=false)=>V(u+r+(span-2*r)*f,
     y-(top?1.8:4+.39*span*(1-Math.pow(max(0,sin(Math.PI*f)),.48))),z+depth*.456*side)
   for(let j=0;j<9;j++){
     const a=j/9,c=(j+1)/9
     for(const s of [-1,1]){
       b.face(p(a,s),p(c,s),p(c,s,true),p(a,s,true),j%2?pearl:ivory)
       b.rod(p(a,s),p(c,s),.42,gold,.45,4)
     }
     b.face(p(a,1),p(c,1),p(c,-1),p(a,-1),stone)
   }
 }
}

// Wrap galleries around each floor. Deep eaves, step brackets, roof ribs,
// lattice screens and a raised ridge break up the silhouette at close range.
function pavilion(b:Batch,wall:Wall,x:number,y:number,z:number,w:number,
                   floors:number,kind:'hall'|'spire'|'court'|'gate'){
 const hall=kind==='hall',spire=kind==='spire',gate=kind==='gate'
 const rich=hall||gate||w>=58
 const W=w
 let cy=y
 for(let j=0;j<floors;j++){
    const d=w*(spire?.92:hall?.624:.736),h=w*(spire?.272:hall?.21:.26),top=cy+h
    const rh=w*(j===floors-1?.192:.122)
    for(const [level,scale,c] of [[.008,.926,stone],[.026,.916,wallWhite],[.041,.944,gold],[.049,.95,ivory]]){
      b.box(x,cy+level*w,z,w*scale,.018*w,d*scale,c)
    }
    if(!gate)b.box(x,cy+h*.51,z,w*.64,h*.85,d*.61,wallWhite)
    const count=hall?10:spire?4:6
    for(const s of [-1,1]){
      const v=z+s*d*.36
      if(!gate)for(let k=0;k<count-1;k++){
        const u=x+w*.59*(k/(count-2)-.5),cell=w*.578/(count-1)
        b.box(u,cy+h*.53,z+s*d*.314,cell,h*.52,.02*w,cedar)
        b.box(u,cy+h*.568,z+s*d*.327,cell*.8,h*.388,.009*w,(k%2===0&&j===0)?0xf9bf5f:0x416175)
        if(rich)for(const a of [-1,0,1]){
          b.box(u+cell*a*.222,cy+h*.568,z+s*d*.333,.003*w,h*.41,.004*w,bronze)
          b.box(u,cy+h*(.568+.131*a),z+s*d*.336,cell*.85,.003*w,.003*w,bronze)
        }
      }
      for(let k=0;k<count;k++){
        const u=x+w*.8*(k/(count-1)-.5),rad=w*(spire?.019:.012)
        if(gate&&Math.abs(u-x)<.224*w)continue
        b.post(u,cy+.047*w,v,rad,h-.05*w,rich?vermilion:cedar,rad*.91,8)
        b.post(u,cy+.052*w,v,rad*1.51,.017*w,gold,rad*1.16,8)
        b.box(u,top-.14*h,v,rad*3.76,.092*h,rad*3.7,bronze)
        if(rich){
          b.box(u,top-.093*h,v,rad*5,.06*h,rad*5.6,gilt)
          b.rod(V(u,top-.205*h,v),V(u,top+.008*w,z+s*d*.482),rad*.76,cedar,rad*.57,4)
          for(const side of [-1,1])b.rod(V(u,top-.224*h,v),V(u+side*rad*3,top-.081*h,v),rad*.45,gold,rad*.49,4)
        }
      }
      b.box(x,top-.063*h,v,w*.922,.096*h,.049*d,tile)
      b.box(x,top-.035*h,v,w*.929,.017*h,.074*d,gold)
      for(const a of [-1,1]){
        if(!spire||j===0)rail(b,x+a*w*.148,cy+.055*w,z+s*.434*d,w*a*.303,0,w*.038,5)
        for(let k=-1;k<=1;k++)b.post(x+a*w*.396,cy+.055*w,z+k*d*.183,w*.011,h-.052*w,vermilion,w*.01,6)
      }
    }
    b.box(x,top,z,.936*w,.026*w,.911*d,cedar)
    roof(b,x,top+.014*w,z,w,d,rh,rich)
    if(rich)for(const s of [-1,1]){
       for(let k=-27;k<=27;k++){
          const f=k/27
          const p=(t:number)=>V(x+f*w*(.5-.28*t),top+.014*w+rh*(t*(.39+.61*t)+Math.pow(Math.abs(f),4.2)*.48*(1-t)**2)+.0015*w,z+s*d*.5*(1-t))
          const pts=[0,.19,.46,.75,1].map(p)
          b.curve(pts,w*.0029,k%9?0x487494:gold,w*.0019,4)
          if(!k||k%6===0)b.oval(p(0).x,p(0).y,p(0).z,w*.005,w*.005,w*.005,gilt,6,3)
       }
       for(const a of [-1,1]){
         const corner=V(x+a*.5*w,top+rh*.48,z+s*.5*d)
         for(let k=0;k<4;k++){
           const t=.067*k
           b.post(corner.x-a*.28*w*t,corner.y-t*.086*w+.012*w,corner.z-s*d*.5*t,w*(.009-.001*k),w*(.033-.004*k),gilt,.001,5)
         }
       }
    }
    cy=top+.014*w+rh*.64
    if(j===floors-1){
       const y0=top+rh+.014*w
       b.post(x,y0,z,w*.036,w*(spire?.32:.114),gold,.012,7)
       for(let k=0;k<(spire?5:2);k++)b.oval(x,y0+w*(.025+k*.044),z,w*(.049-.006*k),w*.016,w*(.049-.006*k),gilt,8,4)
       if(!gate)wall(x,y+(y0-y)*.5,z,W*.65,y0-y,W*.47)
       else for(const a of [-1,1])wall(x+.33*W*a,y+h*.5,z,W*.19,h,W*.6)
    }
    w*=spire?.911:.796
 }
}
export function summit(scene:T.Scene,wall:Wall,tree:Tree,banner:Banner){
 flora=rng(1312);random=rng(724)
 const b=new Batch()
 const finish=()=>{ if(b.p.length)b.mesh(scene) }
 function mountain(x:number,y:number,z:number,rx:number,rz:number,flat=.55,floating=false,detail=1){
   const h=floating?rx*.89:y+28
   crag(b,x,z,y-h,h,rx,rz,0,floating?1:9,flat,floating,2)
   const steps=floating?6:7
   for(let k=0;k<steps;k++){
      const t=(k+.52)/steps
      const r=floating?Math.pow(t,.63):1.03*(flat+(1-flat)*sqrt(1-t))
      wall(x,y-h+h*t,z,rx*r*1.73,h/steps,rz*r*1.7,true)
   }
   const count=floating?17:detail?24:14
   for(let j=0;j<count;j++){
      const a=j*TAU/count+.12*random(),f=.57+.43*random(),size=rx*(.078+.141*random())
      const u=x+rx*cos(a)*(floating?.78:.88*(flat+(1-flat)*sqrt(1-f)))
      const v=z+rz*sin(a)*(floating?.77:.915*(flat+(1-flat)*sqrt(1-f)))
      const tip=floating?y-random()*5:y-h*(1-f)
      const len=floating?(.22+.76*random())*h:min(tip+25,h*(.35+.61*random()))
      crag(b,u,v,tip-len,len,size,size*.85,cos(a)*rx*(floating?-.36:.31),sin(a)*rz*(floating?-.34:.21),.17+random()*.34,floating,detail)
      if(j%4!==0){
        const st=clamp(size*.78,4,16)
        tree(b,u,tip-1,v,st,j%8===3)
        if(detail&&!floating){
          tree(b,u+.28*size,tip-2,v,st*.77)
          tree(b,u-.14*size,tip-.5,v+.2*size,st*.43)
        }
      }
   }
 }
 // Masses recede away from the flight corridor. The central flank carries
 // the teahouses, with the upper lake displaced towards the illuminated side.
 for(const [x,y,z,rx,rz,flat] of [
    [31,328,-333,227,131,.57],[-99,387,-395,118,127,.176],[-162,339,-345,87,95,.19],
    [56,245,-193,217,126,.54],[69,144,-125,161,110,.52],[-72,128,-145,95,76,.18],
    [224,236,-308,92,102,.47],[-245,256,-323,81,91,.46],[314,183,-357,93,111,.34],
    [-320,163,-205,92,101,.31],[14,83,-65,65,81,.39],[226,104,-114,89,88,.22]
 ]){mountain(x,y,z,rx,rz,flat,false,rx>=86?1:0);finish()}
 for(const [x,z,y,rx,d] of [[44,-282,324,144,77],[24,-213,296,149,91],[73,-163,291,121,83],[104,-128,298,69,52],[133,-73,221,88,42],[137,-23,139,78,42],[146,10,76,74,39]]){
    crag(b,x,z,-16,y+16,rx,d,12,-8,.912,false,2)
    wall(x,y*.5,z,rx*1.48,y,d*1.46,true)
    for(let j=0;j<17;j++){
       const angle=TAU*j/17,span=12+18*random()
       const u=x+rx*.86*cos(angle),v=z+d*.82*sin(angle)
       const ht=y-random()*22
       crag(b,u,v,ht*.14,ht*.86,span,span*.84,cos(angle)*17,sin(angle)*18,.4,false,1)
       if(j%4!==2)tree(b,u,ht-.8,v,7+random()*10,j%5===0)
    }
    finish()
 }
 // Main court, ivory terraces, wings and the upper lake.
 for(let j=0;j<5;j++){
   b.box(39,328+2*j,-268,212-4*j,3.5,119-2*j,j===3?gold:j===0?stone:wallWhite)
 }
 wall(39,318,-268,204,40,112)
 for(const s of [-1,1]){
   b.box(39+s*65,309,-256,79,35,90,stone)
   for(let k=0;k<9;k++){
     const p=39+s*(26+k*9.35)
     b.box(p,311,-210,3.45,34,3.1,ivory)
     b.box(p,324,-210,4,3,3.5,gold)
     b.box(p,306,-210,4,3,3.5,pearl)
   }
 }
 b.box(40,310,-250,56,34,82,stone)
 b.box(40,301,-178,57,12,34,pearl)
 wall(40,301,-178,57,12,34)
 pavilion(b,wall,40,338,-278,121,2,'hall')
 for(const s of [-1,1]){
   pavilion(b,wall,40+78*s,338,-250,45,1,'court')
   for(let j=0;j<4;j++){
      const x=40+s*(65+8*j)
      tree(b,x,338,-223+random()*15,8+random()*11,j!==1,true)
   }
   rail(b,40+s*27,338,-214,67*s,0,3.6,15)
   banner(scene,b,40+s*34,338,-221,20)
 }
 for(let j=0;j<29;j++){
   const rise=336.6-j*.986
   b.box(40,(rise+301)*.5,-212+1.13*j,28+j*.16,rise-301,1.32,ivory)
   if(j%5===0)wall(40,(rise+300)*.5,-210+1.13*j,30,rise-300,5.8)
   for(const s of [-1,1])b.box(40+s*(14+j*.08),rise+1.33,-212+1.13*j,1.52,2.77,1.34,pearl)
 }
 wall(69,303.3,-175,169,6.8,167,true)
 crag(b,62,-179,148,151,107,106,1,3,.936,false,2)
 for(let j=0;j<18;j++){
    const a=.37+j*.154
    if(a>.71&&a<1.33)continue
    const u=69+cos(a)*90,v=-175+sin(a)*89
    crag(b,u,v,122,186+random()*7,18,21,7,17,.61,false,1)
    tree(b,u,306,v,9+random()*12,j%5===0)
 }
 b.post(69,298,-175,94,8.1,stone,90,56)
 b.post(69,305,-175,87,1.7,0x2a9193,87,56)
 for(const [x,z,w,d] of [[18,-128,29,23],[142,-175,40,32],[40,-179,53,26]]){
   b.box(x,301,z,w,12,d,wallWhite)
   b.box(x,306.8,z,w+.53,.62,d+.58,gold)
   wall(x,302,z,w,10,d)
 }
 for(let j=0;j<12;j++){
   const x=1.8+j*11
   b.box(x,306.91,-155,11.3,.89,9,pearl)
   if(x<26||x>53)rail(b,x-5,307.4,-150.6,10,0,1.72,4)
   if(x>25&&x<55)b.box(x,306.8,-163,12,.92,18,ivory)
 }
 wall(65,306.86,-155,135,1,9)
 finish()
 pavilion(b,wall,224,236,-308,62,5,'spire')
 pavilion(b,wall,-245,256,-323,65,2,'court')
 pavilion(b,wall,-99,387,-395,37,1,'court')
 pavilion(b,wall,-320,163,-205,54,3,'spire')
 pavilion(b,wall,314,183,-357,47,2,'court')
 viaduct(b,wall,-113,262,-155,9,37,13,119)
 viaduct(b,wall,-39,165,-63,7,32,11,99)
 // Pilgrims' gallery, staggered against the cliff. Leave a generous clear
 // corridor above it for the eastern approach and below it for the grotto.
 viaduct(b,wall,-33,255,-34,7,32,12,98)
 viaduct(b,wall,48,190,-7,4,35,10.4,75)
 for(const [x,y,z,w,h] of [[-101,255,-34,35,1],[-24,255,-34,25,1],[47,255,-34,55,2],[14,190,-7,24,1],[96,190,-7,31,1]]){
    pavilion(b,wall,x,y,z,w,h,h===2?'hall':'court')
    for(const s of [-1,1]){
       const u=x+w*.43*s
       crag(b,u,z-14,y-109,109,18,16,s*16,9,.46,false,1)
       tree(b,u,y-1,z-7,11+random()*3,s===1,true)
    }
    if(h===2){
       banner(scene,b,x-18,y,z+7,14)
       banner(scene,b,x+18,y,z+7,14)
    }
 }
 finish()
 for(const [x,y,z,w,h] of [[-99,323,-212,48,2],[-147,281,-191,38,3],[138,336,-234,34,2],[18,307,-128,27,1],[-36,301,-133,38,1],[-1,324,-209,21,1]]){
    crag(b,x,z,y-83,83,w*.727,w*.85,0,9,.8,false,1)
    b.box(x,y-1,z,w*.95,2,w*.76,wallWhite)
    pavilion(b,wall,x,y,z,w,h,h===3?'spire':'court')
    tree(b,x+w*.54,y-1,z+6,11,true)
 }
 // Chain of little roofed pavilions winding down to the mountain gate.
 for(let i=0;i<11;i++){
    const x=-47+11*i,z=-103+i*5+13*cos(i*.45),y=296-i*3.8
    b.box(x,y,z,17,2,12,ivory)
    b.box(x,y-.96,z,17.3,.8,12,gold)
    b.post(x,y-117,z,2.61,117,wallWhite)
    if(i%2===0){crag(b,x,z-14,98,y-116,24,19,-22,16,.46,false,1);tree(b,x,y-18,z-9,11,i%3===0)}
    for(const s of [-1,1])b.post(x+5*s,y+.8,z+4,.52,i%3===0?4:1.9,vermilion)
    if(i%3===0)roof(b,x,y+4,z,18,13,4,false)
 }
 finish()
 viaduct(b,wall,279,212,-213,6,29,11,120)
 viaduct(b,wall,225,113,-91,6,26,9,84)
 finish()
 // Multi-level courtyards cut into the cliff. The gate is penetrable.
 for(const [x,y,z,w,n] of [[-115,262,-156,47,2],[-229,262,-155,31,1],[-58,262,-153,26,1],
  [-13,262,-155,35,1],[-99,165,-64,32,1],[18,165,-63,33,1],[307,212,-213,46,2],
  [337,113,-91,23,1],[194,113,-91,25,2],[40,307,-179,51,1],[142,307,-175,39,2]]){
   pavilion(b,wall,x,y,z,w,n,w===51?'gate':'court')
   if(w===51){for(const a of [-1,1])banner(scene,b,x+31*a,y,z+12,14)}
   if(x===-13||x===337)finish()
 }
 for(const [x,z,y,r] of [[-256,-155,262,39],[-111,-155,262,46],[-94,-63,165,36],[194,-91,113,35],[338,-91,113,42],[316,-213,212,52],[17,-64,165,36],[154,-182,303,43]]){
   crag(b,x,z,-5,y+4,r,r*.79,-6,-19,.64,false,1)
   wall(x,y/2,z,1.4*r,y,1.12*r,true)
   for(let j=0;j<5;j++){
     const a=j*TAU/5
     tree(b,x+.5*r*cos(a),y-1,z+.43*r*sin(a),7+random()*9,random()<.4)
   }
 }
 finish()
 // East chime terrace remains at its original story / landing coordinates.
 mountain(208,338,-165,60,55,.82,true)
 b.post(208,337,-165,50,10,stone,53,16)
 b.post(208,346,-165,52,1,gold,53,16)
 b.post(208,347,-165,53,2,ivory,54,16)
 for(let j=0;j<24;j++){
   const a=TAU*j/24,l=TAU*(j+1)/24
   for(const r of [13,15,40,47])b.rod(V(208+cos(a)*r,349.04,-165+sin(a)*r),V(208+cos(l)*r,349.04,-165+sin(l)*r),.13,r===15?tile:gold,.12,4)
   if(j%4===0){tower(b,208+cos(a)*46,349,-165+sin(a)*46,6);needle(b,208+cos(a)*48,338,-165+sin(a)*48,15)}
 }
 wall(208,343,-165,100,12,100,true)
 pavilion(b,wall,224,349,-187,25,1,'gate')
 banner(scene,b,183,349,-144,18)
 for(const s of [-1,1]){
   tree(b,194+s*11,348,-195,11,true,true)
   b.rod(V(206,343,-165),V(141,316,-200+s*31),1.28,gold,.57)
 }
 finish()
 // Four successive cataracts spill from the right-hand side of the upper lake.
 for(const [x,y,z,X,Y,Z,w] of [[102,307,-121,124,224,-58,61],[124,225,-47,144,142,-5,73],
     [144,142,1,154,79,26,51],[154,78,30,165,-3,53,68],[-44,266,-186,-59,160,-89,17],[-68,165,-116,-80,-2,28,29]]){
    b.oval(x,y-3,z,w*.685,3.4,21,0x4fadb8,32,6)
    for(let j=0;j<7;j++){
       const u=(j-3)/6*w
       cascade(scene,V(x+u,y+.28,z+random()*5),V(X+u*1.01,Y-5,Z+random()*4),w*(.155+random()*.153),0)
    }
    for(let j=0;j<11;j++){
       const u=X+w*(random()-.5)
       b.rock=true;b.oval(u,Y-10,Z-7,9+random()*16,11,11,0x647c87,9,5);b.rock=false
    }
    if(Y>0){
       crag(b,X,Z-12,-5,Y+3,w*.94,38,-3,-6,.91,false,1)
       b.oval(X,Y-1.5,Z,w*.8,2,23,0x59b8bc,27,6)
       for(let i=0;i<19;i++){
         const a=TAU*i/19
         const u=X+cos(a)*w*.824,v=Z+sin(a)*21
         if(sin(a)>.43&&Math.abs(cos(a))<.73)continue
         crag(b,u,v,Y-47,48+8*random(),9,8,5,-5,.55,false,0)
         if(i%2)tree(b,u,Y+4,v,9+random()*6)
       }
    }
    for(const s of [-1,1]){
       const u=x+s*w*.724
       crag(b,u,z-17,-13,y+12,24,33,s*20,4,.28,false,1)
       tree(b,u,y-1,z-17,11+random()*6,random()<.38)
    }
 }
 cascade(scene,V(196,345,-134),V(308,498,-273),6,36)
 finish()
 // Winding floating stairs string the lower terraces to the western sanctuary.
 for(let i=0;i<56;i++){
   const curve=(t:number)=>V(-190-72*t+42*sin(t*7+.1),138+t*237,189-t*330)
   const f=i/55,pt=curve(f),sec=curve(f+.01).sub(pt).normalize()
   const side=V(-sec.z,0,sec.x).normalize()
   const step=(a:number,y:number,k:number)=>pt.clone().addScaledVector(side,a).add(V(sec.x*k,y,sec.z*k))
   for(const [y,c,w] of [[0,pearl,10.5],[-1.16,gold,10.76]]){
     b.face(step(-w,y,-3.3),step(w,y,-3.3),step(w,y,3.3),step(-w,y,3.3),c)
   }
   for(const s of [-1,1]){
     b.face(step(10.5*s,0,-3.3),step(10.5*s,0,3.3),step(10.5*s,-1.16,3.3),step(10.5*s,-1.16,-3.3),gold)
     b.face(step(-10.5,0,s*3.3),step(10.5,0,s*3.3),step(10.5,-1.16,s*3.3),step(-10.5,-1.16,s*3.3),ivory)
   }
   if(i%3===0)needle(b,pt.x,pt.y-1,pt.z,7,gilt)
 }
 finish()
 // Floating islands: hanging jade keel, broken fragments, gilded braces.
 for(const [x,y,z,r,l] of [[-262,372,-170,50,1],[-278,483,-379,33,1],[-168,507,-562,30,2],[-9,578,-535,59,1],
   [225,482,-398,41,4],[305,372,-165,37,1],[-373,412,31,34,1],[116,567,-540,29,1],
   [392,569,-575,28,0],[606,290,289,62,3],[266,187,390,34,1],[-624,337,-849,65,3],[570,517,-770,51,1],[910,364,-287,86,1]]){
   mountain(x,y,z,r,r*.828,.91,true,0)
   b.post(x,y-3,z,r*.723,4.1,ivory,r*.803,16)
   b.post(x,y+.14,z,r*.81,1.12,gilt,r*.81,16)
   if(l)pavilion(b,wall,x,y+1.27,z,r*(l===4?.88:1.24),l,l>=3?'spire':'court')
   for(let i=0;i<8;i++){
     const a=i*TAU/8+.13
     const u=x+cos(a)*r*.78,v=z+sin(a)*r*.67
     const p=[V(u,y+2,v),V(x+cos(a)*r*.85,y-r*.185,z+sin(a)*r*.76),V(x+cos(a)*r*.53,y-r*.642,z+sin(a)*r*.49),V(x,y-r*.94,z)]
     b.curve(p,r*.023,gilt,r*.034)
     const tip=r*(.46+.36*random())
     b.rod(p[1],V(u,y-tip,v),r*.019,gold,r*.011)
     needle(b,u,y-tip,v,r*.238,i%2?gilt:0x62c2c0)
     if(i%3===0)tree(b,u,y,v,9,true)
     if(i%3===1)crag(b,x+cos(a)*r*1.23,z+sin(a)*r*.99,y-tip,r*.2,r*.097,r*.096,1,0,.52,true,0)
   }
   needle(b,x,y-.776*r,z,.566*r,0x7cdbda)
   for(const s of [-1,1]){const a=V(x+r*s*.21,y-r*.736,z); b.curve([a,V(x+r*s*.14,y-r*.986,z+r*.1),V(x,y-r*1.27,z)],.77,gilt,.24)}
   if(r>58)cascade(scene,V(x,y+1,z+r*.68),V(x-18,y-2.03*r,z+r*.93),r*.127,0)
   finish()
 }
}
