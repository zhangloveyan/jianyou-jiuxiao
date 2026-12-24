import * as T from 'three'
import {V,type Vec,TAU,env,blend,clamp,tint,mix,rng,Batch,atmosphere,noise} from '../forms'
import {Kit,pale,blue,ink,amber,gold,gilt,stone,slate,light,marble,jade,crystal,column,lantern,decor} from '../qiyun/kit'
const {sin,cos,pow,abs,min,PI,floor}=Math,both=[-1,1]
import {type Lights,vx,vy,vz,step,stroke,line,lozenge,torc,fireflies,spike,stela,tassel,ice,opal,deep,glint} from './geometry'
import {auric,auroraPin} from './sigil'
import {tree,treetops} from '../canopy'
import {shrine} from '../qiyun/skyGate'
import {type Sanctuary} from './layout'
const random=rng(727527)
function formIsland(b:Batch,r:number){
 const y=-2.8,bottom=-r*.88,H=y-bottom,rx=r,rz=r*.87
 const n=42,k=14,seed=random()*137
 const loam=0x649958,clay=0x839da2
 let prev=0
 b.rock=true
 for(let j=0;j<=k;j++){
   const t=j/k,top=j===k,first=b.p.length/3
   for(let i=0;i<n;i++){
     const a=TAU*i/n,ca=cos(a),sa=sin(a)
     const ridges=noise(19*ca+seed,16*sa+seed),rough=noise(8*ca+seed+.65*t,8*sa+seed)
     const v=top?.83+rough*.2:(.037+.96*pow(t,.67))*(.61+.477*rough+.204*ridges+.128*random())
     const dy=top?0:H*(random()-.5)*.64/k
     let c=blend(0x39516a,0xa3a79a,clamp((rough*.53+ridges*.46)*.93+random()*.13))
     if(random()<.06)c=clay
     if(t>.69&&random()<.41||top)c=tint(loam,.64+random()*.62)
     b.vertex(rx*ca*v,bottom+t*H+dy,rz*sa*v,tint(c,.63+.39*t))
   }
   if(j)b.connect(prev,first,n)
   prev=first
 }
 const c=b.vertex(0,y,0,loam)
 for(let i=0;i<n;i++)b.i.push(c,prev+(i+1)%n,prev+i)
 for(let j=0;j<19;j++){
   const a=j*TAU/19,t=.53+.49*random(),w=rx*(.062+.163*random()),v=.9*t
   const u=v*rx*cos(a),z=v*rz*sin(a),h=bottom+H*t
   if(random()<.83)tree(b,u,h,z,min(20,w)*(.65+random()*.65))
   const hh=H*t*.63+2
   b.post(u,h-hh,z,w*.03,hh,tint(clay,random()*.43+.59),w*.8,7)
   b.oval(u,h-.02*w,z,w*.85,w*.34,w*.85,tint(loam,.77+random()*.39),7,4)
 }
 b.rock=false
}
function terrace(b:Kit,x:number,y:number,z:number,r:number,k=1,n=8){
 for(const [h,w,d,c] of [[-4,.98,1.3,slate],[-3,1,1,blue],[-2.13,1.012,.39,gold],[-1.85,1.01,1.26,marble],[-.59,1.02,.38,amber],[-.34,1.02,.34,pale]])
   b.post(x,y+k*h,z,r*w,d*k,c,r*w,n)
 for(let i=0;i<n;i++){
    const a=i*TAU/n,dx=x+r*cos(a),dz=z+r*sin(a)
    b.post(dx,y-3.5*k,dz,1.2*k,3.8*k,stone,.91*k)
    b.diamond(dx,y-4.1*k,dz,k*3,gold)
    if(i%2)tassel(b,dx,y-4.4*k,dz,(7+i%3)*k,1.01*k)
 }
}
function ward(b:Kit,x:number,y:number,z:number,k=1){
  b.post(x,y,z,2.5*k,1.4*k,ink,2*k)
  b.post(x,y+1.4*k,z,2.1*k,.25*k,gold)
  column(b,x,y+1.62*k,z,1.35*k,10*k)
  b.post(x,y+11.7*k,z,1.34*k,1.6*k,blue,2*k)
  b.post(x,y+13.3*k,z,2*k,.45*k,gold)
  b.diamond(x,y+15.34*k,z,3.92*k,crystal)
  for(let s of both)stroke(b,[[x+s*2*k,y+11*k,z],[x+s*2.33*k,y+14*k,z],[x+s*1.71*k,y+16*k,z],[x+s*2.71*k,y+19*k,z]],.43*k,gilt)
}
function sabre(b:Kit,x:number,y:number,z:number,k:number,tilt=0){
 const m=new Kit(true)
 for(let s of both){
    const p=[V(0,0,0),V(4.72*s,15,0),V(s*4.26,52,0),V(0,57,0)]
    for(let t of both){
      m.face(p[0],p[1],p[2],V(0,16,t*2.1),pale)
      m.face(V(0,16,t*2.1),p[2],p[3],V(0,53,t*2.1),s<0?ice:opal)
      m.bar(V(.63*s,16,2.04*t),V(.63*s,52,t*2.1),.17,gold)
    }
    m.bar(p[1],p[2],.25,gilt)
    const pts=[[s*1,53,0],[s*6,55,.1],[s*11,57,0],[s*16,63,0]]
    spike(m,pts,V(0,1,0),2.56,1.33,ink,azureStone,gold)
    stroke(m,pts.map(([u,v,d])=>[u,v-1.21,d+1.15]),1.04,amber,.1)
    stroke(m,[[s*2,51,0],[s*10,53,0],[s*16,55.4,0],[s*18.5,59.32,0]],1.2,gilt,.13,.56)
 }
 m.post(0,53,0,1.45,17,ink)
 for(let j=0;j<10;j++)m.post(0,57+j*1.29,0,j%3?1.51:1.67,.56,gold)
 m.diamond(0,70.22,0,7.2,amber);m.diamond(0,71.9,0,5,crystal)
 lozenge(m,0,53,0,5,9,5,blue,gold)
 lozenge(m,0,53,2.56,4.3,7.9,.63,gilt)
 lozenge(m,0,53,2.9,3.21,5.83,.99,azureStone)
 lozenge(m,0,53,3.6,2,4,.93,crystal)
 for(let j=0;j<4;j++)stela(m,0,42-j*5,2.22,j,3.43,3.77,amber)
 const id=b.p.length/3
 for(let j=0;j<m.p.length;j+=3){
   const q=V(m.p[j],m.p[j+1],m.p[j+2]).multiplyScalar(k).applyAxisAngle(vz,tilt).add(V(x,y,z))
   b.p.push(...q.toArray())
 }
 b.i.push(...m.i.map(i=>i+id))
 b.uv.push(...m.uv);b.c.push(...m.c);b.finish.push(...m.finish)
}
const azureStone=0x164f72
export function buildIsland(g:T.Group,b:Kit,{id,r:rad}:Sanctuary,ship:T.Mesh){
 const base=new Batch(),lights:Lights=[],rand=rng(151+id)
 formIsland(base,rad)
 const bud=(x:number,y:number,z:number,d:number,rose=false)=>tree(base,x,y,z,d,rose,true)
 const xs=both
 for(const s of xs){
  for(let j=0;j<8;j++){
     let a=j*.23-.98
     bud(s*rad*(.87+rand()*.13)*cos(a),-3.3,rad*.79*sin(a),rad*(.086+rand()*.12),id!==6&&j%4===2)
  }
 }
 if(id===2){
   terrace(b,0,0,0,39,1.2,12)
   for(let j=0;j<3;j++)terrace(b,0,1.58*j+.95,0,25-j*4,.51,12)
   for(let j=0;j<3;j++)torc(b,V(0,4.23,0),vx,vz,6+j*3,.29,j===1?gold:opal)
   sabre(b,0,6,0,.97)
   for(let j=0;j<16;j++){
      const a=TAU*j/16,x=30*cos(a),z=30*sin(a)
      if(z>11)continue
      if(j%3===1)ward(b,x,.06,z,1.09)
      else sabre(b,x,1,z,.26-.22*sin(a),-.45*cos(a))
   }
   for(let j=0;j<2;j++)for(let k=0;k<8;k++){
     const f=(t:number)=>V((17+j*1.3)*cos(t),22+8*cos(t+.8)+j*2,(17+j*1.3)*sin(t))
     b.sweep(step(22,t=>f(k*TAU/8+t*.62)),.38,.28,j?gold:crystal,5)
     for(let n=0;n<12;n++)lights.push([f(k*TAU/8+rand()*.78),rand()*7,ice])
   }
   for(let s of xs)bud(s*35,-3,15,14,true)
 }
 if(id===4){
   const bronze=0xa45b23,copper=0x2a605b
   terrace(b,0,0,0,33,1.1)
   for(let j=0;j<4;j++)b.post(0,j*1.28,0,23-1.39*j,1.28,j===0?blue:j===3?gold:pale,23-1.39*j,12)
   for(let s of xs){
      shrine(b,s*28,-1,-8,31,2,true,true)
      bud(s*29,-3,12,14,true)
      for(let u of xs){
        const x=s*9,z=u*8
        b.post(x,4.91,z,1.8,11,bronze,3.2)
        b.post(x,5.1,z,2.36,1.4,gilt,2.12)
      }
      torc(b,V(18*s,26,0),vx,vy,7,1.22,bronze)
      torc(b,V(18*s,26,.18),vx,vy,6, .47,gilt)
      stroke(b,[[16*s,25,0],[23*s,30,0],[27*s,36,0],[28*s,33,0]],1.5,gold)
      tassel(b,s*24.92,26,0,13,1.4)
   }
   b.shaft(0,0,0,[[11,7],[13,12,bronze],[15,14,gold],[21,18,copper],[24,18.2,gilt],[25.2,18,bronze],[29,16,copper],[30,15,gilt],[31,16,bronze],[33,17,gold],[36,12,blue],[38,8,copper],[39,5,gold],[41,4,bronze],[42,4.2,light]],32)
   for(let j=0;j<18;j++){
      const a=TAU*j/18,x=17*cos(a),z=17*sin(a)
      stroke(b,[[.64*x,13,.64*z],[x,20,z],[1.08*x,25,1.08*z],[x,29,z]],.43,gold,.28)
      b.diamond(x*1.04,23.6,z*1.04,2.78,j%2?light:gold)
      b.bar(V(x*.91,33,z*.91),V(x*.36,38,z*.36),.4,amber)
   }
   for(let j=0;j<5;j++){
     const f=(t:number)=>V((j*.67+6*t)*cos(t*6+j*.67)+6*t,40+t*25,(1+5*t)*sin(t*7+j*.59))
     b.sweep(step(33,f),.76,.04,j%2?crystal:ice,5)
     for(let n=0;n<30;n++)lights.push([f(rand()).add(V(rand()*4,rand()*5,rand()*3)),rand()*3.9,j%2?light:opal])
   }
   b.oval(0,43,0,3.8,3.8,3.8,crystal)
   lights.push([V(0,44,3),26,ice])
 }
 if(id===5){
   terrace(b,0,0,0,30,1.1)
   shrine(b,-6,-.13,-4,48,1,true,true)
   for(let j=0;j<32;j++){
      b.box(4,-1.28,12+j*1.53,17,.72,1.49,j%3===0?0x9e592c:0xae7448)
      if(j%5===0)for(const s of both){
       const x=4+7.8*s,z=12+j*1.53
       b.post(x,-6,z,.63,8,amber)
       b.post(x,1.8,z,.69,.48,gold)
       b.diamond(x,2.5,z,1.2,light)
       b.bar(V(x,1,z),V(x,1,z+7.65),.26,amber)
       if(j%10===0){b.post(x,0,z,.28,10,gold);lantern(b,x,9,z,1.53)}
      }
   }
   for(let s of xs){
     b.box(s*7+4,-2.56,36,2,2.2,49,0x542c21)
     b.post(2+s*16,0,14,.43,34,amber)
     b.post(2+s*16,29,14,.58,5,gold,.34)
     b.box(2+s*16,30.4,14,8,.42,.55,gold)
     b.panel(2+s*16,22,14,5.6,15,decor.flag)
     b.box(2+s*16,22,13.98,5.84,15.45,.28,0xac452c)
     b.panel(2+s*16,22,14.24,5.6,15,decor.flag)
     bud(s*25,-3,3,14,true)
   }
   for(let j=0;j<2;j++){
     const boat=ship.clone()
     boat.position.set(j?-41:40,j?15:1.36,j?25:38)
     boat.rotation.set(.02,j?2.79:-.08,.04)
     boat.scale.setScalar(j?.59:1.02)
     g.add(boat)
   }
 }
 if(id===6){
    terrace(b,0,-.45,0,36,1.2,8)
    for(let j=0;j<10;j++){
      const a=j*TAU/10-.26,x=27*cos(a),z=29*sin(a),h=12+rand()*24-9*sin(a)
      if(z>16)continue
      const R=2.24+1.36*rand()
      column(b,x,0,z,R,h)
      for(let u=0;u<3;u++){
        b.post(x+u*.44,h+u*4.23+.38,z-u*.15,R*(.86+rand()*.21),2.33+rand()*1.47,u===2?stone:marble,R*.96,7)
        b.post(x+u*.44,h+u*4.23+.19,z-u*.15,R,.32,gold)
      }
      stela(b,x,h*.53,z+R*.99,j,R*.97,h*.54,amber)
    }
    for(let j=0;j<35;j++){
       const a=rand()*TAU,R=32+rand()*24,r=1+rand()*2.38
       const x=R*cos(a),z=R*sin(a),y=4+rand()*42,u=(rand()-.5)*PI*1.37
       rand() // keep the original sequence for the stone axes
       if(z>14&&abs(x)<24)continue
       const color=j%3?stone:slate
       const foot=V(x,y,z)
       const axis=V(rand(),rand(),rand()).normalize()
       const Q=(d:number,h:number,w:number)=>V(d,h,w).multiplyScalar(r).applyAxisAngle(axis,u).add(foot)
       const B=[Q(-.86,-.33,-.89),Q(1,-.42,-.95),Q(1.1,-.31,.95),Q(-1,-.3,.93)]
       const P=[Q(-.82,.7,-.94),Q(1.01,.5,-1),Q(.94,.61,.97),Q(-1,.37,1)]
       b.face(P[0],P[1],P[2],P[3],marble);b.face(B[0],B[1],B[2],B[3],slate)
       for(let a=0;a<4;a++){
         const l=(a+1)%4
         b.face(B[a],B[l],P[l],P[a],a%2?color:blue)
         if(j%2===0)b.bar(P[a],P[l],r*.069,gold)
       }
    }
    for(let j=0;j<2;j++)for(let h=0;h<5;h++)torc(b,V(0,27,2),vx,vy.clone().applyAxisAngle(vx,.27),16+j*2,j?.26:.99,j?crystal:gold,h*TAU/5+.31,.92)
    lozenge(b,0,27,0,6,14,6,ink,gilt)
    stela(b,0,27,3.37,4,7.49,16,crystal)
    lights.push([V(0,27,5),24,crystal])
    for(let j=0;j<12;j++){
       b.box(-2+5*sin(j*.38),1.21+j*.43+rand(),32+j*2.32,15+rand()*6,.85,1.9,j%3?stone:marble)
    }
    for(let k=0;k<90;k++)lights.push([V(43*rand()-20,rand()*41,rand()*25),1+rand()*3,ice])
 }
 finishPlace(g,id,b,lights,rand)
 base.mesh(g)
 embellish(id,b)
 treetops(g)
 fireflies(g,lights,.79)
}
function embellish(id:number,b:Kit){
 const X=both
 function bandWalk(R:number,n:number,off:number,c=blue){
  for(let j=0;j<n;j++){
   const a=TAU*j/n,d=TAU*(j+1)/n
   if(abs(cos(a))<.33&&sin(a)>0)continue
   const p=(t:number)=>V(R*cos(t),off,R*sin(t))
   const u=p(a),v=p(d)
   b.post(u.x,off,u.z,.49,2.15,marble)
   b.post(u.x,off+2.1,u.z,.73,.25,gold)
   b.diamond(u.x,off+2.58,u.z,.86,j%2?jade:gold)
   for(let h of [.42,1.45]){
     b.bar(u.clone().add(V(0,h,0)),v.clone().add(V(0,h,0)),.19,c)
     if(h===1.45)b.bar(u.clone().add(V(0,h+.22,0)),v.clone().add(V(0,h+.22,0)),.105,gold)
   }
  }
 }
 if(id===2){
    bandWalk(36.6,24,.1)
    for(let j=0;j<24;j++){
       const a=j*TAU/24
       for(let w of [12.05,12.42])b.bar(V(w*cos(a),4.29,w*sin(a)),V(15*cos(a),4.29,15*sin(a)),.24,amber)
    }
    for(let w of [15.4,16.38])torc(b,V(0,4.24,0),vx,vz,w,.19,blue)
    for(let s of X){
      for(let j=0;j<3;j++)sabre(b,(22+j*4)*s,1,12+j*2,.237-j*.022,-s*.26)
    }
 }
 if(id===4){
   bandWalk(30.3,24,0)
   for(let j=0;j<26;j++){
      const a=j*TAU/26,x=cos(a),z=sin(a)
      stroke(b,[[x*9,39,z*9],[x*14,36,z*14],[x*18,33,z*18]],.43,amber,.22,.28)
      stroke(b,[[x*13,13,z*13],[x*17,19,z*17],[x*18.5,24,z*18.5],[x*15,30,z*15]],.35,j%2?amber:gilt,.38)
   }
   for(let [y,r,c] of [[12.5,12,amber],[15,14,amber],[18,16.38,gold],[21,18.1,amber],[25,18,gold],[28,16.78,gold],[31,16,amber],[33.5,16.8,amber],[37,11.1,gilt]])
     torc(b,V(0,y,0),vx,vz,r,.34,c)
   for(let s of X){
      ward(b,s*20,0,19,.68)
      for(let j=0;j<4;j++)b.bar(V(s*(8+j*.51),34+j*.82,12-j*.61),V(s*(9+j),40+j*.15,12-j*.61),.42,amber,.1)
   }
   for(let j=0;j<5;j++)b.post(0,39.5+j*.66,0,6.93-j*.72,.84,j%2?jade:gold)
   lozenge(b,0,22,18.34,4.7,6,1.62,amber,gilt)
   lozenge(b,0,22,19.2,3.7,4.8,.75,ink)
   stela(b,0,22,19.66,3,4,7.35,gilt)
 }
 if(id===6){
    for(let s of X){
       for(let j=0;j<7;j++){
          const t=.184*j
          const p=V(s*27*cos(t),2+27*sin(t),9)
          b.box(p.x,p.y,p.z,3.9,3.6,4,0x597a88)
          b.diamond(p.x,p.y,p.z+2.1,2,light)
       }
    }
    torc(b,V(0,.06,0),vx,vz,24,.56,gold)
    for(let t of [7,12,12.86,17.7,19.4])torc(b,V(0,.1,0),vx,vz,t,.32,t>16?jade:gold)
    for(let t=0;t<15;t++){
      const a=TAU*t/15
      b.bar(V(7*cos(a),0,7*sin(a)),V(12*cos(a+.2),0,12*sin(a+.2)),.34,opal)
    }
    for(let j=0;j<32;j++){
       const a=j*TAU/32
       b.bar(V(20*cos(a),0,20*sin(a)),V(22.5*cos(a),0,22.5*sin(a)),.3,ink)
    }
 }
}
function bluefire(parent:T.Group,x:number,y:number,z:number,rise:number,k:number,width=1){
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:env,
  vertexShader:`varying vec2 st;
    void main(){st=uv;
     vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
     p.xy+=position.xy*length(modelMatrix[0].xyz);
     gl_Position=projectionMatrix*p;}`,
  fragmentShader:atmosphere+`
   varying vec2 st;
   void main(){
     float y=st.y;
     float x=(st.x-.5)*2.-.31*y*sin(8.*y+time*1.7);
     vec2 p=vec2(x*4.6,y*4.-time*2.);
     float n=n2(p)+.5*n2(p*1.97)+.29*n2(p*3.9);
     float d=abs(x)*1.1+.83*y-.29*n;
     float glow=smoothstep(.01,.12,y)*(1.-smoothstep(.24,.55,d))*(1.-smoothstep(.61,.94,y));
     vec3 co=mix(vec3(.013,.12,.76),vec3(.03,1.,.94),1.-smoothstep(.19,.42,d));
     co+=vec3(.67,1.,1.)*(1.-smoothstep(.06,.19,d));
     gl_FragColor=vec4(co,glow);
   }`})
 const q=new T.Mesh(new T.PlaneGeometry(width*k,rise),mat)
 q.position.set(x,y+rise*.5,z);q.renderOrder=3;parent.add(q)
}
function finishPlace(g:T.Group,id:number,b:Kit,lights:Lights,rand:()=>number){
 const ring=(R:number,y:number,w:number,c:number,n=84)=>torc(b,V(0,y,0),vx,vz,R,w,c,0,TAU,n)
 const ray=(a:number,r:number,y:number)=>V(r*cos(a),y,r*sin(a))
 if(id===2){
   for(const [R,h,d,c] of [[15,4.2,.13,ink],[11,4.3,.12,deep],[8.3,4.41,.21,ink],[4.7,4.54,.75,slate],[3.8,5.2,.37,gold],[3.4,5.43,.33,blue]]) b.post(0,h,0,R,d,c,R,48)
   const inlayStart=b.p.length
   for(let k=0;k<12;k++){
     const a=TAU*k/12,p=(i:number,h=4.5,m=0)=>ray(a+m,i,h)
     for(let s of both){
       line(b,[p(5.6,4.69),p(9.88,4.63,s*.201),p(14.2)],.116,k%2?gold:gilt)
       line(b,[p(15.52,4.25,s*.024),p(15.18,4.26,s*.114),p(13.73,4.26,s*.11)],.12,blue)
       line(b,[p(27,.08,s*.014),p(30,.08,s*.068),p(34.7,.08)],.164,amber)
       line(b,[p(24.6,.99,s*.011),p(22.73,.99,s*.114),p(21.12,.99,s*.1)],.118,jade)
     }
     const v=p(10.6)
     b.diamond(v.x,4.64,v.z,1.22,crystal)
     b.bar(p(12.7),p(11.3),.12,ice)
     if(k%2===0){
       const q=p(33.65,.3)
       b.post(q.x,0,q.z,.91,.54,blue,1.16)
       ringTip(q)
     }
     function ringTip(q:Vec){b.post(q.x,.46,q.z,1.2,.28,gold);b.diamond(q.x,1.33,q.z,2.1,opal)}
   }
   for(const [R,h,c] of [[3.59,5.71,crystal],[6,4.6,glint],[10.88,4.53,gold],[14.56,4.42,gilt],[25.41,.89,jade],[34.95,.04,blue]])ring(R,h,.135,c)
   // Seat the gilt pattern into the walkable annulus, keeping the
   // central sword pedestal and the outer crystals at full height.
   for(let i=inlayStart;i<b.p.length;i+=3){
     const r=Math.hypot(b.p[i],b.p[i+2])
     if(r>5&&r<10.1&&b.p[i+1]>4.4)b.p[i+1]=4.62+.005*(b.p[i+1]-4.59)
   }
   lights.push([V(0,6,1),18,ice])
   auric(g,0,4.68,0,5,16,0,.82)
   auroraPin(g,0,5,1,4.2,21,crystal,.87)
   for(let s of both){
     const xx=12*s
     for(let j=0;j<6;j++)b.box(0,.12+j*.78,33-j*2.6,13-.53*j,.44,2.72,j%2?pale:marble)
     b.box(xx,.01,30,1.18,.44,1,amber)
     for(let j=0;j<2;j++){
       const x=s*(13.53-1.86*j),z=30.3-3.46*j
       b.post(x,.05,z,.66,3+j,ink,.55)
       b.post(x,3+j,z,.92,.32,amber)
       b.diamond(x,4+j,z,2.45,ice)
       lights.push([V(x,4+j,z),5,ice])
     }
   }
 }
 if(id===4){
   for(const [R,h,c] of [[17.45,5.18,blue],[16.8,5.18,amber],[14.4,5.18,jade],[12.15,5.18,amber],[7.2,5.55,gold]])ring(R,h,.23,c)
   b.post(0,5.15,0,11.75,.59,ink,10.7,36)
   b.post(0,5.62,0,10.19,.83,blue,9.37,36)
   b.post(0,6.39,0,8.04,.34,gold,8.49,36)
   b.post(0,6.68,0,7.95,.17,jade,7.78,36)
   for(let j=0;j<24;j++){
     const a=TAU*j/24
     b.bar(ray(a,12.6,5.2),ray(a,16.3,5.2),.15,amber)
     b.diamond(7*cos(a),6.9,7*sin(a),2.4,crystal)
     if(j%3===0){
       const z=12*cos(a),x=12*sin(a)
       b.diamond(x,15,z,3.99,gilt)
       lights.push([V(x,15.58,z),4.9,glint])
     }
   }
   bluefire(g,0,39,0,23,17)
   bluefire(g,0,5,4,10.2,24)
   for(let s of both){
     bluefire(g,4*s,40,0,11,8)
     bluefire(g,6*s,6,2,9,12)
     for(let t of both){
       const c=s*9,z=8*t
       for(let i=0;i<3;i++)b.post(c,6.83+i*2.85,z,2.55+i*.25,.7,i===2?gold:amber)
       stroke(b,[[8*s,14,t*10],[c,11,t*11.3],[c,7,t*10.3],[11*s,5.37,t*11.7]],1,gold,.22)
     }
   }
   for(let n=0;n<6;n++)lights.push([V(6*(rand()-.5),7+2*rand(),8),9,crystal])
   auric(g,0,5.41,0,11,9,0,.84)
   for(let j=0;j<33;j++){
     const a=rand()*TAU
     lights.push([ray(a,19+rand()*3,12+rand()*25),rand()*3,gilt])
   }
 }
 if(id===5){
   const wood=0x50302c,buff=0x88502f,cord=0xc88c58,lacquer=0x803527
   const post=(x:number,z:number,H=2.55)=>{
     b.post(x,-5,z,.61,H+5,buff,.52)
     for(let k=0;k<3;k++) b.post(x,H-1+k*.32,z,.65,.15,k===0?wood:cord)
     b.post(x,H-.1,z,.69,.32,amber,.64)
     b.post(x,H+.18,z,.42,.26,gilt,.16)
   }
   const rope=(x:number,y:number,z:number,X:number,Y:number,Z:number,d:number,rad=.085,col=cord)=>{
     const ps=step(18,t=>V(mix(x,X,t),mix(y,Y,t)-4*t*(1-t)*d,mix(z,Z,t)))
     b.sweep(ps,rad,rad,col,5)
   }
   for(const s of both){
      const x=4+7.88*s,beam=4+5.63*s
      b.box(beam,-.84,36,1,.12,48,wood)
      b.box(beam,-.77,36,.16,.11,48,gilt)
      b.box(x,-.61,55,.77,.78,12,wood)
      for(let i=0;i<6;i++){
         const w=12+7.65*i
         rope(x,1.51,w,x,1.51,w+7.65,.88,.15,wood)
         b.box(x,-.33,w+3.83,.62,.59,7.65,buff)
         b.post(x,-6.43,w,.76,3.16,wood,.84)
         b.post(x,-4.1,w,.91,.49,gold)
         b.bar(V(x,-6.3,w),V(x,-2,w+6),.45,wood)
      }
      // Short transverse piers; one for the passenger junk and one for freight.
      const zz=s===1?45:34,n=s===1?15:22
      for(let k=0;k<n;k++){
         const a=x+s*(.98+1.21*k)
         b.box(a,-1.29,zz,1.19,.75,8.85,k%3===0?0x9e603c:0xb57c50)
         if(k%7===0||k===n-1)for(let j of both){
            const z=zz+j*3.87
            post(a,z,2.1)
            if(k>0)rope(a,1.61,z,a-8.47*s,1.61,z,.84,.15,wood)
         }
      }
      const l=n*1.21+1
      for(let j of both){
         b.box(x+s*l*.51,-2.05,zz+j*3.8,l,1.15,.85,wood)
         b.box(x+s*l*.51,-1.72,zz+j*4.21,l,.26,.18,gold)
         b.bar(V(x+s*2,-5.8,zz+j*3.8),V(x+s*l*.69,-2,zz+j*3.8),.49,wood)
      }
      for(let u=0;u<2;u++){
        const q=x+s*(l-.92),z=zz+3.87*(u===0?1:-1)
        const j=z+(s===1?1:-5)*(u===0?1:-1)
        rope(q,1.43,z,s===1?31.5:-35,s===1?4.84:17.1,j,s===1?1:4,.146,wood)
        if(s===1)rope(q,1.5,z,33,4.52,j+(u?-12:7),1.63,.12,cord)
      }
      const pick=2+16*s
      b.post(pick,0,14,1.24,5.56,wood,.79)
      for(let j=0;j<4;j++)b.post(pick,j*1.26,14,1.12,.23,gold)
      rope(pick,30,14,x,10,57.9,7,.149,wood)
      for(let j=1;j<=5;j++){
          const t=j/6,X=mix(pick,x,t),y=30-20*t-28*t*(1-t),Z=14+43.9*t
          b.bar(V(X,y,Z),V(X,y-1.08,Z),.09,amber)
          lantern(b,X,y-1.68,Z,1.13)
          lights.push([V(X,y-1.69,Z+.52),6,glint])
      }
      for(let j=0;j<6;j++){
         const X=x+s*(1.68+1.48*(j%3)),Z=zz+1.3+floor(j/3)*1.39
         const H=.85+rand()*1.41
         b.box(X,-.9+.5*H,Z,1.42,H,1.34,j%2?buff:lacquer)
         for(const u of both)b.box(X+u*.46,-.87+H*.5,Z,.105,H+.12,1.4,cord)
      }
   }
   for(let k=0;k<4;k++)b.box(4,-.11-k*.22,25+k*1.19,14,.26,1.21,wood)
 }
 if(id===6){
   auric(g,0,.21,0,17.9,12,0,1.37)
   auric(g,0,.18,0,6.52,28,0,.8)
   auroraPin(g,0,.18,0,6.66,23,crystal,.94)
   const qi=0x57d1dc
   lights.push([V(0,22,6),22,qi],[V(0,1,1),18,qi])
   for(let j=0;j<8;j++){
      const a=j*TAU/8
      const pt=(t:number)=>ray(a+t*.67,9+t*4,.72+1.4*t)
      b.sweep(step(13,pt),.13,.065,qi,4)
   }
   for(let s of both){
     for(let j=0;j<2;j++){
       const a=j?V(s*3.4,20,1.5):V(s*4.4,27,1.4)
       const f=(t:number)=>a.clone().lerp(j?V(s*23,13,9):V(s*21,30,-14),t).add(V(0,-18*t*(1-t),0))
       for(let u=0;u<16;u++){
         const p=f(u/16),q=f((u+1)/16)
         const T=q.clone().sub(p).normalize()
         const n=T.clone().cross(u%2?vy:vz).normalize()
         const v=p.clone().lerp(q,.5)
         b.sweep(step(10,t=>v.clone().addScaledVector(T,.92*cos(t*TAU)).addScaledVector(n,.41*sin(t*TAU))),.157,.157,u%3?amber:gold,5)
         if(u%4===2)lights.push([v,5.12,glint])
       }
       b.sweep(step(45,f),.083,.11,qi,5)
     }
   }
   for(let j=0;j<43;j++){
      const a=TAU*rand(),R=31+15*rand(),r=rand()**2*2.42+.66
      const p=ray(a,R,rand()*34)
      if(p.z>14&&abs(p.x)<23)continue
      b.oval(p.x,p.y,p.z,r*.66,r*(.41+rand()),r,rand()>.5?slate:stone,5,3)
      if(j%5===1)lights.push([p,4,ice])
   }
   for(let j=0;j<6;j++){
     const x=-1+sin(j*.38)*3.4
     b.box(x,3.45+j*.42,53+j*2.33,15.56,.51,1.47,j%2?slate:marble)
   }
 }
}
