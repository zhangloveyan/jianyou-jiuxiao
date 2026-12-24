// Match the C2/C3 fitting-room fibre atlas and two longitudinal highlights.
import * as T from 'three';

// Shared, tileable fibre atlas. Columns vary across the lock, rows add
// gentle drift along its length. Mipmaps suppress glitter at flight distance.
function strands(){
  const w=1024,h=256, data=new Uint8Array(w*h*4);
  let state=916;
  const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const n=Float32Array.from({length:w},rnd);
  const noise=(x:number,s=1)=>{
    x=x/s+2*w;
    let i=Math.floor(x);
    return T.MathUtils.lerp(n[(i*s)&1023],n[((i+1)*s)&1023],x-i);
  };
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const y=j*2*Math.PI/h,x=i+.89*Math.cos(y+i*.074)+2.7*Math.sin(2*y+i*.017);
    const k=4*(j*w+i);
    data[k]=255*(.49*noise(x)+.24*noise(x+113,4)+.27*noise(x-192,16));
    data[k+1]=255*(.66*noise(x+48,2)+.34*noise(x+80,8));
    data[k+2]=255*noise(x,32);
    data[k+3]=255;
  }
  const map=new T.DataTexture(data,w,h);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
  map.anisotropy=4;map.needsUpdate=true;return map;
}

export function makeSilk(base:T.Texture,msaa:boolean){
 const uniforms={fiberMap:{value:strands()},dye:{value:base},day:{value:0},
   torso:{value:new T.Matrix4()},sleeveL:{value:new T.Vector3()},sleeveR:{value:new T.Vector3()},
   wristL:{value:new T.Vector3()},wristR:{value:new T.Vector3()}};
 return new T.ShaderMaterial({
   name:'青岚 · 墨青发丝',uniforms,side:T.DoubleSide,alphaToCoverage:msaa,
   defines:msaa?{SMOOTH_COVERAGE:1}:{},
   vertexShader:`
    attribute vec3 along;
    attribute vec4 layer;
    attribute vec2 coord;
    varying vec3 vF,vN,vE;
    varying vec2 uvLock,uvThread;
    varying vec4 info;
    #include <skinning_pars_vertex>
    uniform mat4 torso;
    uniform vec3 sleeveL,sleeveR,wristL,wristR;
    // Project the upper sleeve onto the torso's XY plane. Keep a soft
    // clearance outside its back face as the elbows bank independently.
    float sleeve(vec3 p,vec3 end,vec3 hand,float side){
      vec3 start=vec3(.1328*side,.2563,.0305),d=end-start;
      float u=clamp(dot(p.xy-start.xy,d.xy)/max(dot(d.xy,d.xy),.00001),0.,1.);
      vec3 at=start+d*u;
      float r=distance(p.xy,at.xy);
      // A tilted sleeve projects deeper than its radius. Account for the
      // sloping arm and the rounded edge of the shoulder guard.
      float slope=max(0.,d.z)/max(.08,length(d.xy));
      float depth=.087+.013*u+min(.054,.044*slope*slope);
      float upper=(at.z+depth)*(1.-smoothstep(.057,.128,r));
      // Below the elbow the bracer tapers towards the wrist.
      vec3 lower=hand-end;
      float s=clamp(dot(p.xy-end.xy,lower.xy)/max(dot(lower.xy,lower.xy),.00001),0.,1.);
      vec3 cuff=end+lower*s;
      float width=mix(.083,.043,s);
      float lowerZ=cuff.z+width+min(.038,.17*abs(lower.z));
      return max(upper,lowerZ*(1.-smoothstep(.58*width,1.55*width,length(p.xy-cuff.xy))));
    }
    // All dimensions in metres. The profile is evaluated after skinning,
    // so even the strands between separate guide chains respect the collar.
    vec3 clearCloth(vec3 v){
      if(layer.x==3. || position.y>1.625)return v;
      vec3 p=(v-torso[3].xyz)*mat3(torso);
      if(position.z>0.){
         float coat=.112-.030*smoothstep(.155,.323,p.y)+.052*smoothstep(-.014,.186,-p.y);
         float rear=max(coat,max(sleeve(p,sleeveL,wristL,-1.),sleeve(p,sleeveR,wristR,1.)));
         float need=rear-p.z;
         float pad=max(0.,.016-abs(need));
         p.z+=(max(0.,need)+pad*pad/.064)*(1.-smoothstep(.342,.427,p.y));
      }else{
         // Face-framing wisps stay in front of the neckline on a head turn.
         float front=.071+.060*(1.-smoothstep(.183,.323,p.y));
         p.z-=max(0.,p.z+front)*(1.-smoothstep(.306,.378,p.y));
      }
      return torso[3].xyz+mat3(torso)*p;
    }
    void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      transformed=clearCloth(transformed);
      vec3 dir=along;
      #ifdef USE_SKINNING
        dir=mat3(skinMatrix)*dir;
      #endif
      vF=normalMatrix*dir;
      vN=normalMatrix*objectNormal;
      uvLock=uv;uvThread=coord;info=layer;
      vec4 pos=modelViewMatrix*vec4(transformed,1.);
      vE=-pos.xyz; gl_Position=projectionMatrix*pos;
    }`,
   fragmentShader:`
    varying vec3 vF,vN,vE;
    varying vec2 uvLock,uvThread;
    varying vec4 info;
    uniform sampler2D fiberMap,dye;
    uniform float day;
    void main(){
      float u=uvLock.x,v=uvLock.y;
      vec2 uvw=uvThread;
      uvw.x+=.0014*sin(uvw.y*12.+info.w*17.)+.00054*sin(24.*uvw.y+info.w*22.);
      vec3 grain=texture2D(fiberMap,uvw).rgb;
      float coarse=grain.z-.5, fine=grain.x-.5;
      float opacity=info.z;
      if(info.x>.5 && info.x<2.5){
        float edge=sin(3.1415926*clamp(u,0.,1.));
        float tip=smoothstep(.59,1.,v);
        float weight=info.x>1.5?.50:.79;
        float cover=weight*smoothstep(.0,.76,edge)+1.25*(grain.y-.5)+fine*1.01;
        opacity*=smoothstep(.09,.82,cover-.33*tip)*smoothstep(0.,.09,v)*(1.-smoothstep(.92,1.,v));
      }
      if(info.x>3.5)opacity*=1.-smoothstep(.65,1.,v);
      #ifdef SMOOTH_COVERAGE
       if(opacity<.06)discard;
      #else
       if(opacity<.48)discard;
       opacity=1.;
      #endif
      vec3 n=normalize(vN),e=normalize(vE),f=normalize(vF+vec3(1e-6));
      if(dot(n,e)<0.)n=-n;
      vec3 light=normalize(vec3(-.57,.83,.50)),warm=normalize(vec3(.91,.36,.26));
      float ndl=max(dot(n,light),0.),ndr=max(dot(n,warm),0.);
      float edge=pow(max(0.,1.-max(0.,dot(n,e))),2.65);
      float cap=step(2.5,info.x)*(1.-step(3.5,info.x));
      float shift=coarse*.075+fine*.072;
      float p=dot(f,normalize(e+light))-.26*dot(f,n)-.20+shift;
      float q=dot(f,normalize(e+warm))-.155+shift;
      // Two longitudinal highlights. Soften specular across the crest of
      // the cap, strengthen on the finer ribbons lit from behind.
      float glint=exp(-p*p*34.)*(.46+.54*ndl);
      float second=exp(-q*q*56.)*(.41+.59*ndr);
      vec3 albedo=vec3(.0175,.014,.022);
      if(info.x>2.5 && info.x<3.5){
        vec3 col=texture2D(dye,uvLock).rgb;
        albedo=mix(albedo,col,.64);
      }
      float lum=clamp(1.+fine*1.82+coarse*.49,.45,1.76);
      vec3 color=albedo*(.79+.23*ndl+.19*ndr+.14*n.y)*info.y;
      color+=(glint*vec3(.028,.037,.051)+second*vec3(.032,.023,.018))*(1.-.22*cap);
      vec3 rim=mix(vec3(.049,.091,.149),vec3(.172,.113,.079),smoothstep(-.3,.5,n.x));
      color+=rim*(.039+.154*edge)*smoothstep(-.94,.41,n.y);
      float band=exp(-pow(abs(dot(f,normalize(vec3(-.36,.24,1.)))+.09+shift)*4.8,2.));
      color+=vec3(.011,.017,.027)*band*(.42+.58*ndl);
      color*=lum*(1.+.11*day);
      gl_FragColor=vec4(color,opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 });
}

// Reuse the approved cap's actual geometry and UVs. The UV bitangent
// fixes the highlight direction on the original swept hair surfaces.
export function combed(original:T.BufferGeometry){
 const g=original.clone();g.computeTangents();
 const {position:p,normal:n,tangent:t,uv}=g.attributes;
 const f=[],info=[],coord=[],N=new T.Vector3(),A=new T.Vector3();
 for(let i=0;i<p.count;i++){
   N.fromBufferAttribute(n,i);A.fromBufferAttribute(t,i);
   f.push(...N.cross(A).multiplyScalar(t.getW(i)).normalize().toArray());
   info.push(3,1,1,0);coord.push(uv.getX(i)*.92,uv.getY(i)*.77);
 }
 g.deleteAttribute('tangent');
 g.setAttribute('along',new T.Float32BufferAttribute(f,3));
 g.setAttribute('layer',new T.Float32BufferAttribute(info,4));
 g.setAttribute('coord',new T.Float32BufferAttribute(coord,2));
 return g;
}
