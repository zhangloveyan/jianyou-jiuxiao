import {atGate} from './realms/layout'
import * as T from 'three'
import {Batch,V,rng,TAU,env,smooth} from './forms'
import type {Journey} from './story'

// Equal-distance samples let the tip and every segment of its wake take the
// same bend. Only the phase, lighting and the rider's position change per frame.
export function swordRiver(scene:T.Scene){
 const paths=[
  new T.CatmullRomCurve3([
   V(400,494,-121),V(512,473,-213),V(633,454,-317),V(762,551,-338),
   V(922,654,-332),V(1102,668,-394),atGate(-62,-71,181),atGate(-43,-47,110),atGate(-15,-27,56),atGate(7,3,-27),atGate(8,11,-94)]),
  new T.CatmullRomCurve3([
   V(386,568,-171),V(327,536,-308),V(377,516,-477),V(529,504,-624),V(761,591,-664),V(958,754,-612),atGate(-118,22,127),atGate(-67,32,79),atGate(19,15,1),atGate(25,19,-100)])
 ]
 const samples=1024,table=new Float32Array(samples*2*4)
 paths.forEach((path,lane)=>{
   const points=path.getSpacedPoints(samples-1)
   points.forEach((p,i)=>p.toArray(table,(lane*samples+i)*4))
 })
 const course=new T.DataTexture(table,samples,2,T.RGBAFormat,T.FloatType)
 course.needsUpdate=true
 const uniforms={course:{value:course},player:{value:V()},phase:{value:0},golden:{value:0},night:env.night}
 const mat=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,uniforms,
   vertexShader:`
    uniform sampler2D course;
    uniform vec3 player;
    uniform float phase,golden,night;
    attribute vec4 dye,flow;
    attribute vec2 offsetXZ;
    varying vec4 wake;
    varying vec3 tone;
    varying vec4 clipPos;
    vec3 sampleArc(float u,int row){
       float f=clamp(u,0.,.99999)*1023.;
       int idx=int(f);
       return mix(texelFetch(course,ivec2(idx,row),0).xyz,texelFetch(course,ivec2(idx+1,row),0).xyz,fract(f));
    }
    void main(){
       float warm=flow.w;
       int row=int(warm);
       float head=fract(phase+flow.x);
       float tail=max(0.,position.y);
       bool streak=dye.a<.01;
       float u=streak?head-flow.y*tail:head;
       vec3 p=sampleArc(u,row);
       vec3 dir=normalize(sampleArc(u+.002,row)-sampleArc(u-.002,row)+vec3(0.,0.,-.0001));
       float spread=.21+.79*smoothstep(.07,.6,u);
       p.xy+=offsetXZ*spread+vec2(.59*cos(u*23.+flow.x*17.),sin(u*31.+flow.x*38.));
       vec3 view=cameraPosition-p;
       float dist=length(view);
       float alpha=smoothstep(.018,.086,u)*(1.-smoothstep(.94,1.,u))*
          smoothstep(30.,89.,dist)*(1.-smoothstep(725.,1370.,dist));
       float fade=mix(1.,golden,warm)*(1.-.24*night);
       wake=vec4(0.,-1.,alpha*fade,0.);
       if(streak){
          float width=(.144+.00241*dist)*(.54+flow.z*.55);
          p+=normalize(cross(dir,view)+vec3(0.,.0001,0.))*width*(1.-tail*.77)*position.x*4.;
          wake=vec4(position.x,tail,alpha*fade*flow.z,step(.92,flow.z));
          tone=mix(vec3(.081,.672,1.),vec3(1.,.54,.095),warm);
       }else{
          vec3 side=normalize(cross(dir,vec3(0.,1.,0.)));
          p+=mat3(side,cross(side,dir),-dir)*position*(1.3+dist*.0017);
          tone=mix(dye.rgb,vec3(1.,.75,.38),warm*.55);
       }
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       vec4 actor=projectionMatrix*viewMatrix*vec4(player,1.);
       vec2 center=actor.xy/max(.01,actor.w);
       vec2 diff=gl_Position.xy-center*gl_Position.w;
       // Protect the silhouette even when a long ribbon crosses it mid-curve.
       clipPos=vec4(diff*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],.61),gl_Position.w,
          clamp(1.09*projectionMatrix[1][1]/max(actor.w,.1),.29,1.));
    }`,
   fragmentShader:`
    varying vec4 wake,clipPos;
    varying vec3 tone;
    void main(){
      float away=length(clipPos.xy)/max(.01,clipPos.z);
      float mask=smoothstep(.56*clipPos.w,1.06*clipPos.w+.064,away);
      float opacity=mask*wake.z;
      vec3 color=tone;
      if(wake.y>=0.){
         float a=abs(wake.x),f=wake.y,tip=1.-smoothstep(.015,.17,f);
         float core=exp(-5.9*a),halo=exp(-3.12*a);
         opacity*=(.91*core+.16*halo+tip*(.54*halo+.51*core))*pow(max(0.,1.-f),.73)*1.46;
         color=mix(tone,vec3(1.,.97,.92),min(1.,.05+core*.79+tip*.73+.19*wake.w));
      }
      gl_FragColor=vec4(color,min(.96,opacity));
    }`
 })
 const rand=rng(4602)
 function lane(n:number,row:number){
    const b=new Batch()
    b.rod(V(0,0,-2.61),V(0,0,.62),.011,0xdaffff,.177,4)
    b.rod(V(0,0,.62),V(0,0,1.21),.122,0x1d393d,.067,5)
    b.rod(V(-.43,0,.66),V(.43,0,.66),.071,0xffbd45,.06,4)
    // Alpha is a tag here, 1 for the sword, 0 for the camera-facing wake.
    for(let i=3;i<b.c.length;i+=4)b.c[i]=255
    for(let k=0;k<=8;k++){
       const j=b.p.length/3
       for(const sign of [-1,1]){b.p.push(sign,k/8,0);b.c.push(0,0,0,0)}
       if(k)b.quad(j-2,j-1,j+1,j)
    }
    const flow=[],offset=[]
    for(let j=0;j<n;j++){
      const a=TAU*rand(),w=.42+1.12*rand(),track=j%4<2?0:j%4===2?1:-1
      offset.push((Math.cos(a)*17+track*14)*w,(Math.sin(a)*11+track*6)*w)
      const leader=j%7===0
      flow.push((j+.75*rand())/n,(.022+rand()*.032)*(leader?1.41:1),
        (leader?1.08:j%8===0?.925:.39+rand()*.45)*(row?.76:1),row)
    }
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
    geo.setAttribute('dye',new T.Uint8BufferAttribute(b.c,4,true))
    geo.setAttribute('flow',new T.InstancedBufferAttribute(new Float32Array(flow),4))
    geo.setAttribute('offsetXZ',new T.InstancedBufferAttribute(new Float32Array(offset),2))
    geo.setIndex(b.i);geo.instanceCount=n
    geo.boundingSphere=new T.Sphere(V(876,640,-545),801)
    const mesh=new T.Mesh(geo,mat)
    mesh.renderOrder=4;scene.add(mesh)
    return mesh
 }
 lane(234,0)
 const gold=lane(66,1)
 return (time:number,hero:T.Group,s?:Journey)=>{
    const age=s?.clock??-1,portal=s?.portal??-1
    uniforms.phase.value=(time/33)%1
    uniforms.player.value.set(0,.93,0).applyQuaternion(hero.quaternion).add(hero.position)
    const goldLevel=Math.max(smooth(0,2,age)*(1-smooth(15.8,17.8,age)),smooth(0,.9,portal)*(1-smooth(4.6,6,portal)))
    uniforms.golden.value=goldLevel
    gold.visible=goldLevel>.001
 }
}
