import * as T from 'three'

export const TAU=Math.PI*2
export const {sin,cos,pow,abs,floor,sqrt,min,max,hypot,atan2}=Math
export const clamp=(x:number,a=0,b=1)=>max(a,min(x,b))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const damp=(a:number,b:number,k:number,t:number)=>mix(a,b,1-Math.exp(-k*t))
export const smooth=(a:number,b:number,x:number)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export type Vec=T.Vector3
export function rng(n:number) {return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const table=new Float32Array(65536),r=rng(278)
for(let i=0;i<table.length;i++) table[i]=r()
export function noise(x:number,y:number) {
 const i=floor(x),j=floor(y),t=i+256*j; x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y)
 return mix(mix(table[t&65535],table[(t+1)&65535],x),mix(table[(t+256)&65535],table[(t+257)&65535],x),y)
}
export const tint=(c:number,l:number)=> (min(255,(c>>16)*l)<<16)|(min(255,(c>>8&255)*l)<<8)|min(255,(c&255)*l)
export function blend(a:number,b:number,t:number) {return (mix(a>>16,b>>16,t)<<16)|(mix(a>>8&255,b>>8&255,t)<<8)|mix(a&255,b&255,t)}
export const env={
 waterPass:{value:0},time:{value:0},night:{value:0},sunset:{value:0},flash:{value:0},rain:{value:0},
 sunDepth:{value:null as T.DepthTexture|null},lightVP:{value:new T.Matrix4()},
 rock:{value:null as T.Texture|null},sun:{value:V(.6,.6,-.4).normalize()}, haze:{value:V(.71,.844,.96)}, sky:{value:null as T.Texture|null}
}
export const atmosphere=`
 uniform float waterPass,time,night,sunset,rain,flash;
 uniform vec3 sun,haze;
 uniform sampler2D sky;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 // Shared palette for the masonry, landscape and roofs. The rider keeps her own key light.
 float keySide(vec3 n,float lit){return clamp(.16+dot(n,normalize(vec3(-.76,.78,.37))),0.,1.)*lit;}
 vec3 skyLight(vec3 rgb,vec3 wp,vec3 n,float side,vec3 base){
    float rim=pow(clamp(1.-abs(dot(n,normalize(cameraPosition-wp))),0.,1.),3.);
    float high=smoothstep(237.,421.,wp.y);
    vec3 light=mix(vec3(1.111,1.059,.974),vec3(1.232,1.076,.894),sunset);
    vec3 dark=mix(vec3(.855,.958,1.042),vec3(.752,.897,1.109),sunset);
    vec3 tint=rgb*mix(dark,light,side);
    tint+=mix(vec3(.137,.093,.041),vec3(.265,.143,.049),sunset)*(.25+.75*high)*side*(rim+.12);
    tint+=vec3(.017,.036,.063)*(1.-side)*(1.-.27*high);
    tint=(tint-.39)*1.0656+.39;
    if(night>0.){
      float gold=smoothstep(.15,.58,base.r-base.b)*smoothstep(.39,.85,base.r);
      vec3 cool=rgb*vec3(1.05,1.08,1.086)+vec3(.035,.049,.082);
      cool+=vec3(.26,.42,.65)*rim*(.26+.32*side)+gold*vec3(.093,.085,.044);
      tint=mix(tint,cool,night);
    }
    return tint;
 }
 vec3 softLight(vec3 rgb,vec3 tint,vec3 wp){
    float peak=max(tint.r,max(tint.g,tint.b));
    tint/=1.+.71*max(0.,peak-.901);
    return mix(rgb,tint,smoothstep(2.,33.,length(wp-cameraPosition))*(1.-rain*.63));
 }
 vec3 aerial(vec3 c,vec3 wp){
  vec3 l=wp-cameraPosition;
  float d=length(l);
  float g=pow(max(0.,dot(l/max(0.1,d),sun)),7.);
  vec3 air=mix(haze,vec3(1.,.89,.65),g*.46*(1.-night));
  air+=flash*.28;
  float fog=1.-exp(-pow(d*(.000705+rain*.0005),1.84));
  
          float farHaze=smoothstep(515.,1530.,d);
          fog+=(1.-fog)*.395*farHaze;
          float zenith=smoothstep(100.,480.,wp.y);
          air+=vec3(.07,.055,.016)*zenith*(1.-night);
          vec3 col=mix(c,air,clamp(fog,0.,1.));
          float sunward=clamp(dot(l/max(.1,d),normalize(vec3(-.54,.31,-.91))),0.,1.);
          float glow=(.093*pow(sunward,10.)+.13*pow(sunward,80.))*(1.-night)*(1.-rain)*smoothstep(60.,760.,d);
          return col+vec3(1.,.78,.46)*glow;
 }
`
export const shade=`
 uniform sampler2D sunDepth;
 uniform mat4 lightVP;
 float lightAt(vec3 p, float ndl){
    vec3 a=(lightVP*vec4(p,1.)).xyz*.5+.5;
    if(max(abs(a.x-.5),abs(a.y-.5))>.498)return 1.;
    float bias=.00022+.00062*(1.-max(0.,ndl));
    float s=0.;
    for(int y=-1;y<=1;y++){
     for(int x=-1;x<=1;x++){
       float d=textureLod(sunDepth,a.xy+vec2(float(x),float(y))*.00034,0.).x;
       s+=step(a.z-bias,d);
     }
    }
    return s/9.;
 }`
export function bakeSun(renderer:T.WebGLRenderer, scene:T.Scene){
 const size=3072,half=1460
 const cam=new T.OrthographicCamera(-half,half,half,-half,40,5700)
 const center=V(285,164,-265)
 cam.position.copy(center).addScaledVector(V(-.72,.87,.35).normalize(),2600)
 cam.lookAt(center);cam.updateMatrixWorld()
 const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)})
 const plain=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 return ()=>{
   const hidden=scene.children.filter(o=>o.visible&&(o as T.Mesh).material!==solid)
   for(const o of hidden)o.visible=false
   scene.overrideMaterial=plain
   renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null)
   scene.overrideMaterial=null
   for(const o of hidden)o.visible=true
   env.sunDepth.value=target.depthTexture
   env.lightVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 }
}
export const solid=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:env,
 vertexShader:`
 attribute vec4 dye;
 varying vec3 base,wp,N;varying float isRock;
 void main(){
   base=dye.rgb; isRock=dye.a;
   #ifdef USE_INSTANCING
    wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix*instanceMatrix)*normal);
   #else
    wp=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
   #endif
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:atmosphere+shade+`uniform sampler2D rock;
 varying vec3 base,wp,N;varying float isRock;
 #ifdef RIDER
 uniform vec3 gesture;
 uniform float blessing;
 #endif
 void main(){
   if(waterPass>.5&&wp.y<-.06)discard;
   vec3 norm=normalize(N); vec3 toEye=normalize(cameraPosition-wp);
   if(dot(norm,toEye)<0.)norm=-norm;
   vec3 c=base;
   if (isRock>.5){
     vec3 w=pow(abs(norm),vec3(3.));
     w/=max(.001,w.x+w.y+w.z);
     vec3 h=wp*.014;
     vec3 stone=texture2D(rock,h.zy).rgb*w.x+texture2D(rock,h.xz).rgb*w.y+texture2D(rock,h.xy).rgb*w.z;
     vec3 seam=wp*vec3(.096,.038,.096);
     vec3 vein=texture2D(rock,seam.zy).rgb*w.x+texture2D(rock,seam.xz).rgb*w.y+texture2D(rock,seam.xy).rgb*w.z;
     float patches=n2(wp.xz*.053+.31*stone.gb+wp.yy*.033);
     float turf=smoothstep(.51,.91,norm.y+.54*(patches-.28)+.39*(vein.g-.42))*(1.-smoothstep(.58,.85,base.b));
     c=mix(c,stone*vec3(.72,.85,1.02),.43)*(.77+.57*stone.g)*(.72+.65*vein.g);
     c=mix(c*vec3(.85,.91,1.),c*vec3(1.19,1.08,.92),patches);
     vec3 moss=mix(vec3(.053,.22,.2),vec3(.48,.644,.178),smoothstep(.12,.84,patches*.57+vein.g*.54));
     if(base.b<.70){
       vec2 cut=vec2((wp.x*.54+wp.z*.85)*.085,(wp.y+.22*wp.x-.09*wp.z)*.19);
       float band=n2(cut+1.6*stone.rg+.58*vein.rb);
       float scar=smoothstep(.26,.57,band)*smoothstep(.63,.73,1.-abs(vein.g-.52));
       float growth=smoothstep(.51,.79,.62*patches+.34*stone.g+.24*vein.b+.19*norm.y);
       c*=vec3(.92,.94,.99)*(.83+.22*scar+.18*band);
       c=mix(c,vec3(.12,.26,.217)*(.54+vein.g),growth*.73);
       moss=mix(vec3(.056,.184,.13),vec3(.42,.53,.211),smoothstep(.26,.89,patches*.51+vein.g*.47+.22*stone.r));
       turf*=.51+.49*smoothstep(.12,.53,band);
       norm=normalize(norm+.19*(vein.grb-.5));
     }
     c=mix(c,moss,turf*.91);
     c*=.87+.18*vein.r;
     norm=normalize(norm+.12*(vein.rbg-.5));
     float snow=smoothstep(.71,.87,base.b)*smoothstep(.53,1.,base.r);
     c=mix(c,vec3(.95,.985,1.04)*(.85+.39*stone.g),snow);
   }
   float l=dot(norm,sun);
   float hemi=.5+.5*norm.y;
   vec3 ambient=mix(vec3(.32,.39,.54),vec3(.66,.76,.91),hemi);
   vec3 daylight=ambient+vec3(.82,.665,.392)*max(l,0.);
   daylight=mix(daylight,ambient*vec3(.87,.79,.85)+vec3(.81,.41,.21)*max(l,0.),sunset);
   daylight=mix(daylight,vec3(.16,.26,.47)+vec3(.34,.37,.46)*max(0.,l),night);
   daylight=mix(daylight,daylight*vec3(.58,.69,.83),rain);
   float sunlit=lightAt(wp,l);
   daylight*=mix(vec3(.58,.676,.837),vec3(1.),sunlit);
   float cloudShade=smoothstep(.40,.91,n2((wp.xz+wp.yy*vec2(.5,-.26))*.0038-vec2(time*.005,0.)));
   daylight*=1.-.184*cloudShade*(1.-night);
   float nearViewer=1.-smoothstep(10.,25.,length(cameraPosition-wp));
   daylight=mix(daylight,.78*daylight+vec3(.265,.246,.254)*(1.-.63*night),nearViewer);
   vec3 rgb=c*daylight;
   float gilded=smoothstep(.13,.38,c.r-c.b)*smoothstep(.45,.82,c.r);
   vec3 h=normalize(sun+toEye);
   rgb+=vec3(1.,.86,.59)*pow(max(0.,dot(h,norm)),26.)*sunlit*(.09+.6*gilded)*(1.-.48*night);
   float rim=pow(1.-abs(dot(norm,toEye)),4.)*max(.0,l+.2);
   rgb+=rim*vec3(.28,.21,.136)*(1.-night*.65);
   #ifdef RIDER
   float porcelain=smoothstep(.48,.68,c.b)*smoothstep(.74,.9,c.r);
   rgb+=vec3(1.,.58,.22)*gilded*(night*.35+sunset*.14);
   rgb=mix(rgb,c*vec3(.93,.88,.87)*(.92+.09*norm.y+.05*l),porcelain*night*.82);
   if(waterPass>.5)rgb=rgb*1.14+vec3(.096,.056,.018);
   #else
   rgb+=vec3(1.,.58,.22)*gilded*(night*.9+sunset*.18);
   #endif
   if(c.g>.775&&c.r<.55&&c.b>.72)rgb+=vec3(.047,.34,.39)*(.7+.36*sin(time*2.+wp.x));
   if(isRock<.5){
     float grain=texture2D(rock,(wp.xy+vec2(wp.z*.7,wp.z))*.116).g;
     float tile=step(c.r,c.b*.64)*step(c.b,.57);
     float blueGlaze=pow(max(0.,dot(h,norm)),12.)*sunlit*tile;
     rgb*=1.+(grain-.47)*(.135+.25*tile);
     rgb+=vec3(.08,.16,.229)*blueGlaze;
   }
   rgb=rgb/(1.+.58*max(vec3(0.),rgb-.857));
   rgb+=flash*vec3(.27,.34,.48);
   #ifdef RIDER
   // A narrow rim separates dark hair from the distant sky. The fingertip light travels with the wrist.
   vec3 delta=gesture-wp;
   float bounce=blessing*max(.17,dot(norm,normalize(delta)))/(1.+24.*dot(delta,delta));
   float edge=pow(clamp(1.-dot(norm,toEye),0.,1.),3.);
   float hair=1.-smoothstep(.135,.275,max(c.r,c.g));
   float key=clamp(dot(norm,normalize(vec3(.58,.55,-.6)))*.65+.5,0.,1.);
   rgb=rgb/(1.+.135*max(vec3(0.),rgb-.56));
   rgb+=edge*mix(vec3(.072,.155,.237),vec3(.425,.289,.178),key)*(.6+.37*hair+.49*blessing);
   rgb+=vec3(.403,.296,.145)*bounce;
   rgb+=vec3(.054,.042,.081)*hair*pow(max(0.,1.-abs(norm.y-.38)),7.);
   #else
   rgb=softLight(rgb,skyLight(rgb,wp,norm,keySide(norm,sunlit),base),wp);
   #endif
   gl_FragColor=vec4(aerial(rgb,wp),1.);
 }`
})
// Batch static forms by island or building group. Values are authored in display space.
export class Batch {
 rock=false;p:number[]=[];c:number[]=[];i:number[]=[]
 vertex(x:number,y:number,z:number,color:number){
    const id=this.p.length/3
    this.p.push(x,y,z);this.c.push(color>>16,color>>8&255,color&255,this.rock?255:0);return id
 }
 point(v:Vec,c:number){return this.vertex(v.x,v.y,v.z,c)}
 quad(a:number,b:number,c:number,d:number){this.i.push(a,b,d,b,c,d)}
 face(a:Vec,b:Vec,c:Vec,d:Vec,co:number){
    this.quad(this.point(a,co),this.point(b,co),this.point(c,co),this.point(d,co))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
    const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,j=z-d/2,k=z+d/2
    this.face(V(a,v,k),V(b,v,k),V(b,v,j),V(a,v,j),c)
    this.face(V(a,u,k),V(a,u,j),V(b,u,j),V(b,u,k),c)
    this.face(V(a,u,k),V(b,u,k),V(b,v,k),V(a,v,k),c)
    this.face(V(a,u,j),V(a,u,k),V(a,v,k),V(a,v,j),c)
    this.face(V(b,u,j),V(a,u,j),V(a,v,j),V(b,v,j),c)
    this.face(V(b,u,k),V(b,u,j),V(b,v,j),V(b,v,k),c)
 }
 // Points around a surface along Y. Horizontal section radius can vary independently.
 ring(x:number,y:number,z:number,rx:number,rz:number,n:number,c:number,offset=0){
   const id=this.p.length/3
   for(let i=0;i<n;i++){const a=offset+i*TAU/n;this.vertex(x+rx*cos(a),y,z+rz*sin(a),c)}
   return id
 }
 connect(lo:number,hi:number,n:number){
   for(let j=0;j<n;j++){const k=(j+1)%n;this.quad(lo+j,hi+j,hi+k,lo+k)}
 }
 post(x:number,y:number,z:number,r:number,h:number,c:number,rt=r,n=8,offset=0){
   const a=this.ring(x,y,z,r,r,n,c,offset),b=this.ring(x,y+h,z,rt,rt,n,c,offset)
   this.connect(a,b,n)
   for(let i=1;i<n-1;i++)this.i.push(a,a+i,a+i+1,b,b+i+1,b+i)
 }
 rod(a:Vec,b:Vec,r:number,c:number,r2=r,n=6){
    const axis=b.clone().sub(a).normalize(),s=axis.clone().cross(abs(axis.y)>.9?V(0,0,1):V(0,1,0)).normalize()
    const t=s.clone().cross(axis),lo=this.p.length/3
    for(let k=0;k<2;k++) for(let j=0;j<n;j++){
     const u=j*TAU/n,q=k?r2:r
     const v=(k?b:a).clone().addScaledVector(s,cos(u)*q).addScaledVector(t,sin(u)*q)
     this.point(v,c)
    }
    this.connect(lo,lo+n,n)
 }
 curve(path:Vec[],r:number,c:number,r2=r,n=6){
   for(let j=1;j<path.length;j++)this.rod(path[j-1],path[j],mix(r,r2,(j-1)/(path.length-1)),c,mix(r,r2,j/(path.length-1)),n)
 }
 oval(x:number,y:number,z:number,rx:number,ry:number,rz:number,c:number,n=12,rows=8){
   let last=0
   for(let j=0;j<=rows;j++){
     const a=(j/rows-.5)*Math.PI, rr=max(.0001,cos(a))
     const id=this.ring(x,y+ry*sin(a),z,rx*rr,rz*rr,n,c)
     if(j)this.connect(last,id,n);last=id
   }
 }
 mesh(parent:T.Object3D,material:T.Material=solid){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('dye',new T.Uint8BufferAttribute(this.c,4,true))
    geo.setIndex(this.i);geo.computeVertexNormals();geo.computeBoundingSphere()
    const m=new T.Mesh(geo,material);parent.add(m)
    this.p=[];this.c=[];this.i=[];return m
 }
}
export function group(parent:T.Object3D,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
export const pearl=0xffefd2, jade=0x478c89, ivory=0xf4f1dd, gold=0xf2b858, gilt=0xffde8c, blue=0x294b62, bronze=0x915234
