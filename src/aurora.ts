import {gateAt,gateScale} from './realms/layout'
import * as T from 'three'
import {env,V,Vec,rng,TAU,sin,cos,smooth,clamp} from './forms'

// The gold inlay belongs to the stone. Keep the opening clear until the story lights it.
export function threshold(scene:T.Scene){
 dust(scene,gateAt,V(167,145,79).multiplyScalar(gateScale),178,1.75)
 dust(scene,V(-157,91,-13),V(92,16,19),350,1.1)
 dust(scene,V(0,99,642),V(22,7,17),160,.31)
 dust(scene,V(53,342,-199),V(99,13,29),360,.85)
}

function dust(scene:T.Scene,origin:Vec,extent:Vec,count:number,radius:number){
 const r=rng(272),p=[]
 for(let i=0;i<count;i++)p.push(2*r()-1,2*r()-1,2*r()-1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const points=new T.Points(geo,new T.ShaderMaterial({
  uniforms:{...env,extent:{value:extent},radius:{value:radius}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
    uniform vec3 extent;uniform float time,radius;varying float glint;
    void main(){
      vec3 p=position;
      p.y=mod(position.y+time*.156+1.,2.)-1.;
      p.x+=.078*sin(2.*time*p.z+10.*p.y);
      glint=(1.-p.y*p.y)*(.63+.37*sin(4.*time+35.*p.z));
      vec4 v=modelViewMatrix*vec4(p*extent,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(640.*radius/max(1.,-v.z),1.5,48.);
    }`,
   fragmentShader:`varying float glint;void main(){
      vec2 p=abs(2.*gl_PointCoord-1.);
      float r=length(p);
      float bright=pow(max(0.,1.-r),2.)+exp(-r*3.-min(p.x,p.y)*38.);
      gl_FragColor=vec4(1.,.829,.368,bright*glint);
   }`
 }))
 points.position.copy(origin)
 geo.boundingSphere=new T.Sphere(V(),extent.length()*1.16)
 points.renderOrder=6;scene.add(points)
}

export function weather(scene:T.Scene){
 const rand=rng(5216)
 function field(rain:boolean){
    const a=[]
    for(let i=0;i<(rain?1700:220);i++){
      const x=rand(),y=rand(),z=rand()
      a.push(x,y,z,x,y,z)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
    const mat=new T.ShaderMaterial({
      uniforms:{...env,swift:{value:0}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`
      uniform float time,rain,swift;varying float alpha;
      void main(){
        float side=mod(float(gl_VertexID),2.);
        vec3 p=position;
        `+(rain?`
          p.y=fract(p.y-time*.726);
          p.x=fract(p.x+time*.094);
          p=(p-.5)*vec3(48.,34.,48.);
          p+=vec3(.068,-.35,0.)*side;
          vec4 eye=viewMatrix*vec4(cameraPosition+p,1.);
          alpha=rain*.33*(1.-smoothstep(8.,24.,length(p)));
        `:`
          float t=fract(time*1.16+p.z);
          float phi=p.y*6.283185;
          float r=2.+p.x*6.9;
          vec4 eye=vec4(cos(phi)*r,sin(phi)*r,-23.+t*24.+side*(.1+swift*1.94),1.);
          alpha=.14*swift*sin(t*3.14159);
        `)+`
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.75,.96,1.,alpha);}`
    })
    const o=new T.LineSegments(geo,mat);o.frustumCulled=false;o.renderOrder=7;scene.add(o)
    return o
 }
 const shower=field(true),wind=field(false)
 return (v:number)=>{
   shower.visible=env.rain.value>.01
   wind.visible=v>28
   wind.material.uniforms.swift.value=smooth(28,60,v)
 }
}
