import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {atmosphere,env,shade,V,sin,cos,TAU,Vec} from '../forms'

// Water follows the same environment clock as the pilot. The short rippled
// pools, sheets of falling water, and rising thread use one shader program.
const water=new T.ShaderMaterial({
  uniforms:env,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:`
    varying vec3 wp; varying vec2 st; varying vec3 data;
    attribute vec3 info;uniform float time;
    void main(){
      wp=position;data=info;st=uv;
      if(info.x>0.5){
        float f=sin(st.x*19.+position.y*.16+time*2.8);
        wp.z+=st.y*(.42*f+.52*sin(.17*position.x+time*2.));
        wp.x+=st.y*.45*cos(position.y*.12+time*1.4);
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:atmosphere+shade+`
    varying vec3 wp; varying vec2 st; varying vec3 data;
    void main(){
      vec3 rgb; float alpha;
      float k=data.x;
      if(k<.5){
        vec2 u=wp.xz*vec2(.30,.92),v=wp.xz*.034;
        float rim=smoothstep(.68,1.,length(st));
        vec3 e=normalize(cameraPosition-wp);
        float s=n2(v+time*.046),t=n2(u+3.*s+vec2(time*.29,-time*.65));
        float a=n2(u*2.6-vec2(time*.47,time*.83)+t);
        float glint=smoothstep(.77,.94,a+.14*t-.06);
        float path=abs(s-.45-.12*t);
        float caustic=(1.-smoothstep(0.,.073,path))*.16;
        vec3 n=normalize(vec3((t-.45)*.33,1.,(a-.47)*.37));
        float glare=pow(max(0.,dot(normalize(e+sun),n)),85.);
        float fresnel=pow(1.-abs(e.y),3.);
        rgb=mix(vec3(.033,.312,.39),vec3(.23,.81,.751),.34*s+.38*rim+.24*t+caustic);
        rgb=mix(rgb,vec3(.57,.85,.97),fresnel*.76);
        rgb+=vec3(.99,.93,.71)*(.8*glare+glint*(.165+.28*fresnel));
        rgb+=vec3(.19,.22,.2)*smoothstep(.90,1.,length(st)+.08*t);
        vec2 fallCenter=wp.y>180.?vec2(122.,-51.):vec2(147.,11.);
        vec2 shift=(wp.xz-fallCenter)*vec2(.42,1.);
        float d=length(shift);
        float foam=1.-smoothstep(3.,23.,d+7.*s+3.*t);
        float ring=1.-smoothstep(.035,.126,abs(fract(.31*d-time*.59+.34*s)-.5));
        float ripples=foam*(.3+.65*smoothstep(.37,.69,.63*a+.35*t)+.31*ring);
        if(wp.y<240.)rgb=mix(rgb,vec3(.82,.974,1.),min(ripples,1.));
        float fine=n2(u*vec2(6.,8.)-.92*time*vec2(.11,.74)+.91*t);
        rgb+=vec3(.72,.96,1.)*(.14*(fine-.4)+.39*smoothstep(.88,1.,fine*.75+.29*a));
        rgb+=.082*vec3(.92,1.,.88)*smoothstep(.65,.97,1.-path*1.4)*t;
        rgb*=.7+.3*lightAt(wp+vec3(0.,.45,0.),.9);
        alpha=.95;
      }else{
        float f=st.y,dx=abs(2.*st.x-1.),speed=time*data.z;
        vec2 u=vec2(st.x*data.y,f*(9.+f*5.)-speed*1.27);
        float p=n2(vec2(u.x*.28,st.y*2.5-speed*.26));
        u.x+=1.84*(p-.46)*f+.53*sin(u.y*1.32+wp.x*.14)*f;
        float a=n2(u*vec2(.87,.38)+p);
        float b=n2(u*vec2(4.6,1.27)+1.7*p+speed*.19);
        float lace=n2(u*vec2(10.7,2.85)+vec2(1.33*a,b));
        float cloud=n2(u*vec2(.4,.83)-vec2(-.25,speed*.32));
        float mist=smoothstep(.64,1.,f);
        float edge=smoothstep(.55,.95,dx);
        float curl=n2(vec2(u.x*.68+2.*cloud,u.y*1.25+p*1.5));
        float white=smoothstep(.23,.87,.21*a+.17*p+.19*b+.19*lace+.18*curl+.14*mist+.12*edge+.16*(1.-smoothstep(.0,.17,f)));
        vec3 deep=mix(vec3(.105,.419,.50),vec3(.38,.656,.72),.68*a+.25*p);
        rgb=mix(deep,vec3(.932,.986,1.014),white);
        rgb=mix(rgb,vec3(.71,.88,.946),.17*mist+.33*cloud);
        rgb+=.052*smoothstep(.75,.9,lace)+.11*mist*cloud+.09*smoothstep(.6,.85,curl);
        rgb=mix(rgb,vec3(.84,.93,.975),.27*f);
        float tear=smoothstep(.18,.62,.33*p+.22*b+.24*cloud+.21*curl+.16*(1.-f));
        alpha=(.56+.39*white)*smoothstep(.0,.22+.18*mist,1.-dx+.37*(cloud-.44)+.14*(b-.5)+(.13+.35*f)*(curl-.55))*mix(.34,1.,tear);
        if(k>1.5&&k<2.5){
          alpha*=.75*(1.-smoothstep(.41,1.,f+.09*b));
          rgb=mix(rgb,vec3(.92,.96,1.),.43);
        }
        if(k>2.5){
          rgb=vec3(.34,.94,1.)+.5*a;
          alpha=(1.-smoothstep(.0,1.,dx))*(.28+.7*white)*sin(3.14159*f);
        }
      }
      rgb*=mix(vec3(1.),vec3(.28,.5,.71),night);
      rgb+=.16*sunset*vec3(1.,.35,.04);
      gl_FragColor=vec4(aerial(rgb,wp),alpha);
    }`
})

// Normalized river channels also used by the rock lips in Garden.
export const cuts=(y:number)=>y>250
  ?[[-.466,-.416],[-.331,.166],[.267,.397]]
  :y>160?[[-.438,-.327],[-.164,.251],[.34,.41]]
  :[[-.467,-.175],[-.091,-.042],[.151,.399]]
export class Springs{
 private sheets:T.BufferGeometry[]=[]
 private mist:T.BufferGeometry[]=[]
 constructor(readonly scene:T.Scene){}
 // One transparent batch per tier and material. Culling and depth sorting
 // still happen independently for the three falls, the lake and each island.
 private submit(parts:T.BufferGeometry[],name:string,order:number){
   if(!parts.length)return
   const geo=parts.length===1?parts[0]:mergeGeometries(parts)
   const mesh=new T.Mesh(geo,order===5?sprayMat:water)
   mesh.name=name;mesh.renderOrder=order
   this.scene.add(mesh)
   parts.length=0
 }
 private surface(name:string,k:number,d:number,speed:number,n:number,m:number,point:(u:number,v:number)=>Vec){
   const geo=new T.PlaneGeometry(1,1,n,m)
   const attrs=geo.attributes,info=[]
   for(let i=0;i<attrs.position.count;i++){
     const u=attrs.uv.getX(i),v=attrs.uv.getY(i)
     const p=point(u,v)
     attrs.position.setXYZ(i,p.x,p.y,p.z);info.push(k,d,speed)
     if(!k)attrs.uv.setXY(i,v*cos(u*TAU),v*sin(u*TAU))
   }
   geo.setAttribute('info',new T.Float32BufferAttribute(info,3))
   if(k)this.sheets.push(geo)
   else this.submit([geo],name,3)
 }
 pool(x:number,y:number,z:number,w:number,d:number){
   this.surface('碧潭',0,0,0,88,1,(u,v)=>V(x+cos(u*TAU)*w*v,y,z+sin(u*TAU)*d*v))
 }
 fall(x:number,y:number,z:number,width:number,drop:number,run:number,drift=0,veil=false){
   const a=veil?[[-.46,.47]]:cuts(y)
   for(let i=0;i<a.length;i++){
     const [lo,hi]=a[i],w=(hi-lo)*width
     const center=(hi+lo)*.5*width
     const sheet=(offset:number,span:number,travel:number,small:boolean,adj=0)=>{
       this.surface(small?'散沫':'云泉',small?2:1,span*.81,(drop>100?2.14:2.76)+.39*sin(offset*.55),Math.max(6,Math.ceil(span*1.46)),28,(u,t)=>{
         const du=(u-.5)*span
         const dx=offset+du
         const flow=travel*(1.02+.036*sin(dx*.63)+.068*cos(dx*.27)+.015*sin(dx*1.38))
         const bend=t*(1-t)*sin(dx*.29)*1.84+.79*t*t*sin(dx*.68)+t*t*(i===0?-width*.078:i===2?width*.059:0)
         const flare=small?.60:.16
         return V(x+dx+du*t*t*flare+drift*t*t*(.93+.12*sin(offset))+.45*sin(dx*2.)*t+bend,
          y+.061+adj-(drop+.49)*t*t-.25*t*cos(dx*.24),
          z+flow*t-.0046*dx*dx+.52*sin(dx*.63)+.31*sin(dx*1.43)+.67*sin(dx*.47+2*t)-1.32)
       })
     }
     sheet(center,w*1.07,run*(1.04+.086*sin(center)),veil)
     if(veil&&w<6)continue
     sheet(center-w*.488,.17*w+1.56,run*1.22,true,.32)
     sheet(center+w*.487,1.93+w*.09,run*.82,true,.13)
     sheet(center+.21*w,.29*w,run*1.29,true,.31)
     if(w>10&&!veil)sheet(center-.17*w,.12*w,run*1.32,true,.26)
     if(!veil){
        this.spray(x+center+drift,y-drop,z+run+3,w*.95+3,Math.min(w*.87+5,19))
        if(w>6)this.spray(x+center+drift,y-drop+2,z+run+7,w*.81+3,Math.min(w*.89+5,20))
     }
   }
   if(!veil)this.spray(x+drift,y-drop,z+run+3,width,23)
   this.submit(this.sheets,veil?'悬泉':'三叠云瀑',4)
   this.submit(this.mist,'落水雾',5)
 }
 spring(x:number,y:number,z:number,h:number,r:number){
    for(let i=0;i<3;i++)this.surface('逆行灵泉',3,i===0?9:3,2.8+i*.1,6,80,(u,v)=>{
      const phi=v*6.8+i*.64,rad=r*(1-.27*v)+u*(i===0?7:2)
      return V(x+rad*cos(phi),y+v*h,z+rad*sin(phi))
    })
    this.submit(this.sheets,'逆行灵泉',4)
 }
 private spray(x:number,y:number,z:number,width:number,h:number){
   const geo=new T.PlaneGeometry(width*1.85,h*1.25)
   this.mist.push(geo.translate(x,y+h*.31,z))
 }
}
const sprayMat=new T.ShaderMaterial({
  uniforms:env,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:atmosphere+`varying vec2 st;
    void main(){
      float a=n2(st*vec2(16.,6.)-time*vec2(.18,.75));
      float b=n2(st*vec2(32.,12.)-time*vec2(-.52,1.1));
      float f=1.-smoothstep(.12,1.,length((st-.5)*2.)+.38*(a-.4));
      gl_FragColor=vec4(mix(vec3(.92,1.,1.),haze,.84*night),f*(.34+.41*b+.32*a));
    }`
})
