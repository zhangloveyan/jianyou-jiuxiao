import {Batch,V,Vec,abs,cos,sin,max,min,pow,mix,gold,gilt,ivory,blue,pearl,bronze,tint} from './forms'
const jadeBlue=0x264059,stone=0xbacdd3
export function rail(b:Batch,x:number,y:number,z:number,dx:number,dz:number,h:number,n:number){
 const p=(t:number,off:number)=>V(x+t*dx,y+off*h,z+t*dz)
 for(const f of [.18,.74,.93])b.rod(p(0,f),p(1,f),.064*h,f>.9?gold:stone,.064*h,4)
 for(let j=0;j<=n;j++){
   const a=p(j/n,0);b.box(a.x,a.y+.54*h,a.z,.21*h,1.08*h,.21*h,ivory)
   b.post(a.x,y+1.07*h,a.z,.18*h,.2*h,j%2?gold:pearl,0,5)
 }
}
// A curved hip roof. Extend each outer corner further up than the centre of the eave.
export function roof(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,lux:boolean){
 const cap=w*.22
 const count=lux?16:8,rows=lux?6:4
 for(let side=0;side<4;side++){
   const point=(f:number,t:number)=>{
     const k=side===0||side===3?1:-1
     const a=mix(w/2,cap,t),v=mix(d/2,.004,t),e=pow(abs(f),4.2)*h*.48*pow(1-t,2.4)
     return V(x+a*(side%2?k:f),y+h*(t*.39+.61*t*t)+e,z+v*(side%2?f:k))
   }
   let prev:number[]=[],last:Vec|undefined
   for(let j=0;j<=rows;j++){
     const t=j/rows,ids:number[]=[]
     for(let i=0;i<=count;i++){
       const p=point(i*2/count-1,t)
       ids.push(b.point(p,j===0?0x826646:tint(jadeBlue,1.08+.28*t)))
       if(i&&j){
         if(side===0||side===1)b.quad(prev[i-1],prev[i],ids[i],ids[i-1])
         else b.quad(prev[i],prev[i-1],ids[i-1],ids[i])
       }
       if(j===0&&i&&last){
         b.rod(last,p,h*.045,gilt,h*.045,5)
         const low=V(0,-.114*h,0)
         b.face(last.clone().add(low),p.clone().add(low),p,last,bronze)
         if(lux)b.rod(last.clone().add(low),p.clone().add(low),h*.022,gold,h*.022,4)
       }
       if(!j)last=p
       if(j&&(i===count||i===0||lux&&i%2===0)){
         const edge=i===count||i===0
         b.rod(point(i*2/count-1,(j-1)/rows),p,h*(edge?.042:.011),edge?gold:0x567890,undefined,4)
       }
     }
     prev=ids
   }
 }
 b.rod(V(x-cap,y+h,z),V(x+cap,y+h,z),h*.079,gold)
 for(const k of [-1,1]){
   b.curve([V(x+k*cap,y+h,z),V(x+k*(cap+h*.21),y+h*1.14,z),V(x+k*(cap+h*.28),y+h*1.47,z)],h*.127,gilt,.005*h)
   for(const n of [-1,1]){
     const a=V(x+k*w*.5,y+.47*h,z+n*d*.5)
     b.rod(a,a.clone().add(V(k*h*.16,h*.31,n*h*.06)),h*.057,gold,0)
     if(lux){
       b.post(a.x,a.y-.4*h,a.z,.012*h,.43*h,gold)
       b.oval(a.x,a.y-.42*h,a.z,.064*h,.104*h,.064*h,0xffaf46,7,4)
       b.post(a.x,a.y-.72*h,a.z,.01*h,.25*h,0xb44222,.026*h)
     }
   }
 }
}
export function palace(b:Batch,x:number,y:number,z:number,w:number,levels=1,lux=false,open=false){
 let cy=y
 const base=w
 for(let j=0;j<levels;j++){
   const d=w*.73,h=w*(levels>=4?.311:.358),top=cy+h
   b.box(x,cy+.032*w,z,w*.882,.07*w,d*.9,stone)
   b.box(x,cy+.066*w,z,w*.91,.02*w,d*.94,pearl)
   if(!open){
     b.box(x,cy+h*.52,z,w*.602,h*.84,d*.57,j===0?ivory:0xcdcabe)
     for(let k=-2;k<=2;k++)for(let n of [-1,1]){
       b.box(x+k*w*.112,cy+h*.48,z+n*d*.295,w*.086,h*.54,d*.03,jadeBlue)
       b.box(x+k*w*.112,cy+h*.52,z+n*d*.318,w*.064,h*.39,d*.02,k===0?0xbb6136:0xf5b958)
       if(lux) b.box(x+k*w*.112,cy+h*.52,z+n*d*.332,w*.005,h*.41,d*.012,bronze)
     }
   }
   for(const n of [-1,1]){
     for(let k=-2;k<=2;k++){
       const a=x+k*w*.181,l=z+n*d*.353
       b.post(a,cy+w*.07,l,w*.018,h*.77,0x893f2b,w*.014,6)
       if(lux){
          b.post(a,cy+w*.07,l,w*.029,h*.087,gold,w*.021,6)
          b.post(a,top-h*.163,l,w*.017,h*.123,gilt,w*.042,5)
       }
     }
     for(let k=-1;k<=1;k++)b.post(x+n*w*.362,cy+h*.18,z+k*d*.18,w*.017,h*.796,0x883d28)
   }
   b.box(x,top-h*.11,z,w*.82,h*.137,d*.844,blue)
   b.box(x,top-h*.037,z,w*.86,h*.05,d*.88,gold)
   b.box(x,top,z,w*.81,.071*h,d*.82,bronze)
   if(lux&&j===0){
     for(const e of [-1,1]){
       const t=w*.018
       for(let i=0;i<5;i++)b.box(x,cy-.022*w*i,z+e*(d*.45+i*t),w*.29,t*2.4,t*2,ivory)
     }
   }
   const rh=w*(j===levels-1?.21:.134)
   roof(b,x,top+.018*w,z,w,d,rh,lux)
   cy=top+.5*rh
   if(j===levels-1){
     const ht=top+.018*w+rh
     b.post(x,ht,z,w*.025,w*.134,gold,0)
     b.oval(x,ht+w*.06,z,w*.017,w*.018,w*.017,gilt,7,4)
   }
   w*=levels>=4?.886:.804
 }
 return base
}
export function needle(b:Batch,x:number,y:number,z:number,h:number,col=0x75dfee){
 b.post(x,y-h,z,.001,h*.76,col,h*.122,5)
 b.post(x,y-.24*h,z,.122*h,h*.24,gilt,h*.027,5)
}
export function tower(b:Batch,x:number,y:number,z:number,h:number){
 const w=.12*h
 b.box(x,y+h*.5,z,w,h,w,ivory)
 for(const k of [0,.07,.12,.88,.952,1])b.box(x,y+k*h,z,w*1.3,.032*h,w*1.3,k===0||k===1?pearl:gold)
 for(const a of [-1,1])for(const j of [-1,1])b.box(x+w*.446*a,y+h*.5,z+j*w*.446,w*.124,h,w*.124,gold)
 b.post(x,y+h,z,w*.94,.106*h,bronze,.43*w,4)
 b.post(x,y+h*1.096,z,w*.6,h*.068,gold,0,4)
}
export function bridge(b:Batch,x:number,z:number,width:number,y:number,arch:number,depth:number){
 const n=44,p=(j:number,d:number,off:number)=>V(x+(j/n-.5)*width,y+arch*(.5-.5*cos(j/n*6.283))+off,z+d*depth*.5)
 for(let i=0;i<n;i++){
   b.face(p(i,1,0),p(i+1,1,0),p(i+1,-1,0),p(i,-1,0),pearl)
   b.face(p(i,-1,-3),p(i+1,-1,-3),p(i+1,1,-3),p(i,1,-3),stone)
   for(const s of [-1,1]){
     b.face(p(i,s,-3),p(i+1,s,-3),p(i+1,s,0),p(i,s,0),stone)
     for(const h of [-2.7,-.4,1.24,2.7])b.rod(p(i,s,h),p(i+1,s,h),.31,h===1.24?bronze:gilt)
     const v=p(i,s,0);b.post(v.x,v.y,v.z,.48,3.36,ivory)
     b.post(v.x,v.y+3.36,v.z,.67,.89,gold,0)
   }
   if(i%6===1&&abs(i/n-.5)>.137){
    const v=p(i,0,-2)
    b.box(v.x,(v.y-9)/2,z,4,v.y+9,depth*.93,stone)
    b.box(v.x,v.y-1.2,z,7,2,depth,gold)
    if(i===13||i===31)palace(b,v.x,v.y+2,z,depth*1.32,1,false,true)
   }
 }
}
