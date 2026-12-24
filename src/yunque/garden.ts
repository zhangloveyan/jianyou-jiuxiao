import type * as T from 'three'
import {Batch,V,cos,sin,rng,tint,blend,TAU,mix,noise,smooth} from '../forms'
import {gardenTree as tree,tuft,treetops} from '../canopy'
import {hulls} from '../land'
import {Springs,cuts} from './water'
export function block(x:number,y:number,z:number,w:number,h:number,d:number,round=false){
  hulls.push({x,y:y+h/2,z,w:w/2,h:h/2,d:d/2,round})
}

// Independent stone and root clusters. Each cluster is built in the tangent frame
// of an actual point on the ridge, so turning the camera reveals real relief.
const seedStone=rng(83744)
function stone(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,a:number,root=false,wet=false){
  const rand=seedStone
  const old=b.rock
  b.rock=true
  const base=wet?blend(0x344459,0x687974,rand()):blend(0x56666d,0xa6a796,rand())
  const slope=(rand()-.5)*.46,lean=(rand()-.5)*.54
  const n=7,c=cos(a),s=sin(a),p=rand()*1.8,segments=[]
  for(let i=0;i<n;i++){
    const phi=(i+rand()*.31)*TAU/n+p
    segments.push([cos(phi)*(.84+.23*rand()),sin(phi)*(.75+.47*rand()),rand()-.5])
  }
  let last=0
  for(let row=0;row<4;row++){
    const t=[-1.,-.31,-.065,.012][row]
    const k=[.54,1.07,.97,.63][row]*(.81+.26*rand())
    const idx=b.p.length/3
    for(let i=0;i<n;i++){
      const [u,v,g]=segments[i]
      const dx=w*(k*u+lean*t),dz=d*(k*v+t*.3)
      const dy=y+t*h+(.6+.4*t)*(u*slope+.17*g+.086*rand())*Math.min(w,h)
      b.vertex(x+c*dz-s*dx,dy,z+s*dz+c*dx,tint(base,[.53,.78,.91,1.06][row]*(1.+g*.23)))
    }
    if(row)b.connect(last,idx,n)
    else for(let i=1;i<n-1;i++)b.i.push(idx,idx+i,idx+i+1)
    last=idx
  }
  const top=b.vertex(x,y+.08*Math.min(w,h),z,root?0x6f8055:tint(base,1.09))
  for(let i=0;i<n;i++)b.i.push(top,last+(i+1)%n,last+i)
  b.rock=old
  // Keep the shore and large jutting shelves solid, while leaving the small
  // scatter and vines clear of the player and camera.
  if(w>=2.4&&h>1.8){
    const rx=Math.hypot(w*s,d*c),rz=Math.hypot(w*c,d*s)
    block(x,y-h*.81,z,1.76*rx,h*.81+.08*Math.min(w,h),1.76*rz,true)
  }
  if(!root)return
  const edge=rand()>.32
  for(let j=0;j<8;j++){
    const t=(rand()-.5)*1.45,rad=rand()*.56
    const r=Math.min(4,w*(.24+.48*rand()))
    tuft(x+c*d*rad-s*t*w,y+.09*w+t*w*slope+.11*r,z+c*t*w+s*d*rad,r,blend(0x184739,0x879e4d,rand()))
  }
  if(edge&&h>2.5){
    const len=Math.min(13,h*.68)*(.55+.62*rand()), shift=rand()-.5
    for(let v=0;v<3;v++){
      const offset=shift+v*.13,steps=6+Math.floor(8*rand())
      const k=len*(.45+.65*rand())
      for(let j=0;j<steps;j++){
        const t=j/steps
        const dx=w*offset+.18*sin(j+v),dz=d*(.89+.11*sin(t*5.))
        tuft(x+c*dz-s*dx,y+.25-k*t,z+c*dx+s*dz,(.42+Math.min(2.1,w*.42)*(1.-t))*(.71+.53*rand()),blend(0x194435,0x7b954e,rand()*.8))
      }
    }
  }
}
function brokenRim(b:Batch,n:number,m:number,w:number,d:number,h:number,flat:boolean,floating:boolean,hit:boolean){
  const rand=seedStone
  const end=b.p.length/3-n
  const count=hit?Math.min(26,Math.round(3+Math.max(w,d)/3)):2
  const width=Math.min(11,Math.min(w,d)*.29)
  if(width<1.65)return
  for(let j=0;j<count;j++){
    const i=Math.floor(rand()*n)
    const a=i*TAU/n
    const row=(j%3===1&&h>13)?1+Math.floor((m-2)*rand()):0
    const idx=3*(end+i-n*row)
    const x=b.p[idx],y=b.p[idx+1],z=b.p[idx+2]
    if((x>-24&&x<22&&z>-20&&z<25&&y>=288)||flat&&((z>-85&&x>87&&x<189&&y>110)||(z>-29&&Math.abs(x)<34&&y>240)))continue
    if(floating&&row>0)continue
    if(floating&&flat&&z>-432&&z< -395&&x>-329&&x< -186)continue
    if(x>16&&x<63&&z<-151&&z>-261&&y>307)continue
    const r=width*(.43+.62*rand())
    const k=row?1.72:1.
    const high=flat?r*.24:row?r*.47:r*(.14+rand()*.54)
    const drop=Math.min(h*(floating?.27:.59),(.81+rand()*1.9)*r*k)
    const ang=a+(rand()-.5)*.63
    const wet=!!(row&&rand()<.4)
    stone(b,x,y+high,z,r,drop,.87*r,ang,!wet,wet)
    if(!hit||floating)continue
    for(let v=0;v<2;v++){
      const t=(v?-.73:.73)*r
      stone(b,x+cos(a)*r*.32-sin(a)*t,y+high-(.17+rand()*.72)*drop,z+sin(a)*r*.32+cos(a)*t,r*(.58+.28*rand()),drop*(.58+.48*rand()),r*.57,ang,rand()>.58,wet)
    }
  }
}
const randPlants=rng(161)
function fronds(b:Batch,x:number,y:number,z:number,s:number){
   const r=randPlants,c=blend(0x315038,0x70883e,r())
   for(let j=0;j<25;j++){
      const a=j*2.4, d=s*.59*r(), dx=x+d*cos(a),dz=z+d*sin(a)
      const h=s*(.45+.88*r()),side=s*(.11+r()*.43),w=h*(.054+.047*r())
      const low=b.vertex(dx-sin(a)*w,y-.19*h,dz+cos(a)*w,tint(c,.64))
      const right=b.vertex(dx+sin(a)*w,y-.19*h,dz-cos(a)*w,tint(c,.64))
      const top=b.vertex(dx+cos(a)*side,y+h,dz+sin(a)*side,blend(0x9eb457,0xd4cf74,r()))
      b.i.push(low,top,right)
   }
}
function foreshore(b:Batch){
 const rand=seedStone
 for(const [x,z,r,ht] of [[-29,-145,7,4],[-16,-158,8,8],[-8,-151,4,3],[3,-158,6,4],[13,-163,5,3],[20,-171,4,3],[-47,-137,9,5],[78,-158,7,4],[139,-158,6,4],[-46,-209,5,3],[151,-144,6,4],[-40,-107,7,5],[99,-89,6,4],[-21,-103,4,3]]){
    for(let j=0;j<13;j++){
      const t=Math.sqrt(j/11),a=j*2.4,xx=x+cos(a)*r*1.65*t,zz=z+sin(a)*r*1.39*t
      const w=r*(1.05-.76*t)*(.69+.5*rand())
      const h=ht*(1.-t*.89)*(.66+.63*rand())
      stone(b,xx,306.9+h,zz,w,h+3,w*.73,a*.13,j<6&&j%3!==0,j>3)
      if(j===0&&r>=6)tree(b,xx,306.9+h,zz,r*(.97+rand()*.67),false,true)
      if(j<7){
        for(let l=0;l<4;l++){
          const phi=l*2.4+j,u=xx+w*.38*cos(phi),v=zz+w*.28*sin(phi)
          fronds(b,u,306.85+h,v,.18*w+.18)
          tuft(u,306.94+h+.09*w,v,.52*w,blend(0x235637,0x8ba456,randPlants()))
        }
      }
      if(j>3){
         const u=xx+cos(a)*w*.62,v=zz+sin(a)*w*.72
         fronds(b,u,306.68,v,.41+randPlants()*.93)
         if(j%2===0)fronds(b,u+.18,306.78,v+.16,.97+randPlants()*.93)
         for(let l=0;l<3;l++){
           const ang=l*2.4,rx=u+cos(ang)*w*.45,rz=v+sin(ang)*w*.44
           tuft(rx,307.05,rz,.63+.34*w,l===0?0x356e54:l===1?0x649354:0x88a449)
         }
      }
    }
 }
}
export class Garden{
  rand=rng(55195)
  b=new Batch()
  water:Springs
  constructor(readonly scene:T.Scene){this.water=new Springs(scene)}
  finish(){
    if(this.b.p.length)this.b.mesh(this.scene)
  }
  // The rings share a band of persistent fractures; steep rock faces split
  // and rejoin instead of turning into a stack of horizontal discs.
  cliff(x:number,y:number,z:number,w:number,d:number,bottom:number,floating=false,hit=true,flat=false){
    const {b,rand}=this
    const h=y-bottom,seed=rand()*580,small=w<24
    const n=small?14:w>65?64:30,m=small?6:12
    b.rock=true
    let last=0
    const line=(v:number)=>floating?(flat?.038+.947*Math.pow(Math.sin(v*1.64),.9):.069+.922*Math.pow(Math.sin(v*1.74),.74)):
      flat?.98-.13*sin(3.14159*v):.93+.14*sin(TAU*v+seed)-.18*v
    for(let row=0;row<=m;row++){
      const t=row/m,level=t<1?t*.978:1
      const start=b.p.length/3
      for(let j=0;j<n;j++){
        const a=j*TAU/n,c=cos(a),s=sin(a),u=seed+5*c,v=5*s
        const groove=noise(1.75*u,1.75*v),jag=noise(u+level*1.22,v-1.7*level)
        const seam=noise(1.07*u+seed,1.1*v+8*t)
        const dy=Math.min(h*.104,small?8:19)*(seam-.5)
        const fracture=(noise(u*2.21+.94*t,v*2.21-1.6*t)-.5)*(.08+.12*(1.-t))
        const off=(flat?.095:.36)*(jag+groove-1)+(flat?.069:.334)*(seam-.47)+fracture*(flat?.32:1.)+.052*sin(3*a+seed+5*t)*(flat?.29:1.)
        const r=line(t)*(1+off+(flat?.032:.098)*sin(5*a+seed))*(t===1?(flat?.956:.859):1)
        const stone=blend(0x405866,0x9da395,.64*groove+.28*jag+.08*seam)
        const c0=t===1?blend(0x526449,0x878774,groove):tint(stone,.74+.29*seam+.14*t)
        const unit=(floating&&flat)?.025:1.
        const xx=x+w*(r*c+(flat?.029:.21)*unit*(1-t)*sin(seed)),yy=bottom+h*level+(row===m?(flat?-.32*Math.abs(dy):dy*.81-.21):dy)
        let zz=z+d*(s*r+.07*unit*(1-t))
        if(floating&&flat&&d>70){
          const tight=.83+.11*t
          b.vertex(x+w*(r*c)*tight,yy,z+d*(s*r)*tight,c0)
        }else b.vertex(xx,yy,zz,c0)
      }
      if(row)b.connect(last,start,n);else if(floating)for(let k=1;k<n-1;k++)b.i.push(start,start+k,start+k+1)
      last=start
    }
    brokenRim(b,n,m,w,d,h,flat,floating,hit)
    const center=b.vertex(x,y,z,flat?0x536b59:0x698558)
    for(let j=0;j<n;j++)b.i.push(center,last+(j+1)%n,last+j)
    b.rock=false
    if(hit)for(let j=0;j<(floating?4:2);j++){
      const step=floating?.25:.5,t=j*step,r=line(t+step*.5)*(flat?.975:.949)
      block(x+.12*w*(1-t)*sin(seed),bottom+h*t,z+.07*d*(1-t),2*r*w,h*step,d*r*2,true)
    }
  }
  grove(x:number,y:number,z:number,r:number,h:number,count:number,blossom=false){
    const {b,rand}=this
    for(let j=0;j<count;j++){
      const phi=j*2.4,rad=r*Math.sqrt(j/count),p=x+rad*cos(phi),q=z+rad*sin(phi)*.74
      tree(b,p,y-.24,q,h*(j===0?1:.44+rand()*.5),blossom&&(j===0||rand()>.52),j===0)
      for(let i=0;i<5;i++)tuft(p+(rand()-.5)*h*.65,y+.35+rand(),q+(rand()-.5)*h*.7,h*(.12+rand()*.19),blend(0x1d4d40,0x87a054,rand()))
    }
  }
  crag(x:number,y:number,z:number,r:number,d:number,bottom:number,pink=false,sky=false){
    this.cliff(x,y,z,r,d,bottom,sky)
    if(![-44,-492,-279,363,-134,-155,201,237,-137].includes(x))
      this.grove(x,y,z,Math.min(r,d)*.59,Math.min(19,r*.81),Math.ceil(r*.33),pink)
    if(!sky||r>20){
      for(let j=0;j<5;j++){
        const a=this.rand()*TAU,t=.59+this.rand()*.39
        const v=sky?.82:.68
        const cx=x+cos(a)*r*v,cz=z+sin(a)*d*v,cy=y-(y-bottom)*(1-t)
        const s=.26+.29*this.rand()
        this.cliff(cx,cy,cz,r*s,d*s,sky?bottom+(cy-bottom)*(.09+.2*sin(6.26*s+3*a)):cy-(y-bottom)*.54,sky,false)
        for(let l=0;l<6;l++)tuft(cx+(this.rand()-.5)*r*s,cy+this.rand()*1.7,cz+(this.rand()-.5)*d*s,Math.min(10,r*s)*(.31+this.rand()*.48),blend(0x285e44,0x789440,this.rand()))
      }
    }
    const {rand}=this
    for(let i=0;i<2;i++){
      const a=rand()*TAU,t=rand()*.42+.37
      const xx=x+cos(a)*r*.89,zz=z+sin(a)*d*.89
      const top=mix(bottom,y,t)
      this.cliff(xx,top,zz,r*.35,d*.4,sky?bottom+(top-bottom)*(.22+.16*sin(a)):bottom-1,sky,false)
      this.grove(xx,top,zz,r*.17,Math.min(10,r*.38),3)
    }
  }
  // Break the silhouette of each pool with a continuous, irregular shelf.
  // The spillway is lowered locally along the lip, leaving the falls clear.
  shore(x:number,y:number,z:number,w:number,d:number,spill:number,gap:number,main=false){
    const {b,rand}=this
    const n=96
    b.rock=true
    let last=0
    for(let j=0;j<6;j++){
      const start=b.p.length/3
      for(let i=0;i<n;i++){
        const a=TAU*i/n,c=cos(a),s=sin(a),t=noise(5*c+x,5*s+z)
        const f=s>0?smooth(gap-3,gap+6,Math.abs(x+w*c-spill)):1
        const v=[.85,.92,.99,1.033,1.047,.81][j]+(t-.5)*.094
        const shore=[-2.3,-.65,1.27,2,.7,-21][j]+(t-.42)*4.1-(main?2.05:0)
        b.vertex(x+c*w*v,y+mix(j===5?-32:-23.6,shore,f),z+s*d*v,j===3?0x678448:0x697983)
      }
      if(j)b.connect(last,start,n)
      last=start
    }
    b.rock=false
    if(main)return
    for(let i=0;i<n;i++){
      const a=i*TAU/n,xx=x+w*cos(a),zz=z+d*sin(a)
      if(sin(a)>0&&Math.abs(xx-spill)<gap+3)continue
      if(sin(a)<-.48)continue
      const s=1+rand()*2.4
      b.rock=true
      b.oval(xx,y+s*.17,zz,1.9*s,s,1.6*s,0x839389,7,4);b.rock=false
      if(i%4===0)this.grove(xx,y+1,zz,s*1.56,s*2.34,3,i%19===0)
      else tuft(xx,y+1.9,zz,4.65,0x77964c)
    }
  }
  ridge(){
    const w=this.water
    // The stone setting recedes under the east lip of the lake. The water
    // route passes clear of both the original cavern and the crossing below.
    this.cliff(32,335.4,-280,133,62,-32,false,true,true)
    this.cliff(48,304.9,-152,135,84,-24,false,true,true)
    w.pool(48,306.9,-149,139,83)
    this.shore(48,306.9,-149,139,83,114,54,true)
    foreshore(this.b)
    block(48,304.8,-149,271,2,163,true)
    for(const [x,y,z,r,d,base,pink] of [
      [-67,336,-228,31,31,40,1],[-53,336,-203,21,18,165,0],[4,335,-210,16,19,130,1],
      [82,335,-212,20,22,117,0],[138,336,-225,19,21,92,1],[155,325,-245,32,40,15,0],
      [-95,308,-161,31,43,-17,0],[-87,319,-191,26,31,16,1],[-60,311,-116,26,29,102,0],
      [-34,308,-85,23,23,30,0],[-9,307,-78,20,15,65,1],[68,307,-76,18,14,49,0],
      [176,315,-127,30,35,4,1],[180,334,-214,24,39,0,0],[241,333,-157,27,40,27,0],
      [-140,258,-173,28,53,2,0],[-158,209,-128,33,35,27,0],[253,213,-112,36,51,-7,0],
      [-31,327,-192,34,29,255,0],[2,318,-184,16,22,234,0],[16,315,-194,13,17,247,0],
      [65,325,-196,15,23,205,0],[103,326,-192,29,28,201,0],[138,313,-183,26,24,191,0],
      [41,297,-77,10,12,195,0],[57,301,-71,14,14,223,0],
      [-61,253,-66,41,25,105,0],[-87,221,-41,32,27,74,1],[-61,198,-30,34,33,98,0],
      [46,263,-54,17,19,138,0],[67,260,-29,18,23,139,0],[48,185,-28,18,21,56,0],
      [56,240,-56,19,22,135,0],[52,184,-34,23,26,56,0],
      [-88,347,-302,38,51,-16,0],[122,343,-328,41,38,-20,0],
      [-50,361,-364,42,54,68,0],[58,344,-363,28,44,78,0],
      [200,342,-138,21,19,252,1],[228,310,-129,23,30,114,0],[174,307,-121,22,19,210,0],
      [213,274,-79,32,42,-14,0],[184,237,-57,28,28,19,1],
    ])this.crag(x,y,z,r,d,base,!!pink)
    this.finish()
    // Three basins and staggered falls. The heights and pools meet at the
    // same world positions in both the film and free flight.
    this.cliff(118,304.9,-105,47,32,24,false,true,true)
    w.pool(115,306.9,-105,48,38)
    this.cliff(127,225.4,-53,65,35,-17,false,true,true)
    w.pool(127,227,-53,67,39)
    this.cliff(151,137,-1,77,43,-18,false,true,true)
    w.pool(149,139,-1,82,47)
    this.shore(149,139,-1,82,47,151,48)
    this.shore(127,227,-53,67,39,134,34)
    this.shore(115,306.9,-105,48,38,113,30)
    for(const [x,y,z,width,drop,run,drift] of [[113,306.9,-72,57,80,21,9],[134,227,-17,65,88,28,13],[151,139,41,78,139,37,8]]){
      w.fall(x,y,z,width,drop,run,drift)
      const streams=cuts(y)
      const lips=[-.49,...streams.slice(0,-1).map((k,i)=>(k[1]+streams[i+1][0])*.5),.48]
      for(let k=0;k<lips.length;k++){
        const side=lips[k], xx=x+side*width, zz=z-side*side*width*.24
        const size=(k===0||k===lips.length-1)?.115*width:.049*width
        for(let j=0;j<3;j++){
          const a=1.49+(seedStone()-.5)*.68
          const dx=(seedStone()-.5)*size
          const top=y+size*(.64+seedStone()*.34)-[0,.097,.26,.49][j]*drop
          const depth=drop*(.34+.18*seedStone())
          const off=[-.16,.032,.207][j]
          stone(this.b,xx+dx+off*drift*.37,top,zz+off*run,size*(.78+seedStone()*.44),depth,size*1.36,a,j<2||k===0,true)
        }
      }
      // Preserve the established placement seed downstream of the old seven spray pairs.
      for(let i=0;i<14;i++)this.rand()
    }
    for(const [x,y,z,r,d,base,pink] of [
      [78,309,-77,14,18,98,0],[153,311,-89,17,18,101,0],[75,235,-32,26,24,8,1],
      [97,228,-20,8,12,-4,0],[184,229,-32,16,19,16,0],[207,202,3,22,31,-3,0],
      [103,148,29,19,22,-18,0],[208,145,28,24,27,-7,1],[226,79,52,26,22,-12,0],
      [99,73,73,22,30,-18,0],[76,116,42,21,19,-22,0],[61,187,-24,16,25,-13,0],
      [242,50,93,33,42,-14,0],[83,26,121,19,36,-24,1],
      [-35,295,-6,20,22,87,1],[28,295,-10,16,21,86,0],[-137,210,139,26,31,-26,0],
      [-118,185,166,23,22,-24,1],[-167,129,190,28,35,-15,0],
      [-117,171,12,29,26,96,0],[-211,159,32,32,26,-8,0],
    ])this.crag(x,y,z,r,d,base,!!pink)
    this.cliff(152,137,1,51,31,-22,false,true,true)
    this.cliff(-139,210.35,139,23,28,47)
    this.cliff(-2,294,-6,26,16,250,true,true,true)
    this.grove(220,348,-144,16,12,6,true)
    for(const [x,y,z,r,depth] of [[-13,290,7,7,18],[8,290,8,6,18],[-16,289,12,7,17],[13,287,14,6,18],[-16,279,14,7,17],[13,277,16,6,18],[10,271,11,9,21],[45,206,-2,17,67],[37,177,-2,23,51],[53,154,12,14,72],[64,152,11,15,54],[52,141,19,19,49],[80,115,12,9,41],[29,113,4,19,65],[48,108,24,21,51],[42,84,18,18,54],[70,78,14,12,47],[42,56,20,16,42],[30,60,7,23,57],[62,28,19,22,53],[171,198,-15,9,27],[94,209,-13,7,41],[84,188,-14,8,43],[90,160,4,11,35],[123,99,44,9,41],[205,91,47,12,49]]){
      stone(this.b,x,y,z,r,depth,r*.92,1.59+(seedStone()-.5)*.57,true)
      if(y<233){
        stone(this.b,x+r*.65,y-depth*.17,z+r*.54,r*.51,depth*.94,r*.63,1.19,true)
        if(r>=12)tree(this.b,x,y+.1,z,r*.62,false,true)
      }
    }
    this.grove(227,348,-135,10,7,5)
    this.cliff(215,347.6,-169,47,51,-5,false,true,true)
    this.grove(238,348,-185,13,15,6,true)
    this.grove(184,347,-159,11,19,5)
    this.finish()
  }
  islands(){
    const w=this.water
    this.cliff(-282,553,-482,113,76,453,true,true,true)
    this.cliff(-296,575,-514,77,41,518,true,true,true)
    this.cliff(-275,560,-452,84,38,498,true,true,true)
    w.pool(-273,561,-448,86,39)
    for(const [x,y,z,r,h] of [[-320,562,-417,9,19],[-315,556,-414,6,21],[-307,553,-414,4,15],[-303,561.8,-411,2.1,10],[-299,558,-412,4,18],[-302,552,-412,3,11],[-276,562,-410,5,14],[-269,561,-413,9,22],[-266,551,-415,8,22],[-237,562,-415,5,11],[-220,561,-417,8,18],[-226,557,-417,5,17],[-329,552,-417,6,16],[-347,534,-421,11,21]])stone(this.b,x,y,z,r,h,r*.91,1.6,true)
    for(const [x,y,z,r,d,base,pink] of [
      [-355,570,-480,36,36,490,1],[-226,565,-493,34,38,488,0],[-373,561,-456,24,30,508,0],
      [-333,564,-429,12,14,493,1],[-335,569,-455,19,21,476,0],[-211,563,-431,21,22,501,1],
      [-255,562,-419,15,14,500,0],[-378,551,-510,31,33,512,0],[-279,573,-535,46,30,484,0],
      [-188,553,-477,28,31,499,0],[-354,541,-420,13,14,507,0],[-229,539,-415,10,11,501,0],
      [-44,557,-526,46,41,486,0],[-23,556,-507,15,19,520,1],[-79,556,-544,13,18,512,0],
      [-492,574,-563,35,31,512,0],[-510,578,-552,13,16,542,1],[363,494,-485,31,37,431,0],
      [-445,481,-428,12,16,444,0],[-118,497,-555,8,9,476,0]
    ])this.crag(x,y,z,r,d,base,!!pink,true)
    for(const [x,z,width,drop] of [[-289,-411,19,195],[-309,-413,5,141],[-229,-416,8,146],[-194,-440,5,115]]){
      w.fall(x,561,z,width,drop,19,.16*drop,true)
    }
    this.grove(-52,558,-550,11,14,7,true)
    this.grove(-18,557,-537,10,9,6)
    this.grove(-320,573,-542,8,14,4,true)
    w.spring(-43,337,-533,249,49)
    w.spring(360,261,-482,243,39)
    this.finish()
    treetops(this.scene)
  }
}
