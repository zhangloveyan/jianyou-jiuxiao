import * as T from 'three'
import {V,Vec,env,atmosphere,shade,rng,TAU,clamp,mix,cos,sin,max,min,smooth} from './forms'

// Match the outer sea and the lower sky on the same viewing ray. This
// hides the edge of the sea plane at altitude without another sphere pass.
const horizon=`
 vec3 horizon(vec3 d){
   vec2 st=vec2(8.*d.x+6.*d.z,15.*d.y);
   float k=n2(st)*.52+n2(st*2.16)*.28+n2(st*6.7)*.19;
   float light=smoothstep(.26,.68,k);
   vec3 c=mix(haze,vec3(.94,.984,1.),.48+light*.51);
   c=mix(c,mix(haze,vec3(1.,.788,.63),.36+.64*light),sunset);
   c=mix(c,mix(haze,vec3(.22,.31,.47),.66*light),night);
   return mix(c,haze,.68*rain)+flash*vec3(.46,.65,.8);
 }`

export function air(scene:T.Scene, texture:T.Texture){
 texture.wrapS=T.RepeatWrapping
 env.sky.value=texture
 const backdrop=new T.Mesh(new T.SphereGeometry(6400,60,38),new T.ShaderMaterial({
    uniforms:env,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 p;
    void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:atmosphere+horizon+`
    varying vec3 p;
    void main(){
      vec3 d=normalize(p);
      vec2 uv=vec2(fract(.524-atan(d.x,-d.z)/6.283185),.464+.3*asin(d.y));
      vec3 c=textureLod(sky,uv,0.).rgb;
      c=mix(textureLod(sky,vec2(.999-uv.x,uv.y),0.).rgb,c,smoothstep(.0,.02,uv.x));
      vec3 day=mix(vec3(.88,.946,1.),vec3(.081,.435,.846),smoothstep(-.05,.43,d.y));
      float lum=dot(c,vec3(.375,.45,.175));
      c=mix(day,mix(vec3(.89,.914,.995),vec3(1.,.975,.92),smoothstep(.67,1.,lum)),smoothstep(.59,.941,lum)*.66);
      vec3 sunshine=normalize(vec3(-.54,.31,-.91));
      float sunDist=length(d-sunshine);
      c+=vec3(1.,.76,.38)*(.139*exp(-sunDist*6.)+.28*exp(-sunDist*32.)+(1.-smoothstep(.022,.026,sunDist)));
      float rayAngle=atan(d.y-sunshine.y,d.x-sunshine.x);
      float silver=smoothstep(.815,.949,lum);
      float beams=pow(max(0.,.5+.5*sin(rayAngle*15.+.41*sin(rayAngle*39.))),5.);
      float rays=.43*beams+.47*pow(max(0.,cos(rayAngle*11.)),27.);
      c+=vec3(1.,.82,.51)*rays*.22*exp(-9.*sunDist);
      c+=vec3(.086,.014,-.041)*(1.-smoothstep(.018,.24,sunDist));
      c+=vec3(.117,.058,.028)*silver;
      float hazeT=1.-smoothstep(-.25,.012,d.y);
      float upper=smoothstep(-.06,.45,d.y);
      vec3 top=mix(vec3(.86,.947,.986),vec3(.18,.551,.866),upper);
      c=mix(c,haze,hazeT*.75);
      c=mix(c,top,.22*(1.-smoothstep(.52,.93,lum))*smoothstep(.071,.29,sunDist));
      c+=vec3(.035,.011,-.018)*(1.-upper);
      if(sunset>.0){
        vec3 early=mix(vec3(1.,.784,.638),vec3(.39,.547,.789),upper);
        vec3 warm=mix(vec3(1.,.93,.86),vec3(1.,.682,.524),upper);
        vec3 cloud=mix(early,warm,smoothstep(.57,.93,lum)*.9);
        cloud+=vec3(1.,.56,.24)*(.34*exp(-sunDist*4.)+.54*exp(-sunDist*19.)+.78*(1.-smoothstep(.028,.030,sunDist)));
        cloud+=vec3(1.,.59,.32)*rays*.117*exp(-7.*sunDist);
        c=mix(c,mix(cloud,haze,hazeT*.94),sunset);
      }
      if(night>.0){
        float m=length(d-normalize(vec3(-.51,.287,-.91)));
        float gl=exp(-10.*m)+.21*exp(-4.*m);
        vec3 moonlit=mix(vec3(.343,.445,.695),vec3(.026,.075,.223),smoothstep(-.14,.45,d.y));
        vec3 wisps=mix(vec3(.254,.377,.65),vec3(.72,.8,.955),smoothstep(.55,.959,lum));
        moonlit=mix(moonlit,wisps,.42*smoothstep(.562,.948,lum));
        moonlit+=vec3(.32,.461,.58)*gl+vec3(.92,.97,1.)*(1.-smoothstep(.034,.035,m));
        float star=hash(floor(uv*vec2(3800.,1900.)));
        moonlit+=smoothstep(.993,1.,star)*smoothstep(.043,.21,d.y)*vec3(.85,.884,.96);
        c=mix(c,mix(moonlit,haze,hazeT*.92),night);
      }
      c=mix(c,vec3(.23,.34,.47)+c*.16,rain*.87);
      c+=flash*vec3(.46,.65,.8);
      if(d.y<.05&&cameraPosition.y>90.){
        float cover=(1.-smoothstep(-.015,.05,d.y))*smoothstep(90.,270.,cameraPosition.y);
        c=mix(c,horizon(d),cover);
      }
      gl_FragColor=vec4(c,1.);
    }`
 }))
 backdrop.frustumCulled=false;backdrop.renderOrder=-30;scene.add(backdrop)
 const mirror=new T.PerspectiveCamera()
 mirror.layers.enable(2)
 const target=new T.WebGLRenderTarget(896,552)
 const track={value:new T.Vector4()},secret={value:0},quiet={value:0}
 const reflected={value:new T.Matrix4()},strength={value:0}
 const water=new T.Mesh(new T.PlaneGeometry(12000,12000),new T.ShaderMaterial({
  uniforms:{...env,reflected,strength,track,secret,quiet,image:{value:target.texture}},vertexShader:`
   varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:atmosphere+horizon+shade+`
  uniform mat4 reflected;uniform sampler2D image;uniform float strength,secret,quiet;uniform vec4 track;
  varying vec3 p;
  void main(){
    vec3 e=normalize(cameraPosition-p);
    float dist=length(cameraPosition-p);
    if(dist>=3500.&&cameraPosition.y>=270.){
      gl_FragColor=vec4(horizon(-e),1.);
      return;
    }
    vec2 q=p.xz*vec2(.19,.76);
    float h=n2(q+vec2(time*.74,.4*time))-.5;
    float small=n2(3.1*q+vec2(-time*1.22,time*.2))-.5;
    float low=n2(p.xz*.028+.05*time);
    vec2 stroke=p.xz-track.xy;
    float rad=length(stroke);
    float calm=quiet*(1.-smoothstep(3.,19.,rad));
    float pulse=sin(rad*7.-time*5.5)*exp(-rad*.34);
    h=h*(1.-calm*.94)+.1*pulse;small*=1.-calm*.96;
    vec3 n=normalize(vec3(h*.14,1.,h*.25+small*.13+low*.07));
    vec3 ref=reflect(-e,n);
    vec2 uv=vec2(fract(.524-atan(ref.x,-ref.z)/6.283185),.464+.3*asin(ref.y));
    vec3 skyC=texture2D(sky,uv,2.).rgb;
    vec3 body=mix(vec3(.02,.37,.43),vec3(.035,.7,.72),low+.14*h);
    float sheen=pow(1.-clamp(dot(n,e),.0,1.),3.);
    vec3 col=mix(body,skyC,.17+sheen*.75)+.045*small;
    col=mix(col,col*vec3(1.2,.72,.57),sunset);
    col*=mix(vec3(1.),vec3(.13,.26,.4),night);
    if(strength>.0){
      vec4 clip=reflected*vec4(p,1.);
      vec2 uvR=.5+.5*clip.xy/clip.w;
      uvR+=vec2(.021*h,.041*h+.021*small+.004*low)*(1.-.88*calm);
      float fade=1.-smoothstep(.43,.5,max(abs(uvR.x-.5),abs(uvR.y-.5)));
      vec3 land=texture2D(image,uvR).rgb;
      col=mix(col,land*vec3(.79,.974,1.),mix(.25+.59*sheen,.94,calm)*strength*fade);
    }
    float flow=dot(stroke,track.zw);
    float side=abs(dot(stroke,vec2(-track.w,track.z)));
    float ridge=abs(side-.29-max(0.,-flow)*.37+.24*h);
    float wake=smoothstep(-22.,-2.,flow)*(1.-smoothstep(-.8,1.4,flow))*secret;
    col+=vec3(.26,.75,.86)*wake*(exp(-ridge*4.)+.22*exp(-side*.43));
    col+=vec3(.24,.62,.63)*max(0.,pulse)*.27*calm;
    float shine=lightAt(p,.94);
    col*=.69+.31*shine;
    float spec=pow(max(dot(ref,normalize(vec3(-.51,.287,-.91))),.0),180.);
    col+=vec3(1.,.81,.53)*spec*(.45+h*1.27)*shine*(1.-night*.9-rain*.54)+vec3(.65,.94,1.)*smoothstep(.43,.5,h+small*.21)*.29*(1.-night*.8);
    col=mix(col,vec3(.21,.39,.48),rain*.48);
    col=aerial(col,p);
    if(dist>2020.&&cameraPosition.y>90.)col=mix(col,horizon(-e),
      smoothstep(2020.,3500.,dist)*smoothstep(90.,270.,cameraPosition.y));
    gl_FragColor=vec4(col,1.);
  }`
 }))
 water.rotation.x=-Math.PI*.5;scene.add(water)
 const eyeAt=V(),orientation=new T.Quaternion(),direction=V()
 let reflectedAt=-1,lastAspect=0,lastFov=0
 return (renderer:T.WebGLRenderer,eye:T.PerspectiveCamera,quality:number,at:Vec,yaw:number,speed:number,ghost:number,walking=false)=>{
    track.value.set(at.x,at.z,sin(yaw),-cos(yaw))
    secret.value=smooth(4,35,speed)*(1-smooth(1.15,9,at.y))
    quiet.value=Math.max(ghost*(1-smooth(2,34,speed)*.79),(1-smooth(1.4,6.,at.y))*.8*(1-smooth(1,35,speed)))
    strength.value=quality===0&&ghost<.01?0:1-smooth(67,151,eye.position.y)
    if(strength.value<=0)return
    // At rest the water normals still move every frame. Reuse the mirror
    // briefly, except near the waterline, in the story or when the view moves.
    // On foot the reflective surface is well below the deck. Reuse a
    // stationary view longer, and throttle slow translations only.
    if((walking||quality<2&&speed<.3)&&ghost<=0&&at.y>15&&env.time.value-reflectedAt<(walking?(speed<.02?.5:.115):.24)&&
       Math.abs(eye.fov-lastFov)<.02&&eye.aspect===lastAspect&&eyeAt.distanceToSquared(eye.position)<(walking?.045:.007)&&
       1-Math.abs(orientation.dot(eye.quaternion))<.0000001)return
    reflectedAt=env.time.value;lastAspect=eye.aspect;lastFov=eye.fov
    eyeAt.copy(eye.position);orientation.copy(eye.quaternion)
    const dir=eye.getWorldDirection(direction);dir.y*=-1
    mirror.position.copy(eye.position);mirror.position.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(eye.quaternion);mirror.up.y*=-1
    mirror.lookAt(dir.add(mirror.position))
    mirror.projectionMatrix.copy(eye.projectionMatrix)
    mirror.updateMatrixWorld()
    reflected.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    water.visible=false;env.waterPass.value=1
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    env.waterPass.value=0;water.visible=true
 }
}
export const river=(z:number)=>z>0?38*sin(z*.008):(.2*-z+14*sin(z*.012))
export type AirPuff={c:Vec,w:number,h:number,d:number}
export class Clouds{
 cells:AirPuff[]=[]
 view=new T.Group()
 random=rng(277)
 mat=new T.ShaderMaterial({uniforms:env,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 tex;varying float shade,dist;
   void main(){
     vec4 mv=modelViewMatrix*instanceMatrix[3];
     float w=instanceMatrix[0].x;float h=instanceMatrix[1].y;
     mv.xy+=position.xy*vec2(w,h);
     tex=uv;shade=fract((modelMatrix[3].x+instanceMatrix[3].x)*.037);dist=-mv.z/w;
     gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:atmosphere+`
   varying vec2 tex;varying float shade,dist;
   void main(){
     vec2 p=(tex-.5)*2.;
     float t=1.-dot(p,p);
     if(t<.02)discard;
     vec2 q=vec2(shade*40.,0.)+tex*vec2(4.,2.)-vec2(.018,.004)*time;
     float w=n2(q)*.62+.28*n2(q*2.1)+.1*n2(q*5.);
     float f=smoothstep(.0,.95,t+w*1.29-.85)*.71;
     vec3 c=mix(vec3(.6,.747,.889),vec3(1.,.99,.956),smoothstep(.07,.82,tex.y*.61+w*.56));
     c=mix(c,haze,.15+night*.55);
     c*=mix(vec3(1.),vec3(.22,.35,.59),night);
     c*=mix(vec3(1.),vec3(1.17,.83,.72),sunset);
     float fray=.69+.31*n2(16.*q+.2*time);
     float curl=.13*smoothstep(.45,1.,w)*smoothstep(.05,.83,t);
     gl_FragColor=vec4((c+curl)*(1.-rain*.48)+flash,f*fray*smoothstep(.06,.63,dist));
   }`
 })
 plane=new T.PlaneGeometry(1,1)
 constructor(scene:T.Scene){
    scene.add(this.view)
    this.bank(-68,165,260,252,64,125,0)
    this.bank(3,177,55,147,60,98,0)
    this.bank(35,3,25,64,15,12,13)
    this.bank(157,138,34,47,10,18,5)
    this.bank(124,226,-52,43,7,13,4)
    this.bank(-390,141,-226,268,40,187,8);this.bank(-310,255,-758,358,45,125,11)
    this.bank(397,274,-387,440,95,240,10)
    this.bank(810,367,-1020,610,75,158,13)
    this.bank(812,128,98,324,65,582,9)
    for(let j=0;j<14;j++){
      const a=TAU*j/14;this.bank(290+sin(a)*1370,180+this.random()*300,-200+cos(a)*1430,369,67,185,5)
    }
 }
 bank(x:number,y:number,z:number,w:number,h:number,d:number,count:number){
   this.cells.push({c:V(x,y,z),w,h,d})
   if(!count)return
   const patches=new T.InstancedMesh(this.plane,this.mat,count)
   const o=new T.Object3D(),r=this.random
   patches.position.set(x,y,z)
   for(let i=0;i<count;i++){
     o.position.set(w*(2*r()-1),h*(r()*1.4-.65),d*(r()*2-1))
     o.scale.set(w*(.31+r()*.68),h*(1.1+r()),1)
     o.updateMatrix();patches.setMatrixAt(i,o.matrix)
   }
   patches.renderOrder=3;this.view.add(patches)
 }
 inside(p:Vec){
   let opacity=0
   for(const b of this.cells){
     const y=p.y-b.c.y
     if(Math.abs(y)>=b.h||Math.abs(p.x-b.c.x)>=b.w)continue
     opacity=max(opacity,1-((p.x-b.c.x)/b.w)**2-((p.z-b.c.z)/b.d)**2-(y/b.h)**2)
   }
   return clamp(opacity)
 }
}
const fallsMaterial=new T.ShaderMaterial({
 side:T.DoubleSide,transparent:true,uniforms:env,depthWrite:false,
 vertexShader:`
 varying vec2 tex;varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz; tex=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:atmosphere+`
 varying vec2 tex;varying vec3 wp;
 void main(){
    vec2 q=vec2(tex.x*8.+.51*sin(15.*tex.y-time*3.),tex.y*4.-time*2.2+wp.x*.16);
    float f=n2(q)*.54+.28*n2(q*vec2(3.,.76))+.18*n2(q*7.);
    float edges=smoothstep(.0,.156,min(tex.x,1.-tex.x)+.185*(f-.46))*(1.-smoothstep(.86,1.,tex.y+.12*(.5-f)));
    float light=.07+.76*smoothstep(.19,.93,f)+.42*pow(tex.y,5.)+.17*pow(1.-tex.y,20.);
    vec3 c=mix(vec3(.059,.457,.677),vec3(1.,1.,1.),light)*mix(vec3(1.),vec3(.27,.64,.92),night);
    gl_FragColor=vec4(aerial(c,wp),edges*(.43+.63*light));
 }`
})
export function cascade(parent:T.Object3D,start:Vec,end:Vec,w:number,arc:number){
 const n=26,m=14,geo=new T.PlaneGeometry(1,1,m,n),pos=geo.attributes.position,uv=geo.attributes.uv
 for(let j=0;j<=n;j++){
   const s=j/n,k=1-pow(1-s,3)
   for(let i=0;i<=m;i++){
     const f=i/m,d=(f-.5)*w,t=j*(m+1)+i
     const a=arc?sin(s*Math.PI*1.7)*arc:0
     pos.setXYZ(t,mix(start.x,end.x,s)+d*(1+.12*sin(3*s))+a,
       mix(start.y,end.y,arc?s:s*s),mix(start.z,end.z,k)+sin(f*18+s)*w*.092)
     uv.setXY(t,f,s)
   }
 }
 const mesh=new T.Mesh(geo,fallsMaterial);mesh.renderOrder=1;parent.add(mesh)
}

const duskHaze=V(.758,.772,.878),nightHaze=V(.246,.357,.594),rainHaze=V(.26,.39,.5)
export function daylight(t:number,clock:string,rain:number,storyNight=0,calm=false){
 const cycle=t%720
 const night=clock==='night'?1:clock==='flow'?max(storyNight,smooth(212,288,cycle)*(1-smooth(507,645,cycle))):0
 const dusk=clock==='dusk'?1:clock==='flow'?min(1,smooth(42,164,cycle)*(1-smooth(196,276,cycle))+smooth(504,598,cycle)*(1-smooth(608,690,cycle))):0
 env.night.value=night;env.sunset.value=dusk;env.rain.value=rain
 env.sun.value.set(-.72,.87-.53*dusk,.35).normalize()
 env.haze.value.set(.57,.777,.912).lerp(duskHaze,dusk).lerp(nightHaze,night).lerp(rainHaze,rain*.77)
 env.flash.value=calm?0:rain*pow(max(0,cos(.66*t)),62)*.31
}
const pow=Math.pow
