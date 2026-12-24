import type {Qinglan} from './qinglan'
import {flightSwords,swordTail} from './swords'
import * as T from 'three'
import {skirt} from './silk'
import {portrait} from './portrait'
import {Batch,V,Vec,abs,clamp,sin,cos,TAU,mix,group,solid,blend,tint,gold,gilt,pearl,ivory,env,smooth} from './forms'

export type Pose={age:number;glance:number;raise:number;opacity:number;reach?:number;nod?:number}
const skin=0xf8c5a1,hair=0x161527,lock=0x25223a
// A fitted silhouette defined as horizontal tailoring sections.
type Section=[number,number,number,number?,number?]
function form(b:Batch,c:number,rows:Section[],n=18){
 let old=-1
 for(const [y,w,d,x=0,z=0] of rows){
   const a=b.ring(x,y,z,w,d,n,c)
   if(old>=0)b.connect(old,a,n)
   old=a
 }
}
const palettes=[
 [0x164759,0x123146,0xfff6de,0x56e0da,0xedb860],
 [0xebf9ff,0x5b81b7,0xbadfff,0xbdf4ff,0xe7edff],
 [0xb2242b,0x361a2b,0xdb3531,0xf8a765,0xffba51]
]
function emblem(b:Batch,origin:Vec,w:number,h:number,co:number){
 for(const k of [-1,1])b.curve([V(0,-h,0),V(w*k,0,0),V(0,h,0)].map(v=>v.add(origin)),.009,co,.005)
 b.oval(origin.x,origin.y,origin.z,w*.41,h*.56,.019,0x6cdddb)
}
function createCostume(parent:T.Group,style:number,sister=false){
 const g=group(parent),b=new Batch()
 const palette=sister?[0xde8b31,0x762d21,0xffebbb,0xf45128,0xffda84]:palettes[style]
 const [main,dark,light,accent,metal]=palette
 // Boots, hems and staggered stance
 for(const s of [-1,1]){
   const x=.082*s,z=s*.148
   b.oval(x,.079,z-.035,.056,.049,.128,dark,14)
   b.oval(x,.034,z-.034,.056,.011,.13,metal)
   form(b,dark,[[.065,.043,.075,x,z],[.18,.042,.055,x,z*.96],[.33,.062,.065,x,z*.834],[.47,.062,.065,x,z*.72],[.59,.083,.077,x,z*.55]])
   form(b,metal,[[.35,.066,.069,x,z*.834],[.372,.068,.068,x,z*.81]])
   form(b,dark,[[.41,.072,.076,x,z*.76],[.48,.071,.076,x,z*.77],[.54,.071,.076,x,z*.669],[.762,.097,.09,x,z*.49],[.931,.101,.097,x,z*.27]])
   b.rod(V(x,.13,z+.049),V(x,.35,z*.834+.06),.007,metal,.001)
   b.curve([V(x,.151,z-.056),V(x+s*.033,.213,z-.06),V(x,.359,z-.079)],.005,metal,.0028)
   b.curve([V(x,.142,z-.055),V(x,.117,z-.113),V(x,.075,z-.161)],.007,metal,.001)
   for(const y of [.151,.262,.311]){
     const k=.047+(y-.15)*.118
     form(b,metal,[[y,k,k+.012,x,z*(1.116-y*.851)],[y+.006,k,k+.012,x,z*(1.116-y*.851)]])
   }
 }
 b.mesh(g)
 const torso=group(g,0,1.037,0),bodice=group(torso,0,-1.037,0)
 form(b,main,[[.787,.203,.146,0,.03],[.852,.203,.154],[.977,.173,.129],[1.05,.132,.097],[1.13,.13,.095],[1.279,.173,.132,0,-.014],[1.388,.174,.116],[1.44,.158,.086],[1.487,.076,.076]])
 form(b,dark,[[.997,.167,.129],[1.104,.14,.107]])
 for(const y of [1,1.081,1.096])form(b,metal,[[y,.17-(y-1)*.31,.134-(y-1)*.24],[y+.009,.171-(y-1)*.31,.135-(y-1)*.24]])
 for(const s of [-1,1]){
   b.rod(V(.108*s,1.416,-.076),V(-.111*s,1.107,-.079),.027,light)
   b.curve([V(.118*s,1.408,-.081),V(.012*s,1.27,-.155),V(-.105*s,1.117,-.081)],.008,metal)
   b.curve([V(.163*s,.98,.011),V(.143*s,.908,.105),V(.033*s,.954,.149)],.006,metal)
   b.rod(V(.151*s,1.37,.091),V(0,1.102,.101),.007,metal)
 }
 emblem(b,V(0,1.04,.138),.053,.058,metal)
 emblem(b,V(0,1.04,-.126),.044,.061,metal)
 // Embroidered shoulder mantle
 for(let j=0;j<2;j++){
   let prev=0
   for(let i=0;i<4;i++){
    const r=i/3,l=b.p.length/3
    for(let k=0;k<32;k++){
     const a=TAU*k/32
     b.vertex((.078+.163*r)*cos(a),1.493-r*.11-r*r*(.028+.116*Math.pow(abs(sin(a)),4))-j*.012,(.074+.088*r)*sin(a),i===3?metal:j?dark:main)
    }
    if(i)b.connect(l,prev,32);prev=l
   }
 }
 for(const s of [-1,1]){
   b.curve([V(s*.244,1.402,.039),V(s*.133,1.363,.143),V(0,1.296,.168)],.005,metal)
 }
 emblem(b,V(0,1.335,.169),.042,.064,metal)
 form(b,skin,[[1.42,.062,.055],[1.563,.052,.06]])
 form(b,dark,[[1.443,.087,.079],[1.506,.078,.075]])
 form(b,metal,[[1.485,.079,.076],[1.495,.079,.076]])
 // Braided piping and silk edging on the front of the robe
 for(const s of [-1,1]){
   for(const j of [0,.018]){
     b.curve([V(.136*s,1.424,-.087-j),V(.085*s,1.36,-.134-j),V(.019*s,1.256,-.164-j),V(-.107*s,1.111,-.078-j)],.006,metal,.003)
     b.curve([V(s*(.15-j),1.01,-.077),V(s*(.159-j),.954,-.088),V(s*(.103-j),.882,-.135)],.006,metal,.002)
   }
   b.oval(.107*s,1.361,-.136,.016,.019,.009,accent,8,5)
   b.curve([V(s*.103,1.352,-.133),V(s*.085,1.31,-.154),V(s*.037,1.28,-.164)],.0026,gilt)
 }
 b.mesh(bodice)
 const arms:{upper:T.Group;elbow:T.Group;hand:T.Group;digits:T.Group[]}[]=[]
 for(const s of [-1,1]){
   const upper=group(bodice,.167*s,1.373,0)
   const elbow=group(upper,0,-.293,0),hand=group(elbow,0,-.245,0)
   upper.scale.set(.84,1,.85)
   hand.scale.set(1/.84,1,1/.85)
   const digits:T.Group[]=[]
   arms.push({upper,elbow,hand,digits})
   const outer=style===0?light:main
   form(b,outer,[[-.315,.078,.081],[-.282,.091,.094],[-.236,.088,.092],[-.133,.08,.084],[-.071,.077,.079],[.018,.068,.066],[.049,.028,.036]])
   for(const y of [-.222,-.204])form(b,metal,[[y,.091,.097],[y+.006,.091,.097]])
   for(const k of [-1,1])b.curve([V(s*.078,-.096,k*.013),V(s*.093,-.157,k*.036),V(s*.09,-.204,0)],.004,metal,.0026)
   b.mesh(upper)
   b.oval(0,0,0,.074,.067,.076,outer)
   form(b,dark,[[-.249,.041,.044],[-.218,.043,.048],[-.123,.059,.064],[-.047,.084,.087],[.013,.075,.082]])
   form(b,outer,[[-.099,.099,.104],[-.044,.089,.097],[.017,.084,.09]])
   for(const y of [-.237,-.21,-.111,-.087,-.069]){
     const r=y<-.18?.046:y<-.09?.097:.101
     form(b,metal,[[y,r,r+.006],[y+.008,r,r+.006]])
   }
   if(style===1)form(b,0xdbeaff,[[-.19,.099,.141,0,.089],[-.113,.103,.11,0,.015],[-.081,.095,.091]])
   if(s<0){
     form(b,0xb93b24,[[-.205,.049,.052],[-.187,.049,.053]])
     b.oval(-.051,-.2,0,.013,.015,.017,gilt)
     b.curve([V(-.039,-.2,-.024),V(-.069,-.204,-.018),V(-.068,-.21,0)],.004,0xc74520)
     b.oval(-.068,-.218,0,.016,.017,.016,0xb36527)
     b.post(-.068,-.237,0,.021,.018,metal,.014,10)
     b.post(-.068,-.239,0,.022,.005,gilt,.022,10)
     b.oval(-.068,-.243,0,.006,.006,.006,0x963b1d)
   }
   b.rod(V(.064*s,-.126,0),V(.046*s,-.224,0),.006,metal,.002)
   b.mesh(elbow)
   b.oval(0,-.034,0,.027,.061,.043,skin,12)
   b.oval(-.018*s,-.052,-.035,.015,.039,.018,skin)
   b.rod(V(-.02*s,-.067,-.036),V(-.038*s,-.089,-.054),.012,skin,.009)
   b.mesh(hand)
   for(let f=0;f<4;f++){
     const finger=group(hand,0,-.069,(f-1.5)*.018)
     digits.push(finger)
     const l=[.073,.079,.069,.055][f]
     b.rod(V(),V(0,-l*.56,0),.0102,skin,.0091)
     b.rod(V(0,-l*.56,0),V(-.006*s,-l,0),.0093,skin,.0067)
     b.oval(-.006*s,-l,0,.0064,.006,.0066,skin,6,3)
     b.mesh(finger)
   }
 }
 const head=group(bodice,0,1.646,-.014)
 const blink=portrait(head,metal,accent)
 const tie=sister?.087:style===1?.059:.149
 if(sister){
   b.oval(0,.148,.095,.109,.112,.114,0x221729,24,13)
   b.oval(0,.197,.079,.083,.072,.084,0x2c1f32,20,10)
   for(let j=0;j<6;j++){
      const phi=TAU*j/6
      b.oval(-.082+.024*cos(phi),.168+.023*sin(phi),.013,.014,.016,.015,ivory,9,5)
   }
   b.oval(-.082,.168,-.002,.012,.011,.012,metal)
   b.rod(V(-.134,.113,.109),V(.17,.182,.105),.006,0xfff9e7,.011)
   b.oval(.177,.185,.107,.027,.029,.022,0xace4da)
   for(const s of [-1,1])b.curve([V(.16,.18,.11),V(.18+.03*s,.205,.1),V(.199+.014*s,.227,.095)],.013,0xfff9d9,.002)
 }
 b.oval(0,tie,.108,.071,.076,.084,hair)
 b.oval(0,tie+.006,.149,.068,.073,.038,metal)
 b.oval(0,tie+.006,.183,.033,.036,.019,accent)
 for(const s of [-1,1]){
   b.curve([V(0,tie+.022,.15),V(.069*s,tie+.073,.111),V(.081*s,tie+.116,.07)],.024,metal,.001)
   b.rod(V(0,tie,.132),V(s*.143,tie+.065,.116),.012,metal,.004)
 }
 b.mesh(head)
 type Flow={mesh:T.Mesh,q:T.BufferAttribute;root:Vec;w:number;len:number;side:number;phase:number;kind:number}
 const flows:Flow[]=[]
 function cloth(root:Vec,w:number,len:number,side:number,phase:number,c:number,kind=0){
   const stride=9,rows=19
   for(let j=0;j<rows;j++){
     for(let i=0;i<stride;i++){
       const f=j/(rows-1)
       const pattern=(i===1||i===7||j===17)&&kind!==1
       const col=kind===1?tint(c,1+.23*sin(i*3)):pattern?blend(c,metal,.86):tint(c,.86+.12*cos(i*2.7)+.06*f)
       const id=b.vertex(0,0,0,col)
       if(i&&j)b.quad(id-stride-1,id-stride,id,id-1)
     }
   }
   const mesh=b.mesh(g)
   mesh.frustumCulled=false
   const q=mesh.geometry.attributes.position as T.BufferAttribute
   q.setUsage(T.DynamicDrawUsage)
   flows.push({mesh,q,root,w,len,side,phase,kind})
 }
 for(const s of [-1,1]){
   cloth(V(s*.126,.936,.024),.212,style===1?1.18:.982,s*.36,1+s*.6,style===2?dark:light)
   cloth(V(s*.098,.983,.097),.124,.86,s*.47,3.4+s*.2,main)
   cloth(V(s*.091,1.042,.103),.039,1.117,s*.54,1+s*.8,accent,2)
   cloth(V(s*.025,1.644+tie,.165),.022,.671,s*.51,1.5+s*.8,accent,2)
   if(style===1)cloth(V(.226*s,1.31,.089),.081,1.46,s*.46,2.7+s,0x93cdf5,2)
 }
 cloth(V(0,.969,.143),.236,1.104,-.065,2.68,style===0?light:main)
 if(style===2)cloth(V(-.094,1.376,.132),.49,1.205,-.35,3.31,0xc5252a)
 for(let s=-4;s<=4;s++){
   const strand=s*.012
   cloth(V(strand,1.679+tie-.009*abs(s),.141),style===1?.083:style===2?.058:.066,(sister?.845:1.109)-.053*abs(s)+.055*sin(s*3.74),style===2?s*.007:s*.034,2.56+.079*s,s%2?lock:hair,1)
 }
 if(sister){
   for(const s of [-1,1])cloth(V(.103*s,1.414,.086),.24,.69,.214*s,1.6+s,0xf29f36)
   cloth(V(.079,1.701,.173),.04,1.24,.47,1.47,0xc3381f,2)
 }
 const skirts=skirt(g,style,palette)
 const fingers=group(arms[0].hand,0,-.146,-.022)
 const update=(t:number,sp:number,bank:number,spell?:Pose)=>{
   const raise=spell?.raise??0,glance=spell?.glance??0
   const phase=spell?.age??0, k=spell?.opacity??0
   const reach=spell?.reach??0
   const breath=.011*sin(t*1.91)
   blink(t,glance)
   const gather=k*smooth(.97,2.95,phase)*(1-smooth(4.06,4.57,phase))
   const wrist=k*smooth(.57,1.65,phase)*(1-smooth(3.97,4.28,phase))
   const rest=k*smooth(3.98,4.45,phase)*(1-smooth(4.48,5.4,phase))
   const wind=k*smooth(.56,2.41,phase)*(1-smooth(4.,5.22,phase))
   skirts(t,sp,bank,wind)
   torso.rotation.set(-.068*raise+.042*rest+breath,-.36*bank+.254*raise+.28*glance-.316*gather-.22*rest-.091*k*(1-glance),-.36*bank+.026*raise-.046*glance,'YXZ')
   head.rotation.set(.036*sin(t*.84)+.048*raise-.097*glance-.2*(spell?.nod??0),-bank*.42-.08*sin(t*.86)+.319*raise+.87*glance+.22*rest-(sister?-.21:.46)*reach,.053*raise+.051*glance,'YXZ')
   arms.forEach(({upper:a,elbow,hand,digits},i)=>{
     const s=i?1:-1
     const lift=i?.59*gather+.1*raise:1.074*raise
     a.rotation.set(-.105-.42*sp+.54*s*bank+(i?-.14*gather:.52*raise)+.223*rest+.07*k,
       s*(-.16*lift),s*(.187+.203*sp+.03*sin(t*1.4+i)+.54*abs(bank)-.24*s*bank+lift+(i?.198:.29)*rest+.12*k*(1-.38*glance)),'ZXY')
     elbow.rotation.set(.18+(i?.12*gather:.29*raise)+.25*rest+(i?.17:0)*k*(1-raise),-s*.87*lift,s*((i?.30:.64)*lift-.044),'ZXY')
     hand.rotation.set(.12*lift,.13*s-.46*lift,s*(.075+.42*(i?gather:wrist)-.14*rest),'ZXY')
     if(reach>0&&i===(sister?1:0)){
        a.rotation.set(mix(a.rotation.x,1.35,reach),-.06*s,mix(a.rotation.z,.37*s,reach),'ZXY')
        elbow.rotation.set(mix(elbow.rotation.x,.66,reach),.1*s,.08*s,'ZXY')
        hand.rotation.x+=.29*reach
     }
     digits.forEach((d,j)=>{
        d.rotation.z=-s*(.15-.14*reach+.058*j+(i?.12*gather:j>1?1.35*wrist:-.191*wrist))
        d.rotation.x=(j-1.5)*(.069+.079*lift)
     })
   })
   const base=V()
   for(const f of flows){
     const {q,root,w,len,side,phase,kind}=f
     base.copy(root)
     if(kind===2&&root.y===1.31){
       const arm=arms[root.x>0?1:0].upper
       base.sub(arm.position).applyQuaternion(arm.quaternion).add(arm.position)
     }
     if(root.y>1.53){
       base.sub(head.position).applyQuaternion(head.quaternion).add(head.position)
     }
     if(root.y>1.1){base.y-=1.037;base.applyQuaternion(torso.quaternion);base.y+=1.037}
     for(let j=0;j<19;j++){
       const a=j/18,r=a*len,stream=t*(2.6+sp*4)-a*5+phase
       const pull=.244+sp*.409+wind*.113+.085*sin(stream)+.045*cos(phase)
       const trailing=(kind===1?.29:.16)+a*.211
       const braid=style===2&&kind===1
       const cx=base.x+r*(side-.151+sin(stream*.8)*.119-bank*.43+wind*.193+.087*glance)+(braid?.03*sin(a*29.+phase*14):0)
       const cy=base.y-r*(1-pull*.84)+.056*a*sin(stream)+.054*a*sin(phase*4)+.088*sin(a*Math.PI)*(kind===1?1:.34)
       const cz=base.z+r*(pull+trailing)+.04*sin(stream)*a+(braid?.039*cos(a*29.+phase*14):0)
       const width=w*(kind===1?(1.14+.35*sin(a*4.1))*(1-pow6(a)):.80+.481*sin(a*2.5)-.67*pow6(a))
       for(let i=0;i<9;i++){
         const s=i/8-.5
         q.setXYZ(j*9+i,cx+width*s,cy+width*s*(.62*sin(stream)+.7*side)*a+(kind===0?.022*a*s*s+.092*pow6(a)*abs(s*2):0),cz+width*(.102*sin(i*2.4+stream)+s*side*.67))
       }
     }
     q.needsUpdate=true;f.mesh.geometry.computeVertexNormals()
   }
 }
 return {g,update,fingers}
}
const pow6=(v:number)=>v*v*v*v*v*v
export function rider(scene:T.Scene,sister=false,hd?:Qinglan,equipped=!!hd&&!sister){
 const root=group(scene),waist=group(root)
 const costumes=sister?[createCostume(waist,0,true)]:hd?[]:palettes.map((_,i)=>createCostume(waist,i))
 if(hd)root.add(hd.root)
 const gesture={value:V()},blessing={value:0}
 const fabric=new T.ShaderMaterial({
   defines:{RIDER:1},uniforms:{...env,gesture,blessing},
   vertexShader:solid.vertexShader,fragmentShader:solid.fragmentShader,side:T.DoubleSide
 })
 waist.traverse(o=>{if(o instanceof T.Mesh&&o.material===solid)o.material=fabric})
 const sword=equipped?flightSwords(root):undefined
 if(!sword)originalSword(root)
 // Hidden groups still pay for every bone and branch during scene matrix updates.
 let selected=0
 for(let i=1;i<costumes.length;i++)costumes[i]?.g.removeFromParent()
 const update=(time:number,style:number,speed:number,bank:number,spell?:Pose,brake=0,pitch=0,feet?:import('./posture').Footing)=>{
   if(hd)style=0
   if(selected!==style){
     for(const [i,suit] of costumes.entries()){
       if(!suit)continue
       if(i!==style)suit.g.removeFromParent()
       else if(!suit.g.parent)waist.add(suit.g)
     }

     selected=style
   }
   if((feet?.ground??0)<.85)sword?.update(speed*(1-brake),style===0)
   waist.rotation.x=-.037-.304*speed+.199*brake
   waist.rotation.z=-.066*bank
   waist.rotation.y=.108+bank*.22+(spell?.reach??0)*(sister?-.17:.69)-.116*(spell?.opacity??0)*(1-(spell?.glance??0))
   waist.position.z=.048*speed
   if(hd&&style===0)hd.update(time,speed,bank,spell,brake,pitch,feet)
   else costumes[style]!.update(time,speed,bank,spell)
   blessing.value=spell?.raise??0
   if(blessing.value>0){
     if(hd&&style===0)gesture.value.copy(hd.tip())
     else costumes[style]!.fingers.getWorldPosition(gesture.value)
   }
 }
 const tail=equipped?V(0,-.013,swordTail):V(0,0,.98)
 return {root,update,tail,sword,tip:()=>hd&&selected===0?hd.tip():costumes[selected]!.fingers.getWorldPosition(V())}
}

function originalSword(root:T.Group){
 const b=new Batch()
 for(const s of [-1,1]){
   b.face(V(0,.017,.59),V(.119*s,0,.59),V(.102*s,0,-.92),V(0,.017,-1.31),0xaccfda)
   b.face(V(0,-.019,.59),V(.119*s,0,.59),V(.102*s,0,-.92),V(0,-.019,-1.31),0x486780)
   b.rod(V(s*.106,.003,-.92),V(0,.003,-1.31),.007,0xd8ffff,.002)
   b.rod(V(0,.018,.49),V(0,.018,-1.23),.015,0x5a929d,.001)
   b.curve([V(0,.029,.52),V(s*.046,.029,.29),V(0,.029,.04)],.007,gilt,.002)
 }
 for(const s of [-1,1]){
   b.rod(V(.102*s,0,.545),V(0,0,-1.261),.012,0x82ffff,.003)
   b.curve([V(0,0,.51),V(.144*s,.016,.572),V(.201*s,.037,.486)],.052,gilt,.007)
 }
 b.rod(V(0,0,.53),V(0,0,1.04),.034,0x255465)
 for(let i=0;i<7;i++)b.rod(V(0,0,.665+i*.054),V(0,0,.679+i*.054),.036,i%3?0x68b1ac:gold,.035,12)
 b.rod(V(0,0,1),V(0,0,1.06),.039,gilt,.06,10)
 b.rod(V(0,0,1.06),V(0,0,1.175),.059,0x53c9c3,.002,8)
 for(const s of [-1,1]){
   b.curve([V(0,.025,1.017),V(.061*s,.02,1.075),V(0,.014,1.19)],.011,gilt,.005)
   b.curve([V(0,.024,.686),V(.125*s,.015,.609),V(.194*s,.017,.514)],.018,gold,.006)
 }
 b.oval(0,.041,.57,.035,.016,.061,0x50cebe)
 b.mesh(root)
 const flare=new T.Mesh(new T.PlaneGeometry(.68,2.74),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
   uniforms:{time:env.time},
   vertexShader:`varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time;varying vec2 t;
     void main(){vec2 p=abs(t-.5)*2.;
     float f=pow(max(0.,1.-length(p*vec2(1.,.86))),2.);
     float w=.27+.24*(1.-t.y);
     float l=exp(-65.*abs(p.x-w))*(1.-p.y)*(.67+.33*sin(time*4.+p.y*20.));
     gl_FragColor=vec4(.35,.94,1.,f*.56+l*.5);}`
 }))
 flare.name='飞剑流光';flare.rotation.x=-Math.PI/2;flare.position.y=.018;root.add(flare)
}
