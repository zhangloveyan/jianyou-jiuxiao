import {V,sin,cos,TAU,mix} from '../forms'
import {Kit,column,gold,gilt,amber,blue,jade,marble,stone,pale,slate,ink,tile,edge,light,sides,lantern,decor} from '../qiyun/kit'
import {roof,brackets} from '../qiyun/roof'
import {block} from './garden'

function foundation(b:Kit,x:number,y:number,z:number,w:number,d:number,h:number){
 b.box(x,y-.54*h,z,w-1,h,d-1,stone)
 b.box(x,y-.56,z,w,1.12,d,pale)
 b.box(x,y-1.1,z,w+.2,.23,d+.2,gold)
 b.box(x,y-1.6,z,w-.64,.67,d-.64,blue)
 b.box(x,y-h+.33,z,w+.4,.85,d+.4,slate)
 for(const s of sides){
   const n=Math.ceil(w/9)
   for(let j=0;j<=n;j++){
     const q=x+w*(j/n-.5)
     b.box(q,y-h/2,z+s*(d*.5-.45),.69,h,1.14,pale)
     if(j<n&&h>4)b.panel(q+w/(2*n),y-h/2-.41,z+s*(d*.5-.46),w/n-.77,Math.min(h-3,5),decor.cloud,s)
   }
 }
 block(x,y-h,z,w,h,d)
}

function lookout(b:Kit,x:number,y:number,z:number,w:number,k:number,bell=false){
 const h=14*k,d=.62*w
 foundation(b,x,y,z,w*.84,d*.88,4)
 for(const s of sides)for(let j=0;j<=3;j++){
    const p=x+w*.324*(j*2/3-1),q=z+s*d*.313
    column(b,p,y,q,.69*k,h);block(p,y,q,1.43*k,h,1.43*k)
    if(j===0||j===3)lantern(b,p,y+h-1.2*k,q+s*2.5*k,.93*k)
 }
 brackets(b,x,y+h+1.9*k,z,w*.65,d*.63,.64*k,6,3,false)
 roof(b,x,y+h+2*k,z,w,d,7.6*k,.68*k,'wing')
 block(x,y+h-1.1*k,z,.9*w,6.3*k,.81*d)
 if(bell){
   b.shaft(x,y+1.8,z,[[0,4.2],[.5,4.4,gold],[1.25,3.5,amber],[2,3.25,gilt],[7.6,2.8,blue],[8,2.9,gold],[9.2,1.43,amber],[10,.83,gilt],[14,.32,blue]])
   b.diamond(x,y+2,z,1.14,gold)
   block(x,y,z,7,13,7,true)
 }
}
export function ground(b:Kit){
 foundation(b,40,337.75,-268,201,111,7.6)
 for(const s of sides){
   foundation(b,40+s*68,337.75,-223,48,29,6.6)
   lookout(b,40+s*74,338,-223,28,.69)
 }
 foundation(b,214,349,-170,53,60,5.6)
 lookout(b,224,349,-187,38,1.24,true)
 lookout(b,-134,258.42,-167,29,.87)
 lookout(b,-155,210.6,-134,25,.75)
 lookout(b,201,204,-2,24,.66)
 lookout(b,237,80.6,49,27,.75)
 // Receiving terrace on each end of the valley bridge.
 foundation(b,-2,298.16,-6,48.6,27.8,5.3)
 foundation(b,-139,211,138,27,20,5.5)
 foundation(b,-2,298,11,21,13,3.71)
 for(const s of sides){
   const x=-2+s*18
   block(x,298.1,-6,11.4,19.6,10)
   block(-2+s*24.7,298,-6,1.2,2.8,27)
 }
 block(-2,315.33,-6,45,6,12.5)
 block(-2,318.48,-6,59,4.04,20)
 block(-2,322.38,-6,44,6.4,12)
 block(-2,298.03,-6,48.9,.62,28)
}
export function observatory(b:Kit){
 const x=-296,y=578,z=-501
 foundation(b,x,y,z,108,61,10)
 const w=78,d=39,h=33
 for(const s of sides){
   for(const a of [-1,-.71,-.435,.435,.71,1]){
     const p=x+a*w*.5,q=z+s*d*.5
     column(b,p,y,q,1.6,h)
     block(p,y,q,3.24,h,3.24)
     if(Math.abs(a)!==.71)lantern(b,p,y+h-2.7,q+s*4.9,1.36)
     for(const i of sides)b.plume(p,y+25,q,1.2*i,1,.49,[[0,0],[.4,2.2],[2.5,3.66],[3.01,5.14],[5,5.5]],gold,.33)
   }
   for(const a of [-1,1]){
     column(b,x+s*39,y,z+a*6.5,1.48,h)
     block(x+s*39,y,z+a*6.5,3,h,3)
     const q=x+s*47.9
     for(let j=0;j<6;j++){
       b.post(q,y,z+a*4.18*j,.33,2.59,pale)
       b.diamond(q,y+2.77,z+a*4.18*j,.54,gold)
     }
     b.bar(V(q,y+2.16,z),V(q,y+2.16,z+a*20.9),.26,gold)
   }
   b.panel(x,y+30.1,z+s*21,31,2.8,decor.frieze,s)
   b.box(x,y+30.1,z+20*s,32,3,1.91,ink)
 }
 // Open, column-free nave. A luminous astrolabe is suspended high in the ridge.
 brackets(b,x,y+h+1,z,w,d,1.12,14,7)
 roof(b,x,y+h+1,z,115,68,10,1,'eave')
 b.box(x,y+45,z,81,5.4,46,blue)
 for(let i=-6;i<=6;i++)for(const s of sides){
    b.panel(x+i*5.9,y+44.57,z+23.06*s,5.43,4.45,decor.screen,s)
    b.box(x+i*5.9+2.94,y+44.68,z+23.24*s,.39,4.8,.51,gilt)
 }
 brackets(b,x,y+49.7,z,77,43,.88,14,7)
 roof(b,x,y+50,z,105,63,17,1.14,'main')
 block(x,y+29,z,108,9,62);block(x,y+37,z,82,13,46);block(x,y+49,z,96,6,56)
 block(x,y+55,z,73,12,32)

 b.painted(V(x-14,y+.036,z+14),V(x+14,y+.036,z+14),V(x+14,y+.036,z-14),V(x-14,y+.036,z-14),decor.ceiling)
 for(let j=0;j<3;j++){
    const path=[]
    for(let i=0;i<=52;i++){
       const a=TAU*i/52,r=8.4-j*1.27,phi=(j-1)*1.06
       path.push(V(x+r*cos(a)*cos(phi),y+19+r*sin(a),z+r*cos(a)*sin(phi)))
    }
    b.sweep(path,.165,.165,j===1?gilt:gold)
 }
 // Inlaid meridian and star marks on the open floor.
 for(const r of [8.6,10.1,10.46,12.8]){
    const ring=[]
    for(let i=0;i<=64;i++)ring.push(V(x+r*cos(i*TAU/64),y+.066,z+r*sin(i*TAU/64)))
    b.sweep(ring,.068,.068,gilt,4)
 }
 for(let i=0;i<36;i++){
    const a=TAU*i/36,at=(r:number)=>V(x+r*cos(a),y+.101,z+r*sin(a))
    b.bar(at(i%3?11.76:10.2),at(12.5),.039,gilt,i%3?.08:.16,4)
    if(i%3===0)b.bar(at(6.17),at(8.6),.05,gold,.25,4)
 }
 b.post(x,y+24,z,.14,6,gilt)
 b.diamond(x,y+19,z,5.38)
 block(x,y+11,z,15,17,15,true)
 for(let i=0;i<22;i++){
    b.box(x,577.66-i*.775,-470+i*1.33,27,.81,1.39,i%2?pale:marble)
    block(x,559.8,-470+i*1.33,27,18.21-i*.775,1.35)
 }
 for(const s of sides){
    b.bar(V(x+s*13.5,578.2,-470),V(x+s*13.5,561,-441.5),.79,marble)
    b.bar(V(x+s*13.5,579,-470),V(x+s*13.5,561.76,-441.5),.16,gold)
 }
}

function pagoda(b:Kit,x:number,y:number,z:number,k:number,levels:number){
 const n=8
 b.post(x,y-4*k,z,22*k,4*k,stone,20*k,n)
 b.post(x,y,z,20*k,k,marble,20*k,n)
 block(x,y-4*k,z,40*k,5*k,40*k,true)
 for(let j=0;j<levels;j++){
   const u=y+k*(1+16.2*j),base=15-j*1.47,last=j===levels-1
   const at=(i:number,r:number,h:number)=>V(x+k*r*cos((i+.5)*TAU/n),u+h*k,z+k*r*sin((i+.5)*TAU/n))
   for(const [a,h,r,co] of [[.03,1.02,base+2.78,slate],[.96,.62,base+3,gilt],[1.52,.26,base+2.82,pale],[10.12,.79,base+.64,blue],[10.91,1,base+1.8,amber]]){
     // Match the first gallery's octagonal paving to its balusters.
     const align=levels===5&&j===0&&a<2
     b.post(x,u+a*k,z,k*r,h*k,co,k*r,n,align?TAU/(2*n):0)
   }
   for(let i=0;i<n;i++){
     const r=base-3.3,p=at(i,base-1,1.36)
     const a=(q:number,h:number)=>at(i,r,h).lerp(at(i+1,r,h),q)
     b.painted(a(0,1),a(1,1),a(1,11),a(0,11),i%2?decor.door:decor.screen)
     for(const q of [.16,.5,.84])b.bar(a(q,3),a(q,9),.079*k,light)
     column(b,p.x,p.y,p.z,k*.69,k*9.2)
     b.bar(at(i,base+2.6,3.72),at(i+1,base+2.6,3.72),k*.174,gold)
     for(let f=0;f<5;f++){
       const v=at(i,base+2.6,1.6).lerp(at(i+1,base+2.6,1.6),f/5)
       b.post(v.x,v.y,v.z,k*.19,2.36*k,pale)
     }
     const pt=(t:number,f:number)=>{
       const R=mix(base+8.4,last?.09:base-3.41,t),h=12+4.8*(2*f-1)**4*(1-t)**2+(last?14:5.8)*(.24*t+.76*t*t)
       return at(i,R,h).lerp(at(i+1,R,h),f)
     }
     for(let m=0;m<9;m++){
       const path=[],f=m/9,g=(m+1)/9
       for(let a=0;a<=6;a++){
         const t=a/6
         path.push(pt(t,f))
         if(a)b.face(pt(t,f),pt(t,g),pt(t-1/6,g),pt(t-1/6,f),tile)
       }
       b.sweep(path,k*(m?.103:.42),k*(m?.044:.32),m?edge:gilt,4)
       const dx=V(0,-.86*k,0)
       b.face(pt(0,f),pt(0,g),pt(0,g).add(dx),pt(0,f).add(dx),ink)
       b.bar(pt(0,f),pt(0,g),.21*k,gold)
       b.bar(pt(0,f).add(dx),pt(0,g).add(dx),.136*k,gilt)
     }
     const tip=pt(0,0)
     b.diamond(tip.x,tip.y+.48*k,tip.z,1.81*k,gold)
     if(i%2===0)lantern(b,tip.x,tip.y-.79*k,tip.z,.84*k)
   }
   // The lowest gallery of the library is accessible on foot. Separate
   // the inner room from its columns so mounting in the aisle stays put.
   if(j===0&&levels===5){
     block(x,u,z,23.4*k,12*k,23.4*k,true)
     block(x,u,z,35.64*k,1.78*k,35.64*k,true)
     for(let i=0;i<n;i++){
       const p=at(i,base-1,1.36)
       block(p.x,p.y,p.z,k*1.5,9.2*k,k*1.5,true)
     }
   }else block(x,u,z,2*k*base,12*k,2*k*base,true)
   block(x,u+11*k,z,2*k*(base+6),5*k,2*k*(base+6),true)
 }
 const a=y+k*(27+16.2*(levels-1))
 b.post(x,a-3*k,z,2.47*k,13*k,gold,.16*k)
 for(let i=0;i<4;i++)b.post(x,a+i*1.97*k,z,k*(3.3-i*.6),.64*k,gilt,k*(2.35-i*.42))
 b.diamond(x,a+12*k,z,3.53*k)
 block(x,a-12*k,z,10*k,23*k,10*k,true)
}
export function satellites(b:Kit){
 pagoda(b,-44,558,-526,1,5)
 pagoda(b,363,495,-485,.74,3)
 lookout(b,-492,575,-563,41,1.17)
 lookout(b,-367,567,-465,31,.86)
 lookout(b,-211,559,-483,29,.88)
}
