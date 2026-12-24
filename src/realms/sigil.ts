import * as T from 'three'
import {TAU,env,atmosphere} from '../forms'
import {crystal} from '../qiyun/kit'
const {sin,cos,min,max,PI}=Math,both=[-1,1]
import {step} from './geometry'
export const sigilMap={value:null as T.Texture|null}
// Inlaid compass, built up from small strokes at the scale of the paving.
export function engraving(renderer:T.WebGLRenderer){
 const el=document.createElement('canvas'),n=2048
 el.width=n;el.height=n
 const c=el.getContext('2d')!
 c.translate(n/2,n/2);c.scale(n/1024,n/1024)
 const pt=(r:number,a:number)=>[sin(a)*r,-cos(a)*r]
 const hue='#a9ffff',cool='#20c8db',warm='#ffc167',light='#fff2ae',white='#f5ffeb',dark='#0b2138'
 c.lineJoin='round';c.lineCap='round'
 function pen(col:string,w:number,bloom=0){
    c.lineWidth=w;c.strokeStyle=col;c.shadowBlur=bloom*n/1024;c.shadowColor=col
 }
 function arc(r:number,w:number,col:string,a=0,l=TAU,bloom=0,x=0,y=0){
    pen(col,w,bloom);c.beginPath();c.arc(x,y,r,a-PI*.5,a+l-PI*.5);c.stroke()
 }
 function stroke(pts:number[][],w:number,col:string,halo=0,fill:string|null=null){
   pen(col,w,halo);c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))c.lineTo(p[0],p[1])
   if(fill){c.fillStyle=fill;c.fill()}
   c.stroke()
 }
 function many(k:number,cb:(i:number)=>void,shift=0){
  c.save();c.rotate(shift);for(let j=0;j<k;j++){cb(j);c.rotate(TAU/k)}c.restore()
 }
 function radial(r0:number,r1:number,w:number,col:string,a=0,glow=0){stroke([pt(r0,a),pt(r1,a)],w,col,glow)}
 function rhombus(y:number,w:number,h:number,col:string,fill:string,pen=2){
   stroke([[0,y-h],[w,y],[0,y+h],[-w,y],[0,y-h]],pen,col,4,fill)
 }
 function label(text:string,x:number,y:number,size:number,col:string){
   c.font='bold '+size+'px "KaiTi","STKaiti","SimSun","Microsoft YaHei",serif'
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.shadowColor=warm;c.shadowBlur=10
   c.fillText(text,x,y+size*.04)
 }
 let grad=c.createRadialGradient(0,0,1,0,0,509)
 const ground=['#58e9fc','#115a79','#173952','#09263b','#185069']
 for(let j=0;j<5;j++)grad.addColorStop([0,.25,.58,.86,1][j],ground[j])
 c.fillStyle=grad;c.fillRect(-512,-512,1024,1024)
 const rim=(r:number,w:number,t:string,b=0)=>arc(r,w,t,0,TAU,b)
 for(let [r,w,col,glow] of [[503,16,'#987245'],[501,7,light,8],[492,3,white],[477,1.8,warm],[464,3.2,warm],[457,1,hue],[392,3,light,5],[383,5,warm],[376,1.8,white],[365,2.8,cool],[349,1.4,hue],[339,1.8,warm],[330,4,light,7],[321,1.6,hue],[260,2.5,cool],[252,1.5,hue],[239,3.8,light,9],[233,1.3,warm],[193,2,cool],[187,1.2,hue],[136,1.3,hue],[104,1.3,warm],[90,3,light],[82,2,hue]] as const)rim(r,w,col,glow)
 many(192,j=>radial(j%8===0?463:475,490,j%8?1.6:4.4,j%4?warm:hue))
 many(120,j=>radial(j%5===0?345:351,363,j%5?1.6:3,j%2?hue:light))
 many(24,j=>{
    radial(393,463,2.5,warm,-PI/24)
    const s=TAU/24
    arc(449,1.45,light,-s*.36,s*.72)
    arc(402,1.2,cool,-s*.34,s*.68)
    if(j%2===0)label('子丑寅卯辰巳午未申酉戌亥'[j/2],0,-425,40,light)
    else{
      rhombus(-427,18,24,warm,dark,2.5);rhombus(-427,6,13,hue,cool)
      for(let i of both)stroke([[i*17,-405],[i*28,-419],[i*28,-435],[i*20,-442]],2.8,light)
    }
 })
 many(10,j=>{
    let a=TAU/10
    arc(297,26,'#133f50',-a*.34,a*.68)
    label('甲乙丙丁戊己庚辛壬癸'[j],0,-293,33,hue)
    radial(264,319,1.4,cool,a*.5)
    arc(315,2.6,light,-a*.39,a*.78,4)
    for(let s of both)stroke([[s*24,-292],[s*33,-287],[s*51,-287],[s*68,-299],[s*58,-302],[s*53,-299]],2.5,light)
 },PI/10)
 many(8,j=>{
    for(let k=0;k<3;k++){
      const y=-224+k*10
      if(([7,3,5,1,0,4,2,6][j]>>k)&1)stroke([[-37,y],[37,y]],5.8,light,5)
      else for(let s of both)stroke([[6*s,y],[37*s,y]],5.8,light,5)
    }
 },PI/8)
 for(let r of [236,173,142,110]){
   many(2,i=>{const sign=r===236?cool:r===173?warm:hue
     stroke(step(4,t=>pt(r,t*TAU+i*PI/4)),r===173?3:1.55,sign,r===173?9:0)
   },0)
 }
 many(8,j=>{
    const a=TAU/8
    stroke([[0,-187],[16,-115],[0,-82],[-16,-115],[0,-187]],2.4,hue,5)
    radial(109,157,2.2,light)
    rhombus(-174,5,12,light,white)
    for(let s of both){
      stroke([[0,-247],[s*9,-254],[s*38,-250],[s*50,-239],[s*83,-232],[s*88,-225]],2.6,light,3)
      stroke([[s*5,-146],[s*23,-158],[s*41,-148],[s*29,-140]],1.77,light)
    }
    radial(256,332,2.8,warm,a*.5)
 })
 many(48,j=>radial(75,88,1.66,j%3?light:hue))
 many(4,i=>{
   stroke([[0,-74],[14,-27],[28,-13],[0,0],[-28,-13],[-14,-27],[0,-74]],3.2,light,12,'#c2fbf7')
 })
 rhombus(0,26,26,light,dark,3.8)
 rhombus(0,13,13,hue,white,2.4)
 const map=new T.CanvasTexture(el);map.anisotropy=max(1,min(8,renderer.capabilities.getMaxAnisotropy()))
 return map
}
export function floorMagic(g:T.Group,x:number,y:number,z:number,R:number,kind=0){
 const mat=new T.ShaderMaterial({
   uniforms:{...env,mask:sigilMap,k:{value:kind}},
   vertexShader:`varying vec2 p;varying vec3 wp;void main(){
      p=uv*2.-1.;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
   fragmentShader:atmosphere+`varying vec2 p;varying vec3 wp;uniform sampler2D mask;uniform float k;
    void main(){
      float r=length(p),a=atan(p.y,p.x);
      if(r>.99)discard;
      float t=.07*time;
      float u=smoothstep(.49,.504,r)*(1.-smoothstep(.63,.645,r));
      float v=smoothstep(.748,.762,r)*(1.-smoothstep(.895,.903,r));
      float rot=t*(u*.13-v*.15);
      vec2 q=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;
      vec3 c=texture2D(mask,q*.5+.5).rgb;
      float spots=pow(.5+.5*sin(6.*a-r*3.3+1.8*time),8.);
      float rim=exp(-abs(r-.758)*53.)+exp(-abs(r-.495)*51.)+exp(-abs(r-.946)*96.);
      vec3 light=mix(vec3(.04,.65,.81),vec3(.35,.18,1.),step(1.5,k));
      c+=vec3(.15,.12,.04)*smoothstep(.43,.71,c.r);
      c+=light*(.88*exp(-r*5.4)+.22*rim+.26*spots*rim+.15*exp(-abs(r-.33)*24.));
      c+=vec3(.36,.3,.086)*exp(-abs(r-.96)*94.);
      c+=.065*n2(wp.xz*.116);
      gl_FragColor=vec4(aerial(c,mix(cameraPosition,wp,.42)),1.);
    }`})
 const plane=new T.Mesh(new T.PlaneGeometry(R*2,R*2),mat)
 plane.rotation.x=-PI/2;plane.position.set(x,y,z);g.add(plane)
}
export function auric(g:T.Group,x:number,y:number,z:number,w:number,H:number,style=0,opacity=1){
 const q=new T.Mesh(new T.CylinderGeometry(w*1.13,w,H,80,1,true),new T.ShaderMaterial({
   uniforms:{...env,stage:{value:style},strength:{value:opacity}},
   vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:atmosphere+`
   varying vec2 p;uniform float stage,strength;
   void main(){
     float y=p.y,dx=p.x*6.283;
     float lines=.051+.33*pow(.5+.5*sin(dx*75.+.14*time),19.)+.43*pow(.5+.5*sin(dx*37.+.51*time),92.);
     float v=.2+pow(.5+.5*sin(15.*dx+time*.64),2.);
     float br=(lines*v+.09)*pow(1.-y,1.82)+.36*exp(-y*28.);
     vec3 col=mix(vec3(.12,.88,1.),vec3(1.,.61,.15),step(.5,stage));
     if(stage>1.5)col=vec3(.37,.25,1.);
     gl_FragColor=vec4(col,strength*br);
   }`,
   side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending}))
 q.position.set(x,y+H*.5,z)
 q.renderOrder=2;g.add(q)
}

// Draw the entire row of pillars, the twelve hour marks and the central
// column as a single camera-facing light field. Never allocate per-frame.
type Pulse={x:number,y:number,z:number,r:number,h:number,c:number,power:number}
const pending=new WeakMap<T.Group,Pulse[]>()
export function auroraPin(g:T.Group,x:number,y:number,z:number,r:number,h:number,c=crystal,power=1){
 let points=pending.get(g)
 if(!points)pending.set(g,points=[])
 points.push({x,y,z,r,h,c,power})
}
export function lightColumns(group:T.Group){
 const points=pending.get(group)
 if(!points)return
 const p:number[]=[],st:number[]=[],dye:number[]=[],idx:number[]=[]
 for(const {x,y,z,r,h,c,power} of points){
   const a=p.length/3
   for(const i of [0,1,2,3]){
     p.push(x,y+h/2,z)
     st.push(i%2,Math.floor(i/2),r,h)
     dye.push((c>>16)*power/255,(c>>8&255)*power/255,(c&255)*power/255)
   }
   idx.push(a,a+1,a+2,a+2,a+1,a+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('beam',new T.Float32BufferAttribute(st,4))
 geo.setAttribute('tint',new T.Float32BufferAttribute(dye,3))
 geo.setIndex(idx)
 geo.computeBoundingSphere()
 geo.boundingSphere!.radius+=Math.max(...points.map(o=>Math.hypot(o.r,o.h)))
 const q=new T.Mesh(geo,new T.ShaderMaterial({
  vertexShader:`attribute vec4 beam;attribute vec3 tint;varying vec3 light;varying vec2 t;
    void main(){
      light=tint;t=beam.xy;
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xy+=(t-.5)*beam.zw*vec2(2.,1.)*length(modelMatrix[0].xyz);
      gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 t;varying vec3 light;void main(){
    float r=abs(t.x-.5),h=t.y;
    float br=(.47*exp(-r*9.)+.51*exp(-r*55.)+.81*exp(-r*277.))*(1.-smoothstep(.1,1.,h));
    gl_FragColor=vec4(light*br,smoothstep(0.,.035,h));}`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }))
 q.renderOrder=2;group.add(q)
 pending.delete(group)
}
