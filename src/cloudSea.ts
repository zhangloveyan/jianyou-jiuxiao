import * as T from 'three'
import {V,env,rng,clamp,smooth} from './forms'

// A periodic density field, shared by the sun and camera rays. A small, smooth
// FBM volume means the march costs one trilinear fetch per octave group.
function field(){
 const n=88,data=new Uint8Array(n*n*n),values=new Float32Array(data.length)
 const rand=rng(143)
 for(const d of [5,10,20,40,80]){
    const lattice=Float32Array.from({length:d*d*d},rand)
    const coords=Array.from({length:n},(_,i)=>{
       const u=i*d/n,k=Math.floor(u),t=u-k
       return [k,(k+1)%d,t*t*(3-2*t)]
    })
    const amp=Math.pow(5/d,.72)
    for(let z=0;z<n;z++)for(let y=0;y<n;y++){
       const [j,l,b]=coords[y],[k,m,c]=coords[z]
       const s=(j+k*d)*d,t=(l+k*d)*d,u=(j+m*d)*d,v=(l+m*d)*d
       const tap=(x:number)=>(1-c)*((1-b)*lattice[x+s]+b*lattice[x+t])+c*((1-b)*lattice[x+u]+b*lattice[x+v])
       for(let x=0;x<n;x++){
          const [i,h,a]=coords[x]
          values[x+n*(y+n*z)]+=(tap(i)*(1-a)+tap(h)*a-.5)*amp
       }
    }
 }
 for(let i=0;i<data.length;i++)data[i]=clamp(.5+values[i]*.65)*255
 const tex=new T.Data3DTexture(data,n,n,n)
 tex.format=T.RedFormat;tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

export function cloudSea(scene:T.Scene){
 const low=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const u={...env,volume:{value:field()},origin:{value:V()},basis:{value:new T.Matrix3()},
   angle:{value:new T.Vector2()},samples:{value:28},gain:{value:1}}
 const vertexShader='varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const march=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:u,vertexShader,
   fragmentShader:`
    precision highp sampler3D;
    uniform sampler3D volume;
    uniform float time,night,rain,sunset,gain,samples;
    uniform mat3 basis;
    uniform vec3 origin;
    uniform vec2 angle;
    varying vec2 tc;
    float cloud(vec3 p){
       // A local bank over the river; two higher shoulders frame the crags.
       vec3 q=(p-vec3(-94.,176.,258.))/vec3(225.,72.,139.);
       float body=1.-dot(q,q);
       q=(p-vec3(-322.,191.,75.))/vec3(172.,83.,279.);
       body=max(body,1.-dot(q,q));
       q=(p-vec3(324.,163.,149.))/vec3(153.,70.,204.);
       body=max(body,1.-dot(q,q));
       q=(p-vec3(-79.,171.,61.))/vec3(132.,55.,96.);
       body=max(body,.74-dot(q,q));
       if(body<-.27)return 0.;
       vec3 a=(p-vec3(1.33*time,.17*time,.37*time))*.0048;
       float f=texture(volume,a).r+.32*texture(volume,a*2.97+vec3(.26,-time*.003,0.)).r;
       return smoothstep(.07,.77,body*.81+f*1.98-1.54);
    }
    void main(){
      vec3 ray=normalize(basis*vec3((tc*2.-1.)*angle,-1.));
      vec3 a=(vec3(-492.,76.,-224.)-origin)/ray,b=(vec3(491.,294.,421.)-origin)/ray;
      vec3 lo=min(a,b),hi=max(a,b);
      float start=max(6.5,max(lo.x,max(lo.y,lo.z)));
      float end=min(1300.,min(hi.x,min(hi.y,hi.z)));
      if(end<start)discard;
      float stepSize=clamp((end-start)/samples,1.3,15.);
      float jitter=.5+.032*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
      float nearCloud=1400.,depth=0.,opacity=0.,d=start+stepSize*jitter;
      vec3 sunDir=normalize(vec3(-.54,.77,-.37));
      vec3 color=vec3(0.);
      for(int i=0;i<46;i++){
         if(d>=end||opacity>.982||float(i)>samples+6.)break;
         vec3 p=origin+d*ray;
         float rho=cloud(p);
         if(rho>.014){
            if(rho>.081)nearCloud=min(nearCloud,d);
            float shadow=cloud(p+sunDir*18.);
            float sheen=clamp((rho-shadow)*.84+.36+.4*smoothstep(138.,244.,p.y),.0,1.);
            vec3 lit=mix(vec3(.371,.487,.702),vec3(1.01,.998,.993),sheen);
            lit+=vec3(1.,.72,.48)*pow(max(dot(ray,sunDir),0.),5.)*.17;
            float w=(1.-opacity)*(1.-exp(-stepSize*.098*rho));
            color+=lit*w;opacity+=w;depth+=w*d;
         }
         d+=stepSize;
      }
      if(opacity<.002)discard;
      color=color/opacity*mix(vec3(1.),vec3(1.,.76,.646),sunset);
      color*=mix(vec3(1.),vec3(.225,.298,.428),night)*(1.-rain*.43);
      gl_FragDepth=min(.999,min(depth/opacity,nearCloud+7.)/1400.);
      gl_FragColor=vec4(color,opacity*gain);
    }`
 }))
 march.frustumCulled=false
 const full=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{clouds:{value:low.texture},ranges:{value:low.depthTexture},angle:u.angle},
   vertexShader,transparent:true,depthWrite:false,
   fragmentShader:`
    varying vec2 tc;
    uniform vec2 angle;
    uniform sampler2D clouds,ranges;
    uniform mat4 projectionMatrix;
    void main(){
       vec4 rgba=texture2D(clouds,tc);
       if(rgba.a<.005)discard;
       float d=texture2D(ranges,tc).r*1400./length(vec3((tc*2.-1.)*angle,1.));
       vec4 clip=projectionMatrix*vec4(0.,0.,-max(6.3,d),1.);
       gl_FragDepth=clip.z/clip.w*.5+.5;
       gl_FragColor=rgba;
    }`
 }))
 full.frustumCulled=false;full.renderOrder=5;scene.add(full)
 const px=new T.Vector2()
 let previous=-100
 const eye=V(),rotation=new T.Quaternion()
 return (r:T.WebGLRenderer,cam:T.PerspectiveCamera,quality:number,time:number,idle:boolean)=>{
   u.gain.value=1-smooth(430,813,cam.position.distanceTo(V(-10,182,177)))
   full.visible=u.gain.value>.002
   if(!full.visible)return
   r.getDrawingBufferSize(px)
   const h=Math.round(Math.min([210,304,378][quality],px.y*.54)),w=Math.round(px.x*h/px.y)
   const sizeChanged=low.width!==w||low.height!==h
   if(sizeChanged)low.setSize(w,h)
   cam.updateMatrixWorld()
   u.origin.value.copy(cam.position);u.basis.value.setFromMatrix4(cam.matrixWorld)
   const scale=Math.tan(cam.fov*Math.PI/360)
   if(!sizeChanged&&idle&&time-previous<.127&&cam.position.distanceToSquared(eye)<.001&&1-Math.abs(rotation.dot(cam.quaternion))<.0000001&&Math.abs(u.angle.value.y-scale)<.0002)return
   previous=time;eye.copy(cam.position);rotation.copy(cam.quaternion)
   u.angle.value.set(scale*cam.aspect,scale);u.samples.value=[17,25,34][quality]
   const clear=r.getClearColor(new T.Color()),alpha=r.getClearAlpha()
   r.setClearColor(0xffffff,0);r.setRenderTarget(low);r.render(march,camera)
   r.setRenderTarget(null);r.setClearColor(clear,alpha)
 }
}
