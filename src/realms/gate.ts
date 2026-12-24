import * as T from 'three'
import {V,type Vec,TAU,env,rng,atmosphere} from '../forms'
import {Kit,blue,ink,amber,gold,gilt,stone,slate,light,marble,jade,crystal} from '../qiyun/kit'
const {sin,cos,abs,min,max,PI}=Math,both=[-1,1]
import {type Lights,vx,vy,vz,step,stroke,line,cut,lozenge,torc,fireflies,spike,stela,tassel,ice,deep,glint} from './geometry'
import {floorMagic,auric,auroraPin} from './sigil'
export function gateway(g:T.Group,b:Kit){
 const spark:Lights=[],rand=rng(803)
 const face=0xfaf1da,cloud=0xeaf4f7,ash=0x98b3c7,glaze=0x317b8d,accent=0x3096a3
 const panel=(x:number,y:number,z:number,w:number,h:number,c:number)=>cut(b,x,y,z,w,h,1.12,min(w,h)*.16,c)
 const gem=(x:number,y:number,z:number,k:number)=>{
   lozenge(b,x,y,z,k*.88,k*1.12,5,gold,amber)
   lozenge(b,x,y,z+3,k*.745,k*.973,3,face)
   lozenge(b,x,y,z+5,k*.614,k*.842,2,glaze)
   b.diamond(x,y,z+7,k*.693,crystal);spark.push([V(x,y,z+k*.38+7),k*3,ice])
 }
 const curl=(x:number,y:number,z:number,scale:number,dir:number,high:number,c:number)=>{
   const path=(a:number[][],w:number,r:number,t:number)=>stroke(b,a.map(([p,q])=>[x+dir*p*scale,y+high*q*scale,z]),w*scale,c,r*scale,t*scale)
   path([[0,0],[4,2],[7,6],[12,7],[14,3],[10,1],[8,4],[10,5]],.55,.21,.62)
   path([[7,5],[9,11],[16,13],[23,13],[27,18]],1.05,.07,.7)
   path([[15,6],[15,9],[23,11],[31,9],[34,13]],.98,.026,.4)
 }
 function terminal(x:number,y:number,s:number,z:number,k:number){
   for(let t=0;t<3;t++){
     let l=[.78,1,.66][t]
     let a=x+s*(10*t-16)*k
     spike(b,[[a,y-10*k,z],[a+s*11*k,y+2*k,z+3],[a+s*20*k,y+22*k*l,z],[a+s*(24+4*t)*k,y+(49-10*t)*k*l,z-4]],V(.92*s,-.35,0),6.8*k,4.4*k,glaze,face,gold)
     stroke(b,[[a,y-9*k,z+4],[a+s*13*k,y+3*k,z+5],[a+s*20*k,y+22*k*l,z+3],[a+s*(24+4*t)*k,y+(49-10*t)*k*l,z-4]],.93*k,gilt,.12*k,.41*k)
   }
 }
 for(const s of both){
    const x=s*145
    {
       cut(b,x,0,0,50,290,51,9,marble,stone)
       for(const q of both){
          const a=x+q*21.4
          b.box(a,0,27,6.6,237,6.5,face)
          b.box(a+q*2.4,0,30.5,1.53,243,1.6,gold)
          b.box(a-q*3,0,30.3,.93,222,1.1,gold)
          b.box(x+q*24.31,0,1,2.08,241,26,ash)
          b.box(x+q*25.72,0,1,1.2,232,20,face)
       }
       panel(x,0,26,34,207,gold);panel(x,0,27.5,31,203,0xadced7)
       for(const e of both){
          const Y=e*97
          for(const [dy,w,h,d,c] of [[31,63,37,62,marble],[49,70,5,63,gold],[53,66,5,61,face],[14,63,4,63,gold],[9.5,56,5,58,cloud],[6,52,2,56,gilt]]){
             cut(b,x,e*(97+dy),0,w,h,d,3,c,stone)
          }
          panel(x,Y*1.31,32.5,54,25,gold)
          panel(x,Y*1.31,34,51,22,face)
          for(const q of both){
             curl(x+3*q,Y*1.31-7*e,35,.648,q,e,gold)
             stroke(b,[[x+q*14,e*98,31.4],[x+q*14,e*84,31.4],[x+q*8,e*68,31.4],[x+q*7,e*47,31.4]],1.1,gold,.2,.51)
          }
          b.diamond(x,Y*1.31,36,7.8,accent)
       }
       {
          panel(x,0,29,24,185,face);panel(x,0,30,18,179,glaze)
          for(let a=-4;a<=4;a++)if(abs(a)>1)stela(b,x,a*18,32,abs(a)+1,11.1,13.4,gilt)
          for(let q of both){
             lozenge(b,x,q*25,32,5,14,1,gold)
             lozenge(b,x,q*25,33,3,11,1,crystal)
          }
          gem(x,0,33,19)

       }
    }
    for(const [j,w,h,d,c] of [[0,76,6,75,face],[6,70,5,70,gold],[12,59,7,57,stone],[18,42,7,46,glaze],[23,29,4,30,gilt]]){
       cut(b,x,-151-j,0,w,h,d,2,c)
    }
    b.diamond(x,-187,0,23,crystal)
    tassel(b,x,-205,0,31,2.2)
    {
      const X=s*182
      cut(b,X,32,0,9,204,12,4,face,ash)
      b.box(X,45,7,2,121,2,gold)
      b.diamond(X,-65,11,11,gold)
      tassel(b,X,-68,9,61,3.3)
      for(let j=0;j<3;j++){
         let M=X+s*(17+j*12)
         spike(b,[[M-s*14,-66+j*31,0],[M,31+j*21,0],[M+7*s,134-j*19,0]],V(1,0,0),5,5,glaze,face,gold)
         tassel(b,M,-68+j*31,0,42,2.1)
      }
    }
 }

 // Floating stepped lintel, carved cloud shoulders and a suspended jade seal.
 for(let s of both){
   for(let j=0;j<3;j++){
     const y=125+13.6*j,l=198-15*j,inner=7+j*9
     const x=s*(l+inner)*.5
     cut(b,x,y,0,l-inner,11.5,50-j*6,4,face,ash)
     cut(b,x,y-5,0,l-inner+3,2.7,53-j*6,1.2,gold)
     b.box(x,y+3,26-j*3,l-inner-8,1.38,1.8,j===0?accent:gold)
     if(j===1)for(let k=0;k<6;k++)curl(s*(inner+1+k*20),y-4,25,.47,s,1,gold)
   }
   for(let k=0;k<3;k++){
     let y=126+13*k
     line(b,[V(13*s,y,32),V(s*(44+k*19),y,32),V(s*(61+k*19),y+14,32),V(s*(85+k*19),y+14,32)],1.18,gold)
   }
   terminal(147*s,157,s,18,1.27)
   terminal(59*s,154,s,13,.8)
   for(let j=0;j<3;j++)tassel(b,s*(179+j*8),121,6,50-j*11,2.2,j===1?light:crystal)
   for(let j=0;j<6;j++){
      let k=j/5
      const x=s*(157+42*k),y=134-49*sin(k*PI)
      if(j>0)b.bar(V(s*(157+42*(k-.2)),134-49*sin((k-.2)*PI),19),V(x,y,19),.55,gold)
      if(j%2)b.diamond(x,y,19,1.45,gilt)
   }
   const q=1.04
   for(let j=0;j<3;j++){
     spike(b,[[s*8,138,28],[s*33,144+j*6,28],[s*54,155+j*7,29],[s*(83-12*j),163+j*10*q,29]],V(0,1,0),4,2,accent,face,gold)
   }
 }
 for(let j=0;j<4;j++){
   cut(b,0,-127-7*j,0,255+j*13,7,53+j*3,2,j===2?gold:marble)
   cut(b,0,-124-7*j,0,252+j*13,1.5,54+j*3,.5,j===2?glaze:gold)
 }
 for(let j=0;j<12;j++){
   b.box(0,-123-1.9*j,30+5*j,130+5*j,2.1,5.5,j===11?gold:marble)
   b.box(0,-122-1.9*j,32+5*j,132+5*j,.5,1,glint)
 }
 const h=143
 {
   lozenge(b,0,h,27,40,37,6,cloud)
   lozenge(b,0,h,31,37.7,35,3,gold)
   lozenge(b,0,h,34,35,32,2,face)
   for(let s of both){
     curl(27*s,133,35,1.19,s,1,gold)
     curl(33*s,133,35,1.09,s,1,accent)
     b.diamond(s*53,135,36,3.9,crystal)
   }
 }
 gem(0,h,36,26)
 b.diamond(0,h+42,28,7.6,gold)
 b.diamond(0,h-41,33,6,light)
 for(const s of both){
   const k=s*117.3
   for(let j=0;j<8;j++){
      const W=3.4+1.06*j
      b.box(k,s*(114-j*3),0,W,1.95,36,j%3===0?gold:face)
   }
   for(let t of both){
      curl(116*s,117*t,26,1.63,-s,-t,gold)
      curl(114*s,114*t,25,1.17,-s,-t,glaze)
      {
       for(let j=0;j<2;j++){
          let a=116-j*7
          line(b,[[a,39],[a,82],[a-6,89],[a-6,101],[101,a-6],[89,a-6],[82,a],[39,a]].map(([x,y])=>V(x*s,y*t,25)),.68,j?crystal:gilt)
       }
      }
      spark.push([V(s*115,t*115,28),57,glint])
   }
 }
 // Corner-weighted square spell, leaving a completely clear centre.
 const seal=new T.Mesh(new T.PlaneGeometry(540,540),new T.ShaderMaterial({
  uniforms:{...env,amount:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec2 plane;void main(){plane=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 plane;uniform float time,amount;
  float stroke(float x,float b){return exp(-abs(x)*b);}
  void main(){
   vec2 p=abs(plane);float s=max(p.x,p.y),k=min(p.x,p.y);
   float d=118.-s,far=smoothstep(9.,98.,k);
   float v=stroke(d,.11)*.36+stroke(d,.86)*.74;
   v+=stroke(d-6.,1.7)*(.47+.43*far);
   v+=smoothstep(.54,.97,amount)*far*(.62*stroke(d-13.,1.44)+.37*stroke(d-15.,1.91));
   float a=.7+.3*sin(k*.14-time*.45);v*=a;
   float w=fract(k*.117+.037*time);
   float mark=smoothstep(.021,.097,w)*(1.-smoothstep(.82,.864,w));
   float f=stroke(d-12.-4.*abs(w*2.-1.),1.3)*mark*step(.6,amount);
   float blue=stroke(d-2.,.04)*.17*far+stroke(d,1.2);
   float outer=stroke(s-183.,.3)*step(.85,amount)*.41;
   gl_FragColor=vec4(vec3(1.,.814,.35)*(v+f+outer)+blue*vec3(.08,.68,1.),amount);
  }`,blending:T.AdditiveBlending}))
 seal.position.z=35;seal.renderOrder=3;g.add(seal)
 for(let j=0;j<380;j++){
   const k=rand(),s=rand()>.5?1:-1
   spark.push([V(s*(110+54*rand()),260*k-126,(rand()-.5)*84+28),1+4.5*rand(),j%3?glint:ice])
 }
 thresholdCourt(g,b,spark)
 fireflies(g,spark,.77);return g
}
function tiledBase(b:Kit,x:number,y:number,z:number,w:number,d:number,height:number,clip:number,top:number,side:number){
 const path=[[w-clip,-d],[w,-d+clip],[w,d-clip],[w-clip,d],[-w+clip,d],[-w,d-clip],[-w,-d+clip],[-w+clip,-d]].map(([u,v])=>V(x+u,y,z+v))
 for(let j=0;j<8;j++){
   const p=path[j],q=path[(j+1)%8],a=p.clone().add(V(0,-height,0)),k=q.clone().add(V(0,-height,0))
   b.face(p,q,k,a,side)
   b.i.push(b.point(V(x,y,z),top),b.point(q,top),b.point(p,top))
   b.i.push(b.point(V(x,y-height,z),side),b.point(a,side),b.point(k,side))
 }
 return path
}
function thresholdCourt(g:T.Group,b:Kit,dots:Lights){
 const rand=rng(29101)
 const ivory=0xf5efe6,edge=0x568399,indigo=0x0b354b,sea=0x1f687a
 const Y=-146,Z=194
 // Floating forecourt and its armoured terraces
 for(const [dz,dy,rx,rz,k,clip,top,c] of [
 [149,-23,183,181,21,65,slate,indigo],[149,-20,199,193,4,70,marble,gold],
 [149,-12,201,195,8,70,marble,sea],[149,-10,205,199,2.1,70,gold,amber],
 [149,-6,209,203,4,70,stone,marble],[149,-4,210,204,2,70,gold,gold],
 [149,-.2,212,206,4,70,0xabc6d0,ivory],[149,0,207,201,1,70,0xccdbe2,indigo]
 ])tiledBase(b,0,Y+dy,dz,rx,rz,k,clip,top,c)
 for(let i=0;i<3;i++){
   const k=3.9*i
   const path=tiledBase(b,0,Y+.2+i*.14,149,205-k,199-k,.19,68-i,0xbad1dc,stone)
   line(b,[...path,path[0]],i===1?1.14:.82,i===1?gold:deep)
 }
 // Divisions in the pale jade paving
 for(let j=-10;j<=10;j++){
   const w=j*19
   const h=191-max(0,abs(w)-124)
   b.box(w,Y+.51,149,.25,.19,2*h,0x7496a0)
   const x=197-max(0,abs(w)-122)
   b.box(0,Y+.51,149+w,2*x,.19,.25,0x7496a0)
 }
 for(let j=0;j<=21;j++){
   const z=83+j*5.21
   b.box(0,Y+2.1-j*.085,z,178+j*2.1,2.8,5.32,j%7===0?gold:marble)
 }
 // Real octagonal plinth with a recessed star map
 for(let [dy,R,h,c]of [[.7,149,1.62,ink],[1.92,148,1.24,gold],[3.08,146,1.32,marble],[4.33,144,.66,gold],[5,142,.8,blue]]){
   b.post(0,Y+dy,Z,R,h,c,R,12)
 }
 for(let [R,w,c]of [[139,1.24,gold],[134,.65,ice],[129,1.28,gilt],[126,.71,deep]])torc(b,V(0,Y+5.91,Z),vx,vz,R,w,c,0,TAU,144)
 const floorY=Y+6.08
 floorMagic(g,0,floorY,Z,130)
 auric(g,0,floorY,Z,121,46,1,.92);auric(g,0,floorY,Z,82,39,0,.84)
 auric(g,0,floorY,Z,21,67,0,1)
 auroraPin(g,0,floorY,Z,26,99,0x96ecff,.93)
 for(let i=0;i<72;i++){
    const a=i*TAU/72,v=(r:number,y:number)=>V(r*cos(a),floorY+y,Z+r*sin(a))
    const m=i%6===0
    b.bar(v(129,.14),v(138,.13),m?1.34:.53,m?crystal:gilt)
    if(m){
      b.diamond(...v(134,5).toArray(),6.8,gold)
      b.diamond(...v(134,6.6).toArray(),5,crystal)
      auroraPin(g,134*cos(a),floorY,Z+134*sin(a),6.7,26,0xffdf87,1.5)
      dots.push([v(134,7),12,light])
    }
    if(!(i%3)){
      const A=step(7,t=>V(125*cos(a+t*.221),floorY+2.46,Z+125*sin(a+t*.221)))
      b.sweep(A,.43,.3,gilt,4)
    }
 }
 for(let j=0;j<540;j++){
    const a=rand()*TAU,q=rand()
    const r=(j%3?120:63)*(1-rand()**6)
    const pt=V(r*cos(a),floorY+q*q*59,Z+r*sin(a))
    dots.push([pt,rand()*2.3+.34,j%3?glint:ice])
    if(j%9===0)b.bar(pt,pt.clone().add(V(0,rand()*7,0)),.18,light,.019)
 }
 // Separate front steps and a strip of floating stones over the cloud layer
 for(let j=0;j<16;j++){
    const z=353+j*5.2,y=Y-1.9-j*1.74,w=109+j*1.8
    b.box(0,y,z,w,2.2,5.79,marble);b.box(0,y+.95,z+2.68,w,.42,.55,gold)
    for(let s of both){
      b.box(s*w*.4,y+1.27,z,4.7,.32,5.86,sea)
      b.box(s*w*.439,y+1.36,z,1.47,.34,5.86,gilt)
    }
 }
 for(let s of both){
    // Gilded slabs under the cornerstones
    for(let j=0;j<6;j++){
       const z=12+j*55,x=s*194
       b.diamond(x,Y-45,z,38,j%2?edge:stone)
       b.post(x,Y-26,z,13,22,sea,20,6)
       b.post(x,Y-21,z,15,3,gold,18,6)
       tassel(b,x,Y-38,z,33,3.5)
    }
    for(let j=0;j<9;j++){
       let w=56-3.7*j
       b.post(s*(71+(.5-rand())*61),Y-71-j*9,122+j*13,w*.16,55+j*7,indigo,w,6)
    }
    for(let j=0;j<8;j++){
       const x=s*(68+j*9.1),z=338-(j%3)*6.1,n=rand()
       b.post(x,Y-54-53*n,z,1,44+50*n,slate,14+5*n,6)
       b.post(x,Y-21,z,11,5,gold,9,6)
    }
 }
 // Six sky-lanterns on either side and the staggered prayer towers.
 const postStyle=(s:number,j:number,x:number,z:number,k:number)=>{
    let h=Y+.52
    for(const [v,r,t,c] of [[0,15,2.94,indigo],[2.94,14,1.7,gold],[4.64,13,2.5,ivory],[7.14,12,1.4,amber],[8.54,12.6,1.2,ice]]){
       b.post(x,h+v*k,z,r*k,t*k,c,r*k,8)
    }
    const H=k*(j===0?92:j===2?76:33)
    cut(b,x,h+9*k+H*.5,z,16*k,H,16*k,3*k,marble,slate)
    for(let t of both){
       b.box(x,h+9*k+H*.51,z+t*8*k,10*k,H*.92,1.16*k,gold)
       b.box(x,h+9*k+H*.51,z+t*8.71*k,8.83*k,H*.876,.6*k,indigo)
       for(let r=0;r<(H<40?2:5);r++)stela(b,x,h+9*k+H*(.23+r*(H<40?.52:.136)),z+t*9.3*k,r,5.92*k,8*k,light)
       b.box(x+t*8*k,h+9*k+H*.5,z,1.42*k,H*.95,8*k,sea)
       b.box(x+t*8.96*k,h+9*k+H*.5,z,1*k,H*.95,1.76*k,gold)
    }
    for(let t of [-1,1])for(let m of [-1,1]){
       const px=x+m*7.7*k,pz=z+t*7.9*k
       b.post(px,h+9*k,pz,1.03*k,H,gilt,.72*k)
       b.diamond(px,h+13*k+H,pz,k*5,crystal)
    }
    const y=h+9*k+H
    for(const [r,w,c]of [[10.6,0,amber],[13,1,gold],[11.6,3,sea],[12,5,gilt],[9,7,marble]])b.post(x,y+w*k,z,r*k,2.1*k,c,r*k,8)
    b.diamond(x,y+19*k,z,10*k,light)
    b.diamond(x,y+19*k,z+.6*k,8.8*k,gilt)
    for(let t of both)for(let m of both){
       const f=(d:number)=>V(x+m*k*(8.2+3.6*sin(TAU*d)),y+6*k+30*k*d,z+t*k*(7.7+1.3*sin(d*PI)))
       b.sweep(step(16,f),1.8*k,.16*k,gold,6,1.11*k)
    }
    dots.push([V(x,y+21*k,z+6*k),21*k,0xffc353])
    auroraPin(g,x,y+12*k,z,14*k,50*k,glint,.83)
    for(let t of both)tassel(b,x+s*11.52*k,y+3*k,z+t*9.87*k,25*k,k*1.64)
    return V(x+s*10.53*k,y+3*k,z)
 }
 for(let s of both){
    const anchors:Vec[]=[]
    for(let [t,z,k]of [[186,57,1.25],[188,109,.74],[186,165,1.04],[189,218,.76],[175,265,.863],[139,311,.82]]){
       const x=s*t
       anchors.push(postStyle(s,anchors.length,x,z,k))
    }
    for(let i=1;i<anchors.length;i++){
       const a=anchors[i-1],p=anchors[i]
       for(let j=0;j<2;j++){
          const d=(t:number)=>a.clone().lerp(p,t).add(V(7*s,-(20+10*j)*sin(t*PI),0))
          b.sweep(step(22,d),j?.49:.83,j?.48:.82,j?gilt:amber,6)
          if(j)for(let l of [.25,.5,.75])tassel(b,...d(l).toArray(),l===.5?14:8,1.55,light)
       }
    }
    // Balustrades and wave brackets
    for(let t=0;t<19;t++){
       const z=28+t*16
       const f=(u:number)=>V((199-max(0,u-270))*s,Y,u)
       const v=f(z),w=f(z+16)
       b.post(v.x,Y,v.z,1.72,9.8,marble,1.45)
       b.post(v.x,Y+8.77,v.z,1.88,1.1,gold);b.diamond(v.x,Y+11.22,v.z,2.4,jade)
       for(let h of [2,6.7,7.93])b.bar(v.clone().add(V(0,h,0)),w.clone().add(V(0,h,0)),h>7?.64:1,h>7?gilt:ivory)
    }
    // long extending ends, recessed gilded caps with a layered jade vane
    for(let j=0;j<5;j++){
       const x=166+17*j
       const w=(374-29*j)
       const a=57-j*28
       const P=[[s*(x-16),a-61,-12],[s*(x+60-j*8),a-6,-14],[s*(w-26),a+66,-14],[s*w,182-j*30,-34]]
       if(j>2){P[0][0]=s*168;P[1][0]=s*(199+j*3)}
       spike(b,P,V(s*.72,-.49,.01),19.9,8.92,deep,marble,gilt)
       stroke(b,P.map(([x,y,z])=>[x,y,z+9]),1.72,gilt,.13,1.8)
       const T=P.map(([x,y,z],k)=>[x+(k>0&&k<3?9*s:0),y-5,z+4])
       stroke(b,T,1.9,gold,.09,2)
       if(j<3){
         const pts=[V(s*182,a-45,-5),V(s*(213-j*8),a-33,-2),V(s*(w-11),120-j*34,-5)]
         stroke(b,pts,2.77,glint,.3);stroke(b,pts.map(p=>p.clone().add(V(0,2.9,0))),.53,gold,1.37)
         tassel(b,s*(w-32),a+47,2,59+10*j,3.29)
       }
    }
    // Broken outer stelae and their bronze tethers
    for(let j=0;j<3;j++){
       const x=s*(246+50*j),y=-46+j*20,h=84-15*j,z=43-24*j
       cut(b,x,y,z,16,h,16,5,ivory,slate)
       cut(b,x,y,z+9,12,h-6,2,4,gold)
       cut(b,x,y,z+11,9,h-9,2,2,indigo)
       for(let k=0;k<3;k++)stela(b,x,y+(k-1)*h*.22,z+12.34,k+j,6.3,9.4,glint)
       b.diamond(x,y+h*.5+4,z,10.5,gilt)
       b.diamond(x,y-h*.5-6,z,7,crystal)
       tassel(b,x,y-h*.5-13,z,23,2.7)
       const p=V(x,y-h*.5,z),q=V(s*168,-99,32)
       const f=(t:number)=>p.clone().lerp(q,t).add(V(0,-44*sin(PI*t),0))
       b.sweep(step(29,f),.75,.75,amber,6)
       for(let i=1;i<24;i++)b.oval(...f(i/24).toArray(),1.34,1.37,1.31,gilt,5,4)
    }
 }
 // Gold-edged floating layers in front of the lintel and over the threshold
 const sealY=154
 for(let s of both){
    for(let j=0;j<4;j++){
       const ax=s*(36+j*8)
       const line2=[[ax,sealY-4+j*3,36-j*2],[s*85,sealY+4+j*4,32-j],[s*(121+j*6),sealY+6+j*5,24-j],[s*(152+j*14),sealY+27+j*8,16-j]]
       spike(b,line2,V(0,1,0),4.4,3,indigo,marble,gilt)
       stroke(b,line2.map(([u,v,d])=>[u,v+2.57,d+2.31]),1.24,gold,.16,1)
    }
    // Two relief dragons follow the pillars.
    const path=(u:number)=>V(s*(163+11.89*sin(u*TAU*1.52+.2)),u*196-104,33+7*cos(u*TAU*1.52+.2))
    const curvePts=step(65,path)
    b.sweep(curvePts,.29,3.65,amber,10,3.8)
    b.sweep(curvePts.map((p,j)=>p.clone().add(V(s*1.22,0,4.7))),.24,1.64,gilt,7,1.88)
    for(let i=0;i<32;i++){
      const u=i/32,p=path(u),t=1.23+2.72*sin(u*PI*.74)
      stroke(b,[p.clone().add(V(-s*t*.85,1,t*.71)),p.clone().add(V(.12,-1.66,t*1.46)),p.clone().add(V(s*t*1.37,2,t*.67))],.64,gold,.14,.4)
      if(i%2===0)spike(b,[p,p.clone().add(V(s*(3+u*2),-4,2)),p.clone().add(V(s*(5+u*6),-11,2))],V(0,1,0),2.15,1.27,gold,gilt)
    }
    const head=path(1)
    const at=(u:number,v:number,d:number)=>head.clone().add(V(u*s,v,d))
    b.oval(...head.toArray(),8,7,6,gold)
    b.oval(...at(-6,3,3).toArray(),10,3.16,4.5,gilt)
    b.oval(...at(-3,2,6.1).toArray(),1.82,1.55,1.03,jade)
    for(let j=0;j<3;j++)stroke(b,[at(2,4,0),at(8+j,7-j*3,1),at(22+j*2,13-j*5,-4),at(26-j,20-j*7,-7)],2.4,gold,.07,1.28)
    stroke(b,[at(-10,4,5),at(-18,1,3),at(-19,-6,2),at(-23,-8,1),at(-26,-5,1)],.91,gilt,.18)
    // Cast shadow behind the carved beam
    cut(b,s*82,142,4,126,24,25,5,sea,indigo)
    for(let i=0;i<10;i++){
       let a=s*(43+8.3*i)
       b.diamond(a,131,26,4.61,i%3?gilt:crystal)
    }
    for(let i=0;i<4;i++){
       const x=s*(64+i*14)
       tassel(b,x,126,24,18-i*2,1.36,light)
    }
 }
 for(let j=0;j<5;j++){
    const a=52-j*7,y=159,k=35+j*3.9
    lozenge(b,0,y,k,a,a*1.12,4.3,[amber,deep,marble,gold,indigo][j],j%2?gold:slate)
 }
 for(let s of both){
   for(let p of both){
      const d=step(9,t=>V(s*(3+48*t),159+p*(55-56*t),42))
      b.sweep(d,1.66,1.17,gilt,5)
      stroke(b,[[0,159+71*p,39],[s*15,159+48*p,44],[s*45,159+17*p,39],[s*64,159,38]],1.21,gilt,.26)
   }
   b.diamond(s*62,159,37,9,gold)
 }
 b.diamond(0,160,54,24,crystal)
 b.diamond(0,222,42,10,light)
 dots.push([V(0,161,68),60,ice],[V(0,223,45),32,glint])
 for(let j=0;j<3;j++){
   let R=114+12*j,z=-3-50*j
   for(let s of both)for(let d of both){
      const xy=(x:number,y:number)=>V(x*s,y*d,z)
      const path=[xy(0,R),xy(.62*R,R),xy(R-8,R),xy(R,R-8),xy(R,.56*R),xy(R,0)]
      line(b,path,j===0?1.05:.76,j===1?crystal:gilt)
      line(b,[xy(R*.66,R-4),xy(R-24,R-4),xy(R-10,R-19),xy(R-10,R-34),xy(R-19,R-43)],1,light)
      if(j>0)line(b,[xy(R-6,21),xy(R-6,R-31),xy(R-31,R-6),xy(21,R-6)],.58,gold)
      for(let k=1;k<=9;k++){
        const t=k*.082*R
        b.bar(xy(t,R-1),xy(t,R-(k%3?2.8:6)),.51,gold)
      }
      dots.push([xy(R-8,R-7),29,j===1?glint:ice])
   }
 }
 // Fine golden pathways following the paving
 for(let s of both){
    for(let j=0;j<2;j++){
       const d=3.71*j
       const v=(x:number,z:number)=>V(s*(x+d),Y+.77,z)
       line(b,[v(79,37),v(91,52),v(118,52),v(118,68),v(149,98),v(149,251),v(128,272),v(112,290),v(66,337)],j?.76:1.1,j?gold:jade)
    }
 }
 courtAir(g,b)
}
function courtAir(g:T.Group,m:Kit){
 const q=rng(69161)
 const bird=(x:number,y:number,z:number,sc:number,ang:number,rise:number,turn:number)=>{
     const p=(a:number,b:number,c:number)=>V(a,b,c).multiplyScalar(sc).applyAxisAngle(vz,turn).applyAxisAngle(vy,ang).add(V(x,y,z))
     const white=0xfff7de,black=0x233952
     for(let s of both){
       const u=p(s*4,1.5*rise,.2),v=p(s*8,3*rise,2.2),c=p(s*3,1.2*rise,3.6)
       m.face(p(0,0,-.7),u,c,p(0,0,1),white)
       m.face(u,v,p(s*6.6,2.57*rise,4.1),c,slate)
       for(let j=0;j<4;j++){
         const a=p(s*(8.4-j*.68),(3-.23*j)*rise,2.23+j*.73),h=p(s*(7.59-j*.63),(2.7-.23*j)*rise,2.7+j*.69)
         m.face(c,u,a,h,black)
       }
       m.bar(p(s*.21,0,1.5),p(s*.38,-.34,6),.097*sc,black,.043*sc)
     }
     m.bar(p(0,0,-1),p(0,0,2.9),sc*.82,white,.22*sc)
     m.bar(p(0,.45,-4.48),p(0,0,-.42),.22*sc,black,.49*sc)
     m.bar(p(0,.43,-4.28),p(0,.36,-6),.26*sc,amber,.005)
 }
 for(let j=0;j<7;j++) bird(-433-j*12,-81+j*5.6+q()*9,73+14*j,.59+q()*.74,-1.07,(j%3===0?-1:1)*(.75+q()*.64),q()*.66-.46)
 for(let j=0;j<9;j++) bird(391+j*21,13+abs(j-3)*3+q()*12,-13-j*5,.41+q()*.59,.83,q()*2.47-1.17,-q()*.53)
 for(let j=0;j<5;j++) bird(-27+j*21,-20-abs(j-2)*3.6+q()*6,-115-j*9,.32+q()*.54,.91,q()*2.1-.93,.23)

 const mat=new T.ShaderMaterial({
   uniforms:env,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:atmosphere+`
    varying vec2 p;void main(){
      float h=1.-max(abs(p.x),abs(p.y));
      float ray=.4+.6*pow(.5+.5*sin(50.*p.x),3.);
      float fog=.3+.55*n2(p*vec2(17.,1.6))+.12*n2(p*vec2(39.,3.));
      vec3 c=mix(vec3(.18,.78,.93),vec3(1.,.91,.55),pow(.5+.5*sin(12.*p.x),9.));
      float a=exp(-2.2*h)*.33+.35*pow(.5-.5*p.y,2.)*ray*fog+.174*exp(-18.*h);
      gl_FragColor=vec4(mix(c,vec3(.95,.99,1.),.14),a);
    }`})
 const q1=new T.Mesh(new T.PlaneGeometry(242,243),mat)
 q1.position.set(0,0,-36);q1.renderOrder=1;g.add(q1)
}
