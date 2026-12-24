import * as T from 'three'
import {V,Vec,Batch,TAU,sin,cos,clamp,mix,rng,smooth,env,gold,gilt} from './forms'
import {Ritual} from './ritual'

// Three blades have ornamented hilts. The absent fourth one is at the rider's left hand.
const near=[V(1.28,1.06,-.36),V(-2.53,1.2,.46),V(2.75,1.39,.33)]
const replies=[V(.13,1.15,-1.44),V(.25,.91,1.26),V(.66,1.31,2.38)]
const empty=V(-1.28,1.06,-.36)
const axisY=V(0,1,0)
const zAxis=V(0,0,-1)


function blade(ornate:boolean){
 const b=new Batch()
 const silver=0xd3ebef,teal=0x346e7b,green=0x20394e
 for(const s of [-1,1]){
   const tip=V(0,.703,0),foot=V(0,-.324,.023*s),ridge=V(0,.51,.013*s)
   for(const u of [-1,1]){
     const edge=V(.045*u,-.316,0),upper=V(.026*u,.53,0)
     b.face(foot,ridge,upper,edge,u*s>0?0x86a7ba:silver)
     b.face(upper,ridge,tip,tip,silver)
     if(ornate){
        b.rod(edge,upper,.0027,0xbefbff,.0017,4)
        b.rod(upper,tip,.0018,0xddfffa,.001,4)
        b.curve([V(0,-.302,s*.025),V(.027*u,-.232,s*.016),V(0,-.146,s*.024)],.0036,gilt,.0015,4)
        b.rod(V(.004*u,-.306,s*.023),V(0,.34,s*.018),.0029,teal,.0004,4)
     }
   }
   if(ornate){
      b.curve([V(0,-.346,0),V(.06*s,-.322,0),V(.128*s,-.271,0),V(.166*s,-.205,0)],.029,gold,.001)
      b.curve([V(0,-.337,0),V(.096*s,-.335,0),V(.135*s,-.296,0)],.019,green,.003)
      b.curve([V(.024*s,-.41,0),V(.057*s,-.354,0),V(.024*s,-.263,0)],.009,gilt,.004)
   }else b.rod(V(0,-.336,0),V(.131*s,-.276,0),.03,gold,.004,4)
 }
 b.post(0,-.598,0,.019,.254,green,.024,6)
 b.post(0,-.63,0,.006,.055,gilt,.032,6)
 if(ornate){
   b.oval(0,-.34,0,.045,.067,.033,gold,8,6)
   b.oval(0,-.34,0,.025,.04,.041,0x3abab4,8,6)
   for(let j=0;j<5;j++)b.post(0,-.556+j*.048,0,.024,.009,j%2?teal:gilt)
   b.oval(0,-.604,0,.039,.034,.028,gold,8,6)
 }
 return b.mesh(new T.Group()).geometry
}

function swarmGroup(parent:T.Group,count:number,ornate:boolean,ember:{value:number}){
 const geo=blade(ornate)
 const ink=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
 geo.setAttribute('ink',ink)
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{...env,ember},
   vertexShader:`attribute vec4 dye;attribute vec3 ink;varying vec3 col;varying float alpha;
    uniform float night,rain,sunset,ember;
    void main(){
     mat4 frame=modelMatrix*instanceMatrix;
     vec4 p=frame*vec4(position,1.);
     vec3 eye=cameraPosition-p.xyz;
     vec3 n=normalize(mat3(frame)*normal);
     vec3 light=normalize(vec3(-.72,1.,-.19));
     float gloss=pow(abs(dot(n,normalize(normalize(eye)+light))),18.);
     float l=abs(dot(n,light));
     vec3 a=dye.rgb*(vec3(.61,.73,.86)+vec3(.47,.362,.278)*l);
     a+=vec3(1.,.82,.55)*gloss*.38;
     a=mix(a,vec3(.43,.68,.842),ink.z*.34);
     a*=mix(vec3(1.),vec3(.51,.724,.89),night);
     a+=ink.y*vec3(.40,.655,.725)*(position.y>-.315?1.:.52);
     col=mix(a,vec3(a.b*1.29,a.g*.62,a.r*.42)+vec3(.2,.026,0.),ember);
     alpha=ink.x*smoothstep(2.05,3.23,length(eye));
     gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:`varying vec3 col;varying float alpha;
     void main(){gl_FragColor=vec4(col,alpha);}`
 })
 material.forceSinglePass=true
 const mesh=new T.InstancedMesh(geo,material,count)
 mesh.frustumCulled=false;mesh.renderOrder=ornate?10:8
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(mesh)
 return {mesh,ink}
}

// Each flight path curves in depth, so the view remains volumetric when the player orbits.
function field(){
 const rand=rng(9212)
 return Array.from({length:405},(_,i)=>{
    const side=i%2?1:-1,seed=rand()*TAU,close=i<3,mid=i<41
    const rank=Math.floor((i-3)/2),row=(rank%4),u=Math.max(0,rank/200)
    const f=mid?Math.max(0,rank/18):u
    const arc=.47+2.85*Math.sin(.95*Math.PI*f)
    const R=mid?1.83+1.78*f:6+u*39
    const a=mid?.38+f*1.21:.12+u*1.37
    const xx=R*sin(a)+side*.25
    const home=close?near[i]:V(side*xx,.89+R*cos(a)*.91,.49+(mid?1.65*f:6+51*u+row*1.42))
    if(!mid)home.y=4.46+6*u+6.8*sin(u*2.95)+row*.43
    // Compose two staggered streams in depth. Leave a lane around the rider's head.
    const v=mid?f:(rank-19)/181, depth=mid?7+3.5*v:14+v*48+row*1.33
    const line=mid?0:row-.8+.29*sin(seed)
    const fan=mid?V(side*(1.5+v*4.08),3.31-2.78*v*v,-1.38-2.35*v):
      V(side*(.126+v*.711)*depth,1.32+(.329+.094*sin(v*Math.PI)-.18*v+line*.018)*depth,5.35-depth)
    const d=mid?1.69+v*9.06:11.7+v*61+line*2.2
    const escort=V(side*(mid?1.72+2.21*f:3.96+2.94*sin(v*4.9)+8.5*v+.54*line),
      mid?.36+f*2.02:2.42+v*9.29+side*1.63*sin(7*v)+line*.34,-d)
    const wedge=V(side*(mid?1.42+7*v:8.9+v*34.5+line*.84),
      mid?.52+v*.36:.87+v*2.3+line*.39,-d*.77)
    const river=V((mid?1.36:2.12)+sin((mid?0:1.21)+v*(mid?1.21:6.59))*(mid?3:8+v*19)+side*(mid?.42:1.07+line*.73),
      mid?.64+v*1.98:2.49+9.4*v+3.12*sin(8.9*v)+line*.57,-d)
    const at=close?.17+.15*i:mid?.42+.97*f:1.29+1.35*u+row*.15
    return {side,close,mid,home,fan,escort,wedge,river,seed,f,at,arc,dur:mid?.86:.79+rand()*.19,
       scale:close?.84:mid?.74-.13*f:.92+u*.81+rand()*.23}
 })
}
function streaks(parent:T.Group,count:number,ember:{value:number}){
 const geom=new T.InstancedBufferGeometry()
 const p=[],ix=[]
 for(let j=0;j<=11;j++){
   p.push(-1,j/11,0,1,j/11,0)
   const n=j*2
   if(j)ix.push(n-2,n-1,n,n-1,n+1,n)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geom.setIndex(ix);geom.instanceCount=count
 const attr=()=>new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 const tip=attr(),end=attr()
 geom.setAttribute('startA',tip);geom.setAttribute('endA',end)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`
     attribute vec4 startA,endA;
     varying float alpha;varying vec2 st;
     void main(){
        float t=position.y;
        vec3 d=endA.xyz-startA.xyz;
        vec3 p=mix(startA.xyz,endA.xyz,t);
        p.y+=sin(t*3.14159)*length(d)*.047;
        vec4 v=modelViewMatrix*vec4(p,1.);
        vec2 tng=(mat3(modelViewMatrix)*d).xy;
        vec2 side=normalize(vec2(tng.y,-tng.x)+.00001);
        v.xy+=side*position.x*endA.w*(1.-t*.75);
        alpha=startA.w;st=position.xy;
        gl_Position=projectionMatrix*v;
     }`,
   uniforms:{ember},fragmentShader:`uniform float ember;varying float alpha;varying vec2 st;
     void main(){
       float m=max(0.,1.-abs(st.x));
       vec3 c=mix(vec3(.13,.54,.78),vec3(.89,.92,.83),m*m);
       gl_FragColor=vec4(mix(c,c.bgr*vec3(1.4,.59,.39),ember),alpha*m*m*(1.-st.y)*(1.-st.y));
     }`
 })
 mat.forceSinglePass=true
 const obj=new T.Mesh(geom,mat)
 obj.frustumCulled=false;obj.renderOrder=7;parent.add(obj)
 return {tip,end}
}

// One transparent draw for the expanding talisman, all angular detail on the GPU.
function makeSeal(root:T.Group,ember:{value:number}){
 const charge={value:0},age={value:0}
 const mat=new T.ShaderMaterial({
   uniforms:{charge,age,ember},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 xy;void main(){xy=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 xy;uniform float charge,age,ember;
   float line(float d,float k){return 1.-smoothstep(k,k+max(.001,fwidth(d)),abs(d));}
   void main(){
     float r=length(xy),a=atan(xy.y,xy.x)+age*.29;
     float v=line(r-.48,.004)+line(r-.593,.005)+line(r-.784,.004)+line(r-.804,.002);
     float k=mod(a,.785398)-.392699;vec2 p=r*vec2(cos(k),sin(k));
     float mark=line(p.y,.012)*step(.45,p.x)*step(p.x,.91)+line(abs(p.y)+abs(p.x-.83)*.39-.046,.006);
     v+=.61*line(r-.548,.011)*step(.35,cos(a*112.));
     v+=step(.615,r)*step(r,.749)*step(.38,cos(145.*r))*step(abs(k),.19)*step(.042,abs(k+.06*sin(a*8.)));
     v+=line(cos(mod(a-age*.72,1.570796)-.785398)*r-.411,.003);
     vec3 c=mix(vec3(.22,.95,1.),vec3(1.,.32,.05),ember);
     float fog=exp(-abs(r-.59)*13.)*.34;
     gl_FragColor=vec4(mix(c,vec3(1.,.86,.49),clamp(mark+v*.24,0.,1.)),charge*min(1.,v+mark+fog));
   }`})
 mat.forceSinglePass=true
 const m=new T.Mesh(new T.PlaneGeometry(4.62,4.62),mat);root.add(m);m.rotation.x=-Math.PI/2;m.position.y=.027
 return (t:number,alpha:number,calm:boolean)=>{
    age.value=t;charge.value=alpha*(1-smooth(1.53,3.98,t))*(calm?.47:.91)
    m.visible=charge.value>.005;m.scale.setScalar(.35+.65*smooth(0,.99,t))
 }
}
function silkKnot(parent:T.Group){
 const root=new T.Group()
 parent.add(root)
 const b=new Batch(),red=0xb22318
 for(const s of [-1,1]){
   const ps=[]
   for(let i=0;i<=20;i++){
      const a=i*TAU/20
      ps.push(V(s*(.044-.045*cos(a)),.044*sin(a)+.019*(1-cos(a)),.021*sin(a*2)))
   }
   b.curve(ps,.009,red,.006)
 }
 b.oval(0,0,0,.026,.022,.025,0xd24b24,10,6)
 // Only the frayed thread remains. The matching bronze bell stays on her wrist.
 b.mesh(root)
 const ribbons=[-1,1].map(s=>{
    for(let j=0;j<=24;j++){
       const y=-j*.019
       for(let i=0;i<4;i++)b.vertex(.012*i,y,0,i===0?0xfdb572:i===3?0x8c151b:0xe33a23)
       const n=j*4
       if(j)for(let i=0;i<3;i++)b.quad(n+i-4,n+i-3,n+i+1,n+i)
    }
    const m=b.mesh(root);m.frustumCulled=false
    return {a:m.geometry.attributes.position,g:m.geometry,s}
 })
 return (t:number,spell:Ritual)=>{
    const amount=smooth(3.29,4.18,spell.age)*spell.opacity*(1-.52*spell.follow)
    root.visible=amount>.01
    if(!root.visible)return
    root.scale.setScalar(.85*amount)
    root.position.copy(empty);root.position.y+=.18+.025*sin(t*2.)
    root.rotation.y=.3+.44*sin(t*1.26)
    const echo=spell.age-6.03
    root.rotation.z=.08*sin(t*2.4)+(echo>0?.34*sin(echo*19)*Math.exp(-echo*3.4):0)
    for(const {a,g,s} of ribbons){
       for(let j=0;j<=24;j++){
         const f=j/24
         const u=f*(s>0?.78:1)
         const twist=sin(u*9.+s-t*3.1)
         for(let i=0;i<4;i++){
           const d=(i-1.5)*.011*(1-.45*f*f)
           a.setXYZ(j*4+i,s*(.021+u*.09)+d+u*.042*twist-.168*u*u,
             -.46*u+.035*u*cos(t*2.3-u*8.)+d*twist,.26*u*u+.06*u*sin(u*6.-t*2.+s)+d*.57*twist)
         }
       }
       a.needsUpdate=true;g.computeVertexNormals()
    }
 }
}
function shimmer(parent:T.Group){
 const count=48,geo=new T.BufferGeometry(),verts=new T.Float32BufferAttribute(new Float32Array(count*3),3)
 geo.setAttribute('position',verts)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{strength:{value:0}},
    vertexShader:`uniform float strength;varying float m;void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p;
     m=strength*(1.-float(gl_VertexID)/48.);
     gl_PointSize=min(82.,(float(gl_VertexID)==0.?163.:21.*m)/max(.5,-p.z));
    }`,
    fragmentShader:`varying float m;void main(){
     vec2 uv=abs(gl_PointCoord-.5)*2.;float d=length(uv);
     float f=exp(-d*4.)+exp(-min(uv.x,uv.y)*40.-d*4.);
     gl_FragColor=vec4(1.,.818,.39,m*f);
    }`
 })
 const o=new T.Points(geo,mat);o.renderOrder=14;o.frustumCulled=false;parent.add(o)
 return (tip:Vec,spell:Ritual,t:number)=>{
   mat.uniforms.strength.value=spell.raise
   o.visible=spell.raise>.01
   for(let i=0;i<count;i++){
     const r=i/count,a=i*1.777+t*2.1
     verts.setXYZ(i,tip.x-.36*r+cos(a)*r*.23,tip.y+.49*r+.21*r*sin(a*2.),tip.z+.36*r*sin(a))
   }
   verts.needsUpdate=true
 }
}

export function createFormation(scene:T.Scene){
 const root=new T.Group();scene.add(root);root.visible=false
 const slots=field(),ember={value:0},seal=makeSeal(root,ember)
 const main=swarmGroup(root,near.length,true,ember),distant=swarmGroup(root,slots.length-near.length,false,ember)
 const lines=streaks(root,slots.length,ember),knot=silkKnot(root),glow=shimmer(root)
 const unit=new T.Object3D(),p=V(),dir=V(),n=V(),x=V(),q=new T.Quaternion()
 const toClip=new T.Matrix4(),center=V(),target=V()
 function update(spell:Ritual,hero:T.Group,eye:T.PerspectiveCamera,tip:Vec,t:number,fire=false,calm=false){
    ember.value=+fire
    root.visible=spell.present
    if(!root.visible)return
    root.position.copy(hero.position);root.quaternion.copy(hero.quaternion)
    root.updateMatrixWorld()
    eye.updateMatrixWorld()
    toClip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(root.matrixWorld)
    center.set(0,1.07,0).applyMatrix4(toClip)
    glow(root.worldToLocal(tip),spell,t)
    knot(t,spell)
    const w=spell.weights
    const rush=spell.follow,free=1-spell.camera,phase=spell.beat,breath=1-spell.freeze
    const fold=spell.withdrawing, swing=smooth(.74,2.36,phase)*(1-fold)
    seal(phase,spell.opacity,calm)
    const reveal=smooth(1.28,4.09,phase)*(1-smooth(5.06,6.84,phase))*spell.camera
    const reach=1-reveal
    for(let i=0;i<slots.length;i++){
       const s=slots[i],{mid,close,side,seed}=s
       const group=close?main:distant
       const id=close?i:i-near.length
       const a=clamp((phase-s.at)/s.dur)
       const stage=smooth(0,1,a)*(1-smooth(.07+.21*s.f,.98,fold))
       const flash=sin(Math.PI*a)
       const flutter=sin(seed+t*1.68)*breath
       const fade=smooth(0,.37,a)*spell.opacity*(1-.72*fold)
       target.copy(s.fan).lerp(s.escort,rush).multiplyScalar(w[0]).addScaledVector(s.wedge,w[1]).addScaledVector(s.river,w[2])
       if(close){
         target.copy(s.escort);target.z=-.15-.62*i
         target.x=near[i].x*.85;target.y=.58+i*.25
       }
       p.copy(target).lerp(s.home,reveal)
       if(close)p.lerp(replies[i],(1-smooth(1.32,3.1,phase))*spell.camera)
       const rise=mid?1.52:1.72
       const fan=.26+s.f*1.37
       p.x=mix(sin(fan)*side*rise,p.x,stage)+flash*.48*side
       p.z=mix(-cos(fan)*rise,p.z,stage)
       p.y=mix(.035,p.y,stage)+flash*(.78+s.arc*.42)
       p.y+=flutter*(mid?.044:.184)+reach*rush*.16*sin(t*1.69-s.f*8)
       p.x+=(close?.012:.047)*flutter
       const flareZone=mid?.13:.85
       const pitch=clamp((.12+.85*rush+.4*(1-rush)*(w[1]+w[2]))*swing*reach)
       dir.set(side*(.12+s.f*(.61+.96*(1-rush)*reach*w[0]))*stage+.045*flutter,1,-.04)
       dir.normalize().lerp(zAxis,pitch)
       dir.x-=.115*side*rush;dir.y+=.073*rush
       dir.normalize()
       unit.position.copy(p)
       unit.quaternion.setFromUnitVectors(axisY,dir)
       unit.quaternion.multiply(q.setFromAxisAngle(axisY,seed*.341+.21*flutter))
       unit.scale.setScalar(s.scale*(.1+.9*stage)*(close?.95:1))
       unit.updateMatrix();group.mesh.setMatrixAt(id,unit.matrix)
       // Protect the rider's silhouette even if the camera passes through the formation.
       x.copy(p).applyMatrix4(toClip)
       const edge=Math.hypot((x.x-center.x)*eye.aspect,(x.y-center.y)*.71)
       const clear=smooth(.231,.452,edge)
       const alpha=fade*clear*(close?.92:mid?.68:.34+flash*.12)*(1-.47*reveal*free)
       group.ink.setXYZ(id,alpha,.16+flash*(calm?.09:.71)+.19*spell.freeze,flareZone)
       n.copy(p).addScaledVector(dir,-.49*s.scale)
       lines.tip.setXYZW(i,n.x,n.y,n.z,alpha*(close?.57:.79)*(.21+flash+.81*rush+spell.withdrawing*.85))
       const tail=n.addScaledVector(dir,-s.scale*(.47+flash*1.76+rush*2.83))
       tail.y-=.55*flash;tail.x-=.39*side*flash
       lines.end.setXYZW(i,tail.x,tail.y,tail.z,s.scale*(close?.055:.082))
    }
    for(const layer of [main,distant]){
      layer.ink.needsUpdate=true;layer.mesh.instanceMatrix.needsUpdate=true
    }
    lines.tip.needsUpdate=lines.end.needsUpdate=true
 }
 return {root,update}
}
