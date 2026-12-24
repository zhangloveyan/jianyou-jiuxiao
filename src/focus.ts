import * as T from 'three'
import {clamp} from './forms'

// Keep world depth when softening the background. Stone arches can still hide the swords.
export function portraitPass(){
 const frame=new T.WebGLRenderTarget(1,1,{
   depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
   minFilter:T.LinearFilter, magFilter:T.LinearFilter
 })
 const u={skyImage:{value:frame.texture},depthImage:{value:frame.depthTexture},
    size:{value:new T.Vector2()},strength:{value:0},aperture:{value:0}}
 const screen=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
  vertexShader:`varying vec2 v;
    void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D skyImage,depthImage;
   uniform float strength,aperture;uniform vec2 size;
   void main(){
     float z=texture2D(depthImage,v).r;
     gl_FragDepth=z;
     float f=smoothstep(.967,.999,z);
     vec3 orig=texture2D(skyImage,v).rgb;
     vec3 col=orig;
     float rad=strength*f*aperture;
     vec2 d=vec2(1.,0.);
     for(int i=0;i<18;i++){
       d=mat2(-.73737,.67549,-.67549,-.73737)*d;
       vec2 offset=d*sqrt((float(i)+.5)/18.)*rad*vec2(size.y/size.x,1.);
       col+=texture2D(skyImage,clamp(v+offset,0.,1.)).rgb;
     }
     col/=19.;
     float l=dot(col,vec3(.2126,.7152,.0722));
     vec3 grade=mix(col,vec3(l),.19);
     grade=grade*vec3(.748,.798,.863)+vec3(.018,.05,.084);
     grade+=.08*smoothstep(.78,.99,l)*vec3(1.,.74,.54);
     vec2 pt=(v-.5)*vec2(1.14,1.21);
     grade*=1.-.34*smoothstep(.099,.59,dot(pt,pt));
     float grain=fract(sin(dot(gl_FragCoord.xy,vec2(17.513,61.799)))*17414.99);
     gl_FragColor=vec4(mix(orig,grade+.008*(grain-.5),strength),1.);
   }`
 }))
 quad.frustumCulled=false;screen.add(quad)
 return function render(renderer:T.WebGLRenderer,scene:T.Scene,eye:T.PerspectiveCamera,weight:number,subject:T.Group,swarm:T.Group){
    if(weight<=.002){renderer.render(scene,eye);return}
    const size=renderer.getDrawingBufferSize(u.size.value)
    const scale=Math.min(1,1070/size.y)
    const w=Math.round(size.x*scale),h=Math.round(size.y*scale)
    if(frame.width!==w||frame.height!==h)frame.setSize(w,h)
    u.strength.value=weight;u.aperture.value=.0035+.004*clamp((54-eye.fov)/17)
    const was=swarm.visible,auto=renderer.autoClear,mask=eye.layers.mask
    const mark=(obj:T.Object3D)=>obj.layers.enable(1)
    if(!subject.layers.isEnabled(1))subject.traverse(mark)
    if(!swarm.layers.isEnabled(1))swarm.traverse(mark)
    subject.visible=swarm.visible=false
    renderer.setRenderTarget(frame);renderer.render(scene,eye);renderer.setRenderTarget(null)
    subject.visible=true;swarm.visible=was
    const calls=renderer.info.render.calls,triangles=renderer.info.render.triangles
    renderer.render(screen,quadCam)
    renderer.autoClear=false;eye.layers.set(1)
    renderer.render(scene,eye)
    eye.layers.mask=mask;renderer.autoClear=auto
    renderer.info.render.calls+=calls+1
    renderer.info.render.triangles+=triangles+2
 }
}
