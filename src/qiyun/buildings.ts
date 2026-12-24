import {V,cos,sin,TAU} from '../forms'
import {Kit,blue,ink,night,jade,slate,pale,marble,stone,amber,gold,gilt,decor,sides,light,lantern,column} from './kit'
import {roof,brackets} from './roof'

function base(b:Kit,x:number,y:number,z:number,w:number,d:number,h:number){
  let top=0
  for(const [a,s,c] of [[.18,0,stone],[.25,.34,gold],[.39,.28,marble],[.76,-.52,pale],[.83,.03,gold],[1,.62,marble]]){
    b.box(x,y+h*(top+a)/2,z,w+s,h*(a-top),d+s,c)
    top=a
  }
}
function balustrade(b:Kit,x:number,y:number,z:number,dx:number,dz:number,n:number,k:number,dy=0){
  function p(f:number,h:number){return V(x+dx*f,y+dy*f+k*h,z+dz*f)}
  for(const [height,r,c] of [[.26,.22,stone],[1.41,.124,gold],[1.56,.17,pale]]){
    b.bar(p(0,height),p(1,height),k*r,c,k*r,4)
  }
  for(let i=0;i<=n;i++){
    const q=p(i/n,0)
    b.box(q.x,q.y+1.02*k,q.z,.41*k,2.06*k,.41*k,pale)
    b.box(q.x,q.y+.22*k,q.z,.66*k,.44*k,.66*k,stone)
    b.box(q.x,q.y+1.96*k,q.z,.59*k,.18*k,.59*k,gold)
    if(i%3===0){
      b.box(q.x,q.y+2.51*k,q.z,.55*k,.88*k,.55*k,light)
      b.post(q.x,q.y+2.92*k,q.z,.8*k,.53*k,gold,.11*k,4)
    }else b.diamond(q.x,q.y+2.28*k,q.z,.38*k,gilt)
    if(i<n){
      const a=p(i/n,.44),c=p((i+1)/n,.44)
      b.face(a,c,c.clone().add(V(0,k*.81,0)),a.clone().add(V(0,k*.81,0)),marble)
      if(!dz&&b.fine){
        const d=V(0,0,.031)
        b.painted(a.clone().add(d),c.clone().add(d),c.clone().add(V(0,k*.81,d.z)),a.clone().add(V(0,k*.81,d.z)),decor.cloud)
      }
    }
  }
}
// Gold inlaid processional ramp between two real stair flights.
function court(b:Kit){
  base(b,0,-.02,0,110,61,4.98)
  // Paving and pier plinths receive the shadows of the new hall and flags.
  b.box(0,.015,45.61,120,.13,32.92,marble)
  for(const s of sides){
    b.box(21.24*s,.093,53,.23,.036,18,gold)
    b.box(21.79*s,.095,53,.11,.039,18,stone)
  }
  for(let j=0;j<14;j++){
    const z=30.81+j*.83,top=4.96*(1-j/14)
    const width=14.09+.21*j
    for(const s of sides){
      const x=(width/2+3.91)*s
      b.box(x,top/2,z,width,top,.87,marble)
      if(b.fine)b.box(x,top-.074,z+.43,width,.091,.13,stone)
    }
  }
  b.painted(V(-4,.53,42.07),V(4,.53,42.07),V(4,5.16,30.35),V(-4,5.16,30.35),decor.road)
  for(const s of sides){
    b.bar(V(4.12*s,5.19,30.3),V(4.12*s,.52,42.24),.24,gilt,.24,6)
    balustrade(b,s*17.45,5,30.32,s*3.51,11.75,5,.96,-4.62)
    balustrade(b,s*18,4.96,30.05,36.5*s,0,9,.95)
    balustrade(b,s*54.5,4.96,30.05,0,-59.95,12,1)
    balustrade(b,27.1*s,.22,61,66*s,0,14,1.22)
    {
      const x=s*27,z=46
      base(b,x,0,z,4.4,4.4,1.7)
      b.post(x,1.7,z,1.67,2.4,marble,1.27,8)
      b.post(x,4.1,z,1.69,.38,gold,1.82,8)
      lantern(b,x,8.84,z,2.13)
      b.diamond(x,9.28,z,1,gold)
      const pole=s*42
      b.post(pole,.27,50,.34,22,amber,.19,8)
      b.post(pole,.27,50,1.46,1.87,marble,.99,8)
      b.post(pole,2,50,1.11,.39,gold,1.21,8)
      b.diamond(pole,22.73,50,1.36,gilt)
      flag(b,pole-s*3.62,20.7,50,1.14,-s)
    }
  }
  for(let j=0;j<29;j++){
    const y=336.74-j*.986-337.75,z=63+j*1.13
    const width=10.32+.08*j
    for(const s of sides){
      const x=(width/2+3.68)*s
      b.box(x,(y-36)*.5,z,width,y+36,1.32,marble)
      if(b.fine)b.box(x,y-.09,z+.673,width,.18,.095,stone)
    }
  }
  b.painted(V(-3.75,-30.13,96.15),V(3.75,-30.13,96.15),V(3.75,.11,62),V(-3.75,.11,62),decor.road)
  b.box(0,-32.1,95.86,7.45,3.79,.58,stone)
  for(const s of sides){
    b.bar(V(3.86*s,.22,62),V(3.86*s,-29.99,96.15),.19,gold,.19,6)
    balustrade(b,14*s,.05,62,2.35*s,33.12,11,1.09,-28.55)
  }
}
function plaque(b:Kit){
  const w=26,h=7.15
  b.box(0,27.17,31.04,w,h,1.24,ink)
  for(const s of sides){
    b.box(0,27.17+s*h/2,31.72,w+.86,.34,.54,gilt)
    b.box(s*w/2,27.17,31.72,.34,h,.54,gold)
    b.diamond(s*(w/2+.56),27.17,31.83,1.79,gilt)
  }
  b.panel(0,27.17,31.7,w,h,decor.name)
  for(const s of sides){
    b.box(10.8*s,30.89,31,.43,3.31,.66,amber)
    b.bar(V(10.8*s,30.53,31),V(10.8*s,31,25),.35,amber)
    for(let d=0;d<2;d++)b.plume(13.42*s,24.11-d*.56,31.47,s,1,.24,[[0,0],[1.67,.66],[2.53,1.99],[1.96,2.26],[1.79,1.78]],gilt,.44)
  }
}
function mainBuilding(b:Kit){
  court(b)
  // Open hall with a real recessed foreground, roofed aisle and screen of honour.
  b.box(0,29.64,0,89,1.14,49,ink)
  b.box(0,16.86,-20.3,84,24,1.06,blue)
  b.box(0,16,0,82,22,1,night)
  b.box(0,5.04,11,82,.1,23,0x86715e)
  for(const s of sides){
    b.box(s*41,16.7,0,1.2,23.4,41,marble)
    b.box(s*26.85,16.8,19.75,30.1,23.6,1.64,pale)
    for(let j=0;j<4;j++){
       const x=s*(15.61+j*7.35)
       b.panel(x,16.86,20.62,7.22,21.15,j===3?decor.screen:decor.wall)
       b.box(x+s*3.57,16.86,20.69,.21,21.4,.26,gold)
       b.panel(x,16.75,-20.86,7.2,21.12,decor.screen,-1)
    }
    for(let j=-2;j<=2;j++){
       const a=j*7.76,x=s*41.64
       b.painted(V(x,6.1,a-3.7),V(x,6.1,a+3.7),V(x,27.11,a+3.7),V(x,27.11,a-3.7),j%2===0?decor.screen:decor.wall)
    }
    b.box(s*26.7,26.22,21,29.53,2.61,1.22,blue)
    b.box(s*26.7,24.78,21,29.53,.23,1.51,gilt)
    for(let j=0;j<4;j++)b.panel(s*(15.59+j*7.37),26.17,21.65,7.39,2.49,decor.frieze,s)
    b.box(s*11.83,16.2,20.48,1.08,22.48,1.26,amber)
    b.box(s*9.33,15.11,20.7,4.66,20.3,1.21,blue)
    b.panel(s*9.33,15.11,21.34,4.64,20.3,decor.door,s)
    b.box(s*7.02,15.11,21.45,.24,20.4,.47,gold)
    b.oval(s*7.73,14.3,21.56,.43,.42,.29,gilt,9,6)
    for(let i=0;i<18;i++){
      const p=(t:number)=>V(s*7.73+.48*cos(t),13.73+.61*sin(t),21.88)
      b.bar(p(i*TAU/18),p((i+1)*TAU/18),.085,gold,.085,5)
    }
    for(const k of [0,1,2]){
      const x=s*(10.5+k*.42)
      column(b,x,5,17-k*7,1,20)
      lantern(b,s*7.63,21.76,16-k*6,1.31)
    }
    for(const a of sides){
      for(const q of [14.5,28,43.5])column(b,s*q,4.96,a*25.8,1.78,24.9)
      for(const z of [0,12.9])if(z||a>0)column(b,43.5*s,4.96,a*z,1.53,24.9)
      for(const q of [21.6,35.8])lantern(b,s*q,27.41,27.13*a,1.11)
    }
  }
  b.panel(0,16.8,-20.89,22.64,21.12,decor.door,-1)
  b.panel(0,15.12,.54,13.2,18.5,decor.door)
  // Inset ceremonial screen at the rear of the open doorway.
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(4.2+j*1.37)
      b.post(x,5.24,5,.35,13.1-j*2.7,amber,.22)
      b.diamond(x,19.17-j*2.7,5,1.29,gilt)
    }
    b.plume(s*.4,9.84,5,s*1.64,1.65,.21,[[0,0],[1.16,1.21],[1.25,2.11],[2.14,2.84],[2.56,4.86]],gilt)
  }
  b.diamond(0,14.45,5,2.04)
  b.post(0,7.25,5,1.8,1.19,amber,1.09)
  b.post(0,8.44,5,1.25,.48,gilt,2.04)
  b.post(0,21,10,.1,8.5,gilt)
  lantern(b,0,21.03,10,1.34)
  for(let i=0;i<4;i++)b.box(0,5.28+.47*i,3,14-i, .56,6-i*.7,amber)
  b.box(0,26.23,21,28,3.06,2.6,blue)
  b.box(0,24.8,21.4,29,.32,2.47,gilt)
  b.box(0,28.5,28.5,91,1,2,gold)
  brackets(b,0,33.34,0,90,53,1.23,14,8)
  roof(b,0,33.34,0,126,72,8.2,1.1,'eave')
  b.box(0,40.66,0,88.62,11,48.11,blue)
  for(const s of sides){
    for(let i=-4;i<=4;i++)b.panel(i*9.46,43.94,s*24.12,9.39,4.68,decor.frieze,s)
    b.box(0,41.76,24.23*s,89,.53,.53,gilt)
  }
  brackets(b,0,50.15,0,89,48,1.13,15,9,false)
  roof(b,0,50.15,0,113,65,15.34,1.19,'main')
  plaque(b)
}
function sideHall(b:Kit){
  base(b,0,0,0,39,29,2.55)
  for(let j=0;j<6;j++)b.box(0,1.26-j*.214,14.94+j*.78,16+j*.56,2.57-j*.428,.85,pale)
  for(const s of sides){
    for(const x of [-14.4,-7.2,0,7.2,14.4])column(b,x,2.55,s*9.4,.69,10)
    column(b,14.4*s,2.55,0,.68,10)
    for(const a of sides)lantern(b,10.86*a,11.67,9.77*s,.75)
    balustrade(b,s*8.7,2.55,13.92,s*10,0,3,.73)
    balustrade(b,s*18.7,2.55,13.92,0,-27.7,7,.73)
    b.box(s*9.48,7.22,-2.82,7.18,9.41,1,blue)
    for(const d of sides)b.panel(s*9.48,7.19,-2.82+d*.52,7.12,9.22,decor.screen,d)
  }
  brackets(b,0,14.07,0,29.2,18.84,.62,8,4)
  roof(b,0,14.07,0,44,29,7.04,.584,'wing')
  // A quiet return gallery makes a T in plan. Leave the flank open to the valley.
  base(b,0,.03,-31,15.9,34.42,1.64)
  for(let j=0;j<5;j++)for(const s of sides)column(b,s*5,1.64,-15.6-j*7.08,.427,6.92)
  b.box(0,8.21,-29.86,11.66,1.42,32.32,blue)
  roof(b,0,8.89,-29.86,17.72,36.64,3.99,.366,'link')
}
function terraceWing(b:Kit){
  // Raised gallery on stepped stone foundations. The original hillside trees
  // emerge above the old terrace. Both wings clear their highest crowns.
  base(b,0,0,0,40,30,8.06)
  base(b,0,0,-31,17,33.94,8.06)
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(10.91+3.53*j)
      b.box(x,4.36,15.13,.51,5.1,.55,marble)
      b.box(x,6.72,15.13,.71,.47,.63,gold)
    }
    b.panel(s*14.85,4.11,14.81,8.04,4.22,decor.cloud,s)
    for(let i=0;i<4;i++){
      const z=-11.3+7.52*i
      const x=s*19.81
      b.painted(V(x,2.1,z-3.56),V(x,2.1,z+3.56),V(x,5.99,z+3.56),V(x,5.99,z-3.56),decor.cloud)
    }
    balustrade(b,s*8.42,8.1,18.85,s*1.69,10.81,6,.84,-7.98)
  }
  for(let j=0;j<16;j++){
    const h=8.06-.501*j
    b.box(0,h*.5,15.3+j*.93,17.86+.14*j,h,.94,marble)
    if(j>3)b.box(0,h-.07,15.779+j*.93,17.86+.14*j,.079,.074,stone)
  }
  const first=b.p.length
  sideHall(b)
  for(let i=first+1;i<b.p.length;i+=3)b.p[i]+=8.06
}
function flag(b:Kit,x:number,y:number,z:number,k:number,s:number){
  b.bar(V(x-s*4*k,y,z),V(x+s*3.93*k,y,z),.14*k,gold)
  b.diamond(x+s*3.93*k,y,z,.48*k,gilt)
  const n=20,m=6
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){
    const id=b.p.length/3
    for(const [a,v] of [[i,j+1],[i+1,j+1],[i+1,j],[i,j]]){
      const t=v/n,u=a/m,f=u-.5
      b.vertex(x+f*4.1*k+s*k*(2.34*t*t+.64*sin(5*t)*t),y-(12*t-t*t*(1.32*f+.45*sin(7*u)))*k,z+(.61*sin(t*10+u*1.5)*t+t*.88)*k,pale)
      b.uv[b.uv.length-2]=(2.006+u*.988)/4
      b.uv[b.uv.length-1]=1-(1.006+t*.988)/3
      b.finish[b.finish.length-1]=7
    }
    b.quad(id,id+1,id+2,id+3)
  }
}
function arch(b:Kit){
  const h=22.7
  for(const s of sides){
    const x=17.88*s
    base(b,x,.06,0,11.26,10,4.63)
    for(const a of sides){
      b.panel(x,2.41,5.036*a,10.29,2.65,decor.cloud,a)
      for(const d of sides){
        column(b,x+d*2.49,4.67,2.29*a,1.52,14.94)
        b.panel(x+d*2.49,12.12,3.86*a,1.75,10.03,decor.sword,a)
      }
    }
    b.box(x,19.59,0,11.83,1.27,9.76,blue)
    for(const a of sides){
      for(let j=0;j<3;j++)b.plume(12.67*s,15.32+j*.47,a*3.2,-s,1,.47-j*.043,[[0,0],[1.27,1.21],[1.88,2.75],[4.24,3.48],[4.34,2.69],[3.66,2.61],[3.94,3.16]],j===1?gold:gilt,.43)
    }
    b.post(s*22.11,15.74,1.52,.14,4.4,gold)
    b.diamond(s*22.11,20,1.52,.66,gilt)
    flag(b,s*25.27,18.96,1.52,1.04,s)
    lantern(b,s*11.34,19.26,0,.85)
    balustrade(b,24.1*s,.18,13.47,0,-26.55,6,.97)
  }
  b.box(0,19.53,0,42,1.64,6.81,ink)
  brackets(b,0,h,0,45,9.62,.84,12,3,false)
  for(const s of sides){
    b.panel(0,20.17,7.18*s,23.46,2.39,decor.frieze,s)
    b.box(0,20.17,6*s,23.71,2.44,2.26,blue)
    for(const dy of [-1,1])b.box(0,20.17+dy*1.21,7.25*s,24,.17,.27,gilt)
    b.diamond(0,20.19,7.48*s,1.07,gilt)
  }
  roof(b,0,h,0,61.6,21,7.2,.85,'gate')
  for(let j=0;j<6;j++)b.box(0,.137,14.42+1.58*j,20,.28,1.562,j%2?pale:marble)
  b.box(0,.215,0,48.96,.28,27.83,marble)
  for(const s of sides){
    balustrade(b,9.98*s,.3,14.11,0,9.45,3,.76)
  }
}
export const pieces=[
 {name:'栖云正殿',x:40,y:337.75,z:-275,build:mainBuilding,range:310},
 {name:'西翼殿',x:-37,y:337.75,z:-273,build:terraceWing,range:122},
 {name:'东翼殿',x:117,y:337.75,z:-273,build:terraceWing,range:122},
 {name:'接引山门',x:40,y:307.16,z:-179,build:arch,range:175}
]
export function shapes(){
  const result=new Map<Function,ReturnType<Kit['buffer']>[]>()
  return pieces.map(p=>{
    if(!result.has(p.build))result.set(p.build,[true,false].map(fine=>{
      const b=new Kit(fine)
      p.build(b)
      return b.buffer()
    }))
    return {...p,geometry:result.get(p.build)!}
  })
}
