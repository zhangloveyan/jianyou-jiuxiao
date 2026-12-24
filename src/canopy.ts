import * as T from 'three'
import {Batch,V,rng,env,TAU,blend,clamp,cos,sin,sqrt,atmosphere,tint,max} from './forms'
const rand=rng(21862)
const leaves:number[]=[],shades:number[]=[],diam:number[]=[]
// Bake a cloud of leaves onto a cut-out. The green channel stores skylight
// and the red channel direct light so that the canopy can change with the day.
function clusters(){
 const n=192,pixels=new Uint8Array(n*n*4)
 const discs:{x:number,y:number,d:number,h:number,r:number}[]=[]
 for(let i=0;i<143;i++){
    const a=TAU*rand(),s=sqrt(rand()),w=.774+.13*sin(5*a)+.09*cos(3*a)+.06*cos(13*a)
    const x=cos(a)*s*w,y=sin(a)*s*w,z=sqrt(max(0,1-x*x-y*y))
    for(let j=0;j<31;j++){
      const u=rand()*TAU,r=.162*sqrt(rand()),dx=r*cos(u),dy=r*sin(u)
      const h=clamp((.3*y-.22*x+.49*z)*.99+dy*1.31-dx*1.3+.43*rand()-.06)
      discs.push({x:(.5+.48*(x+dx))*n,y:(.5-.48*(y+dy))*n,d:z+rand()*.12,h,r:(.003+.022*rand())*n})
    }
 }
 discs.sort((a,b)=>a.d-b.d)
 for(const {x,y,h,r} of discs){
    for(let j=Math.max(Math.floor(y-r),0);j<Math.min(n,y+r);j++)
     for(let i=Math.max(Math.floor(x-r),0);i<Math.min(n,x+r);i++){
       const v=(j-y)/r,u=(i-x)/r
       if(u*u+(v+u*.33)**2*2.66>1)continue
       const k=(j*n+i)*4
       pixels[k]=255*clamp(h-.16*v)
       pixels[k+1]=255*clamp(.57+(.5-j/n)*.68+.23*h)
       pixels[k+3]=255
     }
 }
 const map=new T.DataTexture(pixels,n,n)
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function tuft(x:number,y:number,z:number,r:number,c:number){
 leaves.push(x,y,z);shades.push((c>>16)/255,(c>>8&255)/255,(c&255)/255);diam.push(r)
}
export function tree(b:Batch,x:number,y:number,z:number,s:number,pink=false,detail=false){
 const a=rand()*TAU,off=.32*s*(rand()-.5),p=V(x+off,y+.38*s,z),c=V(x+.14*s*cos(a),y+s*.69,z+.12*s*sin(a))
 b.curve([V(x,y-.19*s,z),p,c],s*.054,0x4a3832,s*.018,5)
 const base=pink?blend(0xe77895,0xffb9ce,rand()):blend(0x135043,0x659136,rand())
 const n=detail?10:6
 for(let i=0;i<n;i++){
   const k=a+i*2.4,v=i/n,d=s*(.06+.34*v)*(.72+rand()*.54)
   const q=V(c.x+d*cos(k),y+s*(.936-.39*v)+s*.12*(rand()-.5),c.z+d*sin(k))
   const r=s*(.253+rand()*.17)
   const elbow=V(q.x*.82+c.x*.18,q.y-.13*s,q.z*.82+c.z*.18)
   if(i%2||detail)b.curve([p.clone().lerp(c,.82*(1-v)),elbow,q],s*.021,0x583c34,s*.004,4)
   const shade=tint(base,1.15-.36*v)
   tuft(q.x,q.y,q.z,r*1.27,shade)
   for(let j=0;j<4;j++){
     const phi=k+j*2.4
     tuft(q.x+.36*r*sin(phi),q.y+r*(rand()-.43)*.214,q.z+.36*r*cos(phi),r*(.45+rand()*.36),tint(shade,.86+rand()*.39))
   }
 }
}

export function gardenTree(b:Batch,x:number,y:number,z:number,s:number,pink=false,detail=false){
 const a=rand()*TAU, lean=(.11+.31*rand())*(pink?.54:1)
 const pt=(k:number,d:number,v:number,r=0)=>V(x+s*(cos(k)*d+r*sin(k)),y+v*s,z+s*(sin(k)*d-r*cos(k)))
 const p=pt(a,.19*lean,.23,-.025),q=pt(a,.78*lean,.52,.04),c=pt(a,.75*lean,.74,.01),top=pt(a,lean,.96)
 b.curve([V(x,y-.19*s,z),p,q,c,top],s*.038,0x483534,s*.0065,5)
 const base=pink?blend(0xca637b,0xf4b1bd,rand()):blend(0x104037,0x56804c,rand())
 const n=detail?9:6, gold=rand()
 for(let i=0;i<n;i++){
   const k=a+i*2.41,v=i/n,d=s*(.05+(.31+.24*rand())*Math.sqrt(v))
   const start=v<.44?c.clone().lerp(top,.68-1.37*v):p.clone().lerp(q,1.53-1.26*v)
   const end=V(top.x+cos(k)*d-lean*v*s*.2,y+s*(.978-(pink?.38:.53)*v+.078*(rand()-.5)),top.z+sin(k)*d)
   const elbow=start.clone().lerp(end,.61);elbow.y-=s*(.046+.07*v)
   const joint=elbow.clone().lerp(end,.68); joint.y-=.039*s
   if(i%2||detail)b.curve(detail?[start,elbow,joint,end]:[start,elbow,end],s*(.009+.009*v),0x4a392f,s*.0035,4)
   const r=s*(.26+.21*rand())*(pink?.96:1)
   const shade=tint(base,1.16-.37*v)
   tuft(end.x,end.y,end.z,r*1.28,shade)
   for(let j=0;j<(detail?9:6);j++){
     const phi=k+j*2.4,ext=r*(.25+.56*rand())
     const t=V(end.x+ext*cos(phi),end.y+r*(rand()-.45)*(pink?.59:.31)-ext*.13,end.z+ext*sin(phi))
     const color=blend(shade,pink?0xffdfdd:0xa3ba62,rand()*(pink?.5:.14+.2*gold))
     tuft(t.x,t.y,t.z,r*(.42+rand()*.54),tint(color,.83+rand()*.34))
     if(j<2&&detail&&s>11)b.curve([elbow,joint.clone().lerp(t,.7),t],s*.008,0x4a392f,s*.0028,3)
   }
 }
}
export function treetops(scene:T.Object3D){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(leaves,3))
 geo.setAttribute('hue',new T.Float32BufferAttribute(shades,3))
 geo.setAttribute('diam',new T.Float32BufferAttribute(diam,1))
 const mat=new T.ShaderMaterial({
   uniforms:{...env,leafMap:{value:clusters()},px:{value:1000}},
   vertexShader:atmosphere+`
   uniform float px;attribute vec3 hue;attribute float diam;
   varying vec3 co;varying float distanceToEye;varying vec2 bias;
   void main(){
     vec4 world=modelMatrix*vec4(position,1.);
     vec4 mv=viewMatrix*world;
     distanceToEye=-mv.z;
     bias=vec2(hue.r>hue.g*1.2?1.38:2.17+.88*sin(position.y*3.),.19*sin(position.x*7.));
     co=aerial(hue*mix(vec3(1.07,1.07,.96),vec3(.18,.3,.47),night)*(1.-rain*.44),world.xyz);
     gl_Position=projectionMatrix*mv;
     float r=diam*px*projectionMatrix[1][1]*.5/max(.1,-mv.z);
     gl_PointSize=clamp(r,1.,213.);
     if(r<.74||mv.z>-.38*diam)gl_Position=vec4(2.,2.,2.,1.);
   }`,
   fragmentShader:`
    uniform sampler2D leafMap;
    varying vec3 co;varying float distanceToEye;varying vec2 bias;
    void main(){
       vec2 p=gl_PointCoord-.5;
       p.y=p.y*bias.x+p.x*bias.y+.18*p.x*p.x;
       if(abs(p.y)>.5)discard;
       vec4 m=texture2D(leafMap,p+.5);
       if(m.a<.315)discard;
       m.rg/=max(.05,m.a);
       float fog=smoothstep(420.,1430.,distanceToEye);
       vec3 c=co*(.28+.45*m.g+.53*m.r);
       c+=vec3(.118,.111,.051)*smoothstep(.65,.98,m.r);
       c+=vec3(.024,.068,.109)*(1.-m.r);
       gl_FragColor=vec4(mix(c,co,.76*fog),1.);
    }`
 })
 const points=new T.Points(geo,mat),size=new T.Vector2()
 points.onBeforeRender=r=>{mat.uniforms.px.value=r.getRenderTarget()?.height??r.getDrawingBufferSize(size).y}
 scene.add(points)
 leaves.length=0;shades.length=0;diam.length=0
}
