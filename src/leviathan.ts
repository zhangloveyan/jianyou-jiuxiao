import * as T from 'three'
import {V,Vec,TAU,clamp,max,min,sin,cos,smooth,abs,blend,env,rng,atmosphere} from './forms'
import {Kit,ink,stone,gold,sides as two} from './qiyun/kit'
import {shrine} from './qiyun/skyGate'
const {sqrt,PI,pow}=Math
// Body axis -Z. Keep the saddle, eyes and bell attachments in this unbent space.
 const bg=0x133e73,side=0x1f5384,lightB=0x78cfe2,pearl=0xe3eff2
 const motif=0xffdf9b,deep=0x155492,finEdge=0xa5fff9
 const grad=[[ -115,.1,.1,2],[-112,8.2,6,2],[-106,14,10.9,2.34],[-92,21,17,1],[-74,24,21,0],[-53,25,24.4,.26],[-28,22,24,.77],[-8,20,21,2],[17,15,15.9,3],[42,10,10.4,3],[67,6,6,1.7],[90,3.9,4.1,4],[101,2.2,2.3,7],[106,.1,.1,9]]
 const path=new T.CatmullRomCurve3(grad.map(([z,w,h])=>V(z,w,h)),false,'catmullrom',.48)
 const profile=new T.CatmullRomCurve3(grad.map(([z,w,h,y])=>V(z,y,0)),false,'catmullrom',.48)
 const at=(t:number)=>path.getPoint(t)
 function center(t:number){const q=at(t);return V(0,profile.getPoint(t).y+smooth(7,92,q.x)*5.7*sin((q.x-9)*.054+.15),q.x)}
 function point(t:number,a:number,s=1,h=0){
    const q=at(t),seam=sin(a),rib=(cos(38*a-2*t)*.27-.2)*smooth(-.18,-.69,seam)*(1.-smooth(.51,.79,t))
    return center(t).add(V(s*(q.y+rib+h)*cos(a),(q.z+rib+h)*seam,0))
 }
export const whaleEye=(sign:number)=>point(.253,.054,sign).add(V(sign*1.8,.13,-.65))
function hull(far:boolean){
 const r=rng(470),b=new Kit(false)
 function body(){
   const n=far?48:104,m=far?33:76
   for(let j=0;j<=m;j++){
     const t=j/m
     for(let i=0;i<n;i++){
       const a=TAU*i/n,y=sin(a),line=-.096-.164*sin(min(t,.65)*9.1)+.03*sin(21*t)
       const h=smooth(.17,-.7,y-line)
       let c=blend(bg,side,.25+.42*(1.-y)+.16*sin(6*t-3*y)+.046*cos(28*y+7*t))
       c=blend(c,lightB,.38*smooth(.115,-.022,y-line))
       const g=smooth(.014,-.079,y-line)
       c=blend(c,blend(0x7fa0bf,pearl,.61+.21*h+.146*cos(38*a-2*t)),g)
       b.point(point(t,a),c)
     }
     if(j)b.connect((j-1)*n,j*n,n)
   }
 }
 body()
 function band(s:number,pts:number[][],width:number,color:number,off=.25,taper=.28){
   if(far&&width<.18)return
   const curve=new T.CatmullRomCurve3(pts.map(([t,a])=>V(t,a,0)),false,'catmullrom',.44)
   const n=pts.length*(far?2:5)
   const path=Array.from({length:n+1},(_,i)=>{const p=curve.getPoint(i/n);return point(p.x,p.y,s,off)})
   b.sweep(path,width,width*taper,color,4,width*.08)
 }
 function curl(s:number,t:number,a:number,rt:number,ra:number,ang:number,sign:number,d:number){
   if(far)return
   const points=Array.from({length:31},(_,i)=>{
    const q=i/30,h=ang+q*PI*2.36*sign
    return point(t+rt*(1.-q)*cos(h),a+ra*(1.-q)*sin(h),s,.22)
   });b.sweep(points,d,.014,motif,5)
 }
 for(const s of two){
   band(s,[[.008,-.106],[.05,-.15],[.123,-.216],[.19,-.243],[.265,-.197],[.318,-.088]],.32,0x10243a,.13,.025)
   band(s,[[.045,-.097],[.106,-.171],[.169,-.186],[.221,-.159],[.305,-.064]],.092,finEdge,.22,.06)
   const e=point(.253,.054,s)
   const oval=(dx:number,dy:number,dz:number,x:number,y:number,z:number,col:number)=>b.oval(e.x+dx*s,e.y+dy,e.z+dz,x,y,z,col,far?8:18,far?4:9)
   oval(.16,.24,0,1.04,1.96,4,0x143258)
   oval(.98,.2,-.25,.526,1.64,3.37,0x050e23)
   oval(1.42,.091,-.48,.283,1.35,1.81,0xbb7426)
   oval(1.624,.051,-.48,.232,1.09,1.41,0xd5934c)
   oval(1.799,.138,-.65,.194,1.04,1.05,0x081224)
   oval(1.983,.724,-.983,.128,.318,.329,0xffffe7)
   oval(1.91,-.31,.186,.078,.127,.126,0xfff9dd)
   band(s,[[.18,.051],[.229,.143],[.255,.181],[.283,.172],[.311,.109],[.369,.237],[.422,.328]],.187,motif,.6,.14)
   band(s,[[.204,.115],[.253,.232],[.29,.209],[.335,.22],[.379,.38],[.451,.436],[.554,.21],[.665,.347],[.745,.272],[.833,.43]],.094,motif,.29,.41)
   band(s,[[.094,.271],[.18,.43],[.265,.52],[.309,.412],[.385,.413],[.444,.556],[.516,.491],[.609,.231],[.728,.405],[.793,.309]],.22,motif,.20)
   band(s,[[.127,.625],[.214,.692],[.285,.553],[.338,.585],[.408,.774],[.512,.751],[.561,.566],[.633,.59],[.726,.844],[.825,.748],[.908,.619]],.11,0x88d9ee,.19)
   band(s,[[.02,.312],[.097,.52],[.158,.55],[.224,.694],[.29,1.08]],.17,motif,.19,.09)
   curl(s,.447,.413,.03,.142,1.42,-1,.162)
   curl(s,.667,.575,.034,.197,-1.61,1,.113)
   curl(s,.29,.407,.026,.121,1.86,-1,.118)
   if(!far)for(let i=0;i<88;i++){
     const q=r()*.239+.025,t=.092+r()*.729,v=point(t,r()*1.25+.085,s,.146)
     b.oval(v.x,v.y,v.z,q*.51,q*.61,q*(i%4===0?1.97:.86),i%3===0?motif:0xb4ecff,4,3)
   }
 }
 // Each proximal fan has narrow rays, a broad transition and a fine swept tip.
 function fan(s:number,tail=false){
   const p0=tail?center(.914):V(0,0,0)
   const n=far?10:20,len=far?14:30
   function fin(t:number,v:number,h:number){
     const size=pow(max(0,sin(t*PI)),.71)
     let x,y,z
     if(!tail){
       const a=s*.26
       x=17+42*sin(1.628*t)+v*(1.8+6*size)
       z=-50+t*105-v*(3+8*size)
       y=-6-22*sin(t*2.31)+a*7*sin(2.17*t)-3*sin(t*5.17)-7*t
       y+=v*(1.5+3.98*size)+h*(1.65*size+2.33*(1-t))+.25*cos(v*16.)*size
     }else{
       x=35*sin(1.61*t)+v*6*size
       z=p0.z-10+51*t+v*(3*(1-t)+11*size)
       y=p0.y+6*t+12*t*t-4*sin(t*4.)
       y+=v*(1.12*(1.-t)-3.2*size)+h*(3.*size+1.65*(1.-t))
     }
     return V(x*s,y,z)
   }
   for(let j=0;j<=len;j++){
    const t=j/len,start=b.p.length/3
    for(let k=0;k<n;k++){
     const v=cos(TAU*k/n),h=sin(TAU*k/n)
     let c=blend(deep,0x4ec6cc,.11+.75*t+.08*cos(v*13+t*3.3))
     c=blend(c,finEdge,.82*smooth(.68,.988,abs(v))+.16*t)
     b.point(fin(t,v,h),c)
    }
    if(j)b.connect(start-n,start,n)
   }
   if(!far)for(const a of [-1,-.76,-.24,.41,.79,1]){
    const guide=Array.from({length:35},(_,k)=>fin(.04+k*.949/34,a,-sqrt(1-a*a)*1.04))
    b.sweep(guide,abs(a)===1?.29:.103,.008,finEdge,4)
   }
 }
 for(const s of two){fan(s);fan(s,true)}
 const geo=b.buffer()
 geo.computeBoundingSphere()
 geo.boundingSphere!.radius+=27
 return geo
}

function sanctuary(far:boolean){
 const deck=new Kit(false)
 deck.oval(0,21.42,-41,12.85,3.96,45,ink,far?20:36,8)
 deck.oval(0,24.23,-41,12.55,1.31,43.9,gold,far?20:36,7)
 deck.oval(0,25.1,-41,12.34,1.04,44,0x3c7054,far?20:36,7)
 const park=rng(87)
 for(let q=0;q<37;q+=far?2:1){
   const a=q*TAU/37,x=11.91*cos(a),z=42.27*sin(a)-41
   deck.oval(x,25.12,z,1.25+park(),.9+park(),2+park(),q%3?0x315f4b:0x548056,9,4)
   if(q%4===1){
      const h=2.1+1.64*park()
      deck.post(x,25.2,z,.26,h,0x6c3b2c,.08)
      for(let i=0;i<(far?1:5);i++)deck.oval(x+park()*2.4-1,25.28+h+1.69*park(),z+park()*2.83-1,1.27,1.47,1.57,q>21?0xfab6a6:0x2d654c,8,5)
   }
 }
 shrine(deck,0,26,-42,29,2,false,true,far)
 for(const s of two){deck.post(0,24.3,-42+31*s,5,2.8,stone,5,12);shrine(deck,0,27.1,-42+31*s,16,1,false,false,far)}
 return deck.buffer()
}

export function whaleModel(root:T.Group,tiles:T.Material){
 const ping={value:-1},turn={value:0}
 const skin=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{...env,ping,turn},
   vertexShader:`
   attribute vec4 dye;
   uniform float time,ping,turn;
   varying vec3 wp,N,c;
   varying float lightWave;
   void main(){
     c=dye.rgb;
     vec3 p=position;
     float t=time*.94+.16*sin(.32*time);
     float f=smoothstep(6.,124.,p.z);
     float swing=t-p.z*.026;
     float wing=smoothstep(22.,60.,abs(p.x))*(1.-smoothstep(61.,85.,p.z));
     float roll=smoothstep(84.,134.,p.z)*p.x;
     float ease=step(0.,ping)*smoothstep(0.,1.6,ping)*(1.-smoothstep(4.,7.,ping));
     // A wave travels from the peduncle out to the flukes. The saddle never flexes.
     p.y+=f*(15.*sin(swing)+2.1*sin(2.*swing+.47))+
       roll*(.24+.17*cos(swing)+turn*.12);
     p.x+=f*(4.*sin(swing*.63+.27)+turn*13.);
     p.y+=wing*(7.*sin(.74*t-position.z*.018+.17*sign(position.x))+turn*sign(position.x)*4.-8.*ease);
     vec3 n=normal;
     n.z-=n.y*f*(-.39*cos(swing)+.11*sin(swing));
     n.x-=n.y*smoothstep(84.,134.,p.z)*(.24+.17*cos(swing)+turn*.12);
     N=mat3(modelMatrix)*n;
     wp=(modelMatrix*vec4(p,1.)).xyz;
     lightWave=step(0.,ping)*exp(-abs(position.z+111.-ping*74.)*.026);
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:atmosphere+`
   varying vec3 wp,N,c;
   varying float lightWave;
   void main(){
   vec3 norm=normalize(N),toEye=normalize(cameraPosition-wp),h=normalize(sun+toEye);
   if(dot(norm,toEye)<0.)norm=-norm;
   float Fres=pow(max(0.,1.-abs(dot(norm,toEye))),3.);
   float skinMark=smoothstep(.154,.48,c.r-c.b);
   vec3 col=c*(vec3(.609,.671,.753)+vec3(.48,.431,.352)*max(0.,dot(norm,sun)))+.046*vec3(.65,.98,1.);
   col+=.245*vec3(.25,.535,.725)*Fres+vec3(.27,.36,.49)*pow(max(0.,dot(norm,h)),29.);
   col=mix(col,vec3(.99,.672,.14)*.33+.74*c,skinMark);
   col+=vec3(.045,.06,.063)*smoothstep(.41,.99,c.g);
   float highlight=smoothstep(.65,.95,c.g)*smoothstep(.19,.37,c.b-c.r);
   col=mix(col,col*vec3(.52,.67,.83)+vec3(.05,.17,.28)*Fres+.57*highlight*vec3(.05,.69,.93)+skinMark*vec3(.31,.21,.01),night);
   col+=lightWave*vec3(1.,.716,.34)*(.12+.54*smoothstep(.31,.7,c.r));
   col*=mix(vec3(1.),vec3(1.09,.96,.9),sunset*(1.-night));
   gl_FragColor=vec4(aerial(col*(1.-.13*rain),wp),1.);
   }`
 })
 const fine=hull(false),coarse=hull(true),deck=sanctuary(false),small=sanctuary(true)
 const body=new T.Mesh(fine,skin),court=new T.Mesh(deck,tiles)
 body.name='云鲸 · 沧蓝';court.name='鲸背仙宫'
 root.add(body,court)
 function detail(cam:T.Camera){
    const d=root.position.distanceToSquared(cam.position)
    if(d>430**2){body.geometry=coarse;court.geometry=small}
    if(d<379**2){body.geometry=fine;court.geometry=deck}
 }
 return {ping,turn,detail}
}

// A narrow-phase proxy follows only the points a nearby pilot can actually touch.
// It shares the swim phase with the shader. No vertex readback or geometry rebuild.
const local=V(),offset=V()
export function steerClear(pos:Vec,root:T.Group,margin=1.55){
 if(pos.distanceToSquared(root.position)>178*178)return
 root.worldToLocal(local.copy(pos))
 const {x,y,z}=local
 let moved=false
 const capsule=(px:number,py:number,pz:number,r:number)=>{
   offset.set(local.x-px,local.y-py,local.z-pz)
   if(offset.lengthSq()<(r+margin)**2){
     if(!offset.lengthSq())offset.y=1
     offset.setLength(r+margin)
     local.set(px,py,pz).add(offset);moved=true
   }
 }
 const t=env.time.value*.94+.16*sin(.32*env.time.value),turn=root.userData.bank??0
 const wake=(z:number)=>smooth(6,124,z)
 const sway=(z:number)=>wake(z)*(4*sin((t-z*.026)*.63+.27)+turn*13)
 const bob=(z:number)=>wake(z)*(15*sin(t-z*.026)+2.1*sin(2*(t-z*.026)+.47))
 if(z<99){
    const a=clamp(z,-108,94)
    const r=25.7-18.9*smooth(-63,-111,a)-21.5*smooth(-30,85,a)
    capsule(sway(a),2.4*smooth(-36,-95,a)+bob(a),a,r)
    if(y>13&&z> -90&&z<7&&abs(x)<19){
       // Low wings flank a raised central hall.
       capsule(0,23.8,clamp(z,-75,-5),12.4)
       capsule(0,31,clamp(z,-51,-32),12)
    }
 }
 if(z>=-66&&z<70&&abs(x)>14){
   const s=x<0?-1:1
   const u=smooth(-50,55,z)
   const f=Math.max(0,Math.min(1,((z+50)/105)*.9+u*.1))
   const px=17+42*sin(1.628*f),pz=-50+105*f
   const py=-6-22*sin(f*2.31)+s*1.82*sin(2.17*f)-3*sin(f*5.17)-7*f
   const bend=smooth(22,60,px)*(7*sin(.74*t-pz*.018+.17*s)+turn*s*4-(root.userData.dip??0))
   capsule(s*px+sway(pz),py+bob(pz)+bend,pz,5.4+4*sin(f*PI))
 }
 if(z>68){
   for(const s of two){
     const f=Math.max(0,Math.min(1,(z-87+abs(x)*.53)/69))
     const px=s*35*sin(1.61*f),pz=87+51*f
     const tilt=smooth(84,134,pz)*px*(.24+.17*cos(t-pz*.026)+turn*.12)
     capsule(px+sway(pz),5+6*f+12*f*f-4*sin(f*4)+bob(pz)+tilt,pz,6+4*sin(PI*f))
   }
 }
 if(moved)pos.copy(root.localToWorld(local))
}
