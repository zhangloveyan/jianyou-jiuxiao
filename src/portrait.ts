import * as T from 'three'
import {V,Vec,group,Batch,sin,cos,mix,tint,blend,clamp,smooth,TAU} from './forms'

const hair=0x171528,ink=0x29182b
// Jaw to hairline. The same surface samples place cheeks, brows, nose and lashes.
const profile=[
 [-.135,.011,.026,-.051],[-.128,.036,.044,-.042],[-.108,.059,.071,-.025],
 [-.08,.083,.091,-.012],[-.05,.1,.104,-.004],[-.024,.106,.111,.002],
 [.028,.11,.114,.002],[.076,.105,.112,.008],[.115,.074,.086,.013],[.142,.009,.013,.014]
]
function section(y:number){
 const i=Math.max(1,profile.findIndex(a=>a[0]>=y)),a=profile[i-1],b=profile[i]
 const k=clamp((y-a[0])/(b[0]-a[0]))
 return [mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k)]
}
const curve=(n:number)=>Math.exp(-n*n)
function faceZ(x:number,y:number){
 const [rx,rz,z]=section(y)
 const cheek=Math.sqrt(Math.max(0,1-x*x/(rx*rx)))
 const nose=.016*curve(x/.011)*curve((y+.049)/.016)+.009*curve(x/.009)*curve((y+.026)/.034)
 const lips=.005*curve(x/.022)*curve((y+.086)/.021)
 return z-rz*cheek-nose-lips
}
function tress(b:Batch,path:Vec[],w:number,d:number,shade:number){
 const line=new T.CatmullRomCurve3(path),n=10
 let prev=0
 for(let j=0;j<=18;j++){
   const f=j/18,p=line.getPoint(f)
   const a=line.getTangent(f)
   const u=V(0,0,1).cross(a).normalize(),v=a.clone().cross(u).normalize()
   const k=(.57+.57*sin(f*3.14))*(1-Math.pow(f,4))+.005
   const first=b.p.length/3
   for(let i=0;i<n;i++){
     const t=i*TAU/n
     b.point(p.clone().addScaledVector(u,cos(t)*w*k).addScaledVector(v,sin(t)*d*k),tint(shade,.92+.19*cos(t*2)+.28*curve((f-.41)*9)))
   }
   if(j)b.connect(prev,first,n)
   prev=first
 }
}
export function portrait(head:T.Group,metal:number,accent:number){
 const b=new Batch(),n=76
 for(let j=0;j<=54;j++){
   const y=mix(-.135,.142,j/54),[rx,rz,cz]=section(y)
   const first=b.p.length/3
   for(let i=0;i<n;i++){
     const a=TAU*i/n,x=rx*sin(a)
     const z=cos(a)>0?faceZ(x,y):cz-rz*cos(a)
     const blush=curve((Math.abs(x)-.061)/.035)*curve((y+.053)/.019)
     const shade=curve((Math.abs(x)-.046)/.03)*curve((y+.019)/.013)
     const upper=smooth(.017,.08,y)
     const tone=blend(0xffd7b8,0xb65350,clamp(blush*.49+shade*.45+upper*.26))
     b.vertex(x,y,z,tone)
   }
   if(j)b.connect(first-n,first,n)
 }
 // Lips, vermilion mark and the coral tips of the earrings.
 for(const s of [-1,1]){
    const pts=[0,.006,.013,.023].map((x,i)=>{const y=[-.085,-.084,-.085,-.082][i];return V(s*x,y,faceZ(x,y)-.0011)})
    b.curve(pts,.0039,0xa8313c,.0003,5)
    b.curve([V(0,.045,-.111),V(.006*s,.034,-.113),V(0,.027,-.114)],.0026,0xbe4637,.0005)
 }
 b.oval(0,-.089,faceZ(0,-.089)-.0006,.014,.003,.0023,0xdf7a67)
 b.oval(0,.042,.035,.122,.145,.123,hair,32,24)
 const eyes:T.Group[]=[]
 for(const s of [-1,1]){
    const eye=group(head,0,-.031,0),e=new Batch()
    eyes.push(eye)
    const line:Vec[]=[],brow:Vec[]=[],lower:Vec[]=[]
    for(let j=0;j<=18;j++){
       const t=j/18,x=.018+.052*t,arch=Math.pow(Math.max(.0001,sin(t*3.14159)),.8)
       const top=.0097*arch+.009*t-.0022,bottom=-.0088*arch+.009*t-.0022
       for(const y of [top,bottom])e.vertex(s*x,y,faceZ(x,y-.031)-.0028,0xffefe4)
       if(j){const i=j*2;e.quad(i-2,i-1,i+1,i)}
       line.push(V(s*x,top,faceZ(x,top-.031)-.005))
       lower.push(V(s*x,bottom,faceZ(x,bottom-.031)-.004))
       const y=.001+.0085*sin(2.81*t)+.0041*t
       brow.push(V(s*(x+.004),y,faceZ(x+.004,y)-.001))
    }
    const end=line.at(-1)!
    line.push(end.clone().add(V(.007*s,.004,.0035)))
    e.curve(line,.0018,ink,.0027,5)
    e.curve(lower,.00035,0xa96355,.0007,4)
    e.oval(.042*s,.002,faceZ(.042,-.029)-.004,.0102,.0103,.0042,0x452538,16,9)
    e.oval(.042*s,.003,faceZ(.042,-.028)-.007,.0065,.006,.0024,0x1a1827)
    e.oval(.042*s-.003,.006,faceZ(.042,-.024)-.0092,.0026,.0022,.0016,0xffffff)
    e.mesh(eye)
    b.curve(brow,.0028,0x472537,.0008,5)
    b.oval(.105*s,-.024,.006,.012,.022,.015,0xf5b59a)
    b.oval(.112*s,-.043,.007,.008,.009,.007,metal)
    b.rod(V(.112*s,-.044,.008),V(.116*s,-.115,.012),.0018,metal,.0014)
    b.oval(.116*s,-.095,.012,.006,.007,.006,metal)
    b.post(.116*s,-.139,.012,0,.033,accent,.007,6)
    // The fringe overlaps at the hairline and parts off centre, leaving one temple exposed.
    for(let j=0;j<7;j++){
       const a=j/6
       tress(b,[
         V(.012*s,.14,.069),V(.009*s,.135,-.056),
         V(s*(.024+a*.063),.095-.026*a,-.101+.022*a),
         V(s*(.082+.018*a),.059-.049*a,-.068+.025*a),
         V(s*.099,.035-.084*a,-.03+.008*a)
       ],.018,.012,j%2?0x25223a:0x1c192d)
    }
    tress(b,[V(.058*s,.094,-.079),V(.082*s,.035,-.084),V(.096*s,-.053,-.067),
      V(.106*s,-.142,-.04),V(.141*s,-.237,-.006)],.012,.012,0x221932)
    tress(b,[V(.04*s,.081,-.104),V(.077*s,.04,-.085),V(.088*s,-.013,-.071),
      V(.086*s,-.08,-.067)],.0043,.008,0x241b33)
    b.curve([V(.058*s,.096,-.079),V(.108*s,.075,-.037),V(.119*s,.044,.007)],.0031,metal,.0019,5)
    b.oval(.112*s,.066,-.029,.008,.009,.009,accent)
 }
 b.mesh(head)
 return (t:number,glance:number)=>{
    const phase=(t+.77)%4.75
    const open=1-.94*curve((phase-1.34)/.074)
    for(const eye of eyes)eye.scale.y=open*(1-.082*glance)
 }
}
