import * as T from 'three'
import {env,atmosphere,V} from '../forms'
import {decor} from './kit'

// Each painted panel has its own two-pixel bleed. Inlay follows the same sword
// and cloud motifs at the gate, inside the hall and on the carved stairway.
export function atlas(){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1536
  const c=canvas.getContext('2d')!
  const dark='#11314c', lacquer='#215270', gold='#e7ad57', highlight='#ffe39c', shade='#986436', stone='#ebe6d9'
  function stroke(path:string,hue:string,w=4,fill=false){
    const p=new Path2D(path)
    c.strokeStyle=hue;c.fillStyle=hue;c.lineWidth=w
    if(fill)c.fill(p)
    else c.stroke(p)
  }
  function frame(d:number,w:number,col:string){
    c.lineWidth=w;c.strokeStyle=col;c.strokeRect(d,d,512-2*d,512-2*d)
  }
  function mirror(fn:()=>void){
    for(const s of [-1,1]){c.save();c.translate(256,0);c.scale(s,1);fn();c.restore()}
  }
  function warp(x:number,y:number,w:number,h:number,fn:()=>void){
    c.save();c.translate(x,y);c.scale(w,h);fn();c.restore()
  }
  function sword(color:string,accent:string){
    mirror(()=>{
      stroke('M0 75 L36 163 L16 346 L8 361 L0 75',color,1,true)
      stroke('M0 369 Q50 293 156 310 Q88 317 70 363 Q51 391 0 387',color,1,true)
      stroke('M21 293 Q105 188 174 221 C101 215 132 268 158 238 C152 281 80 223 21 316',accent,9)
      stroke('M7 364 L8 438 L24 455 L0 487',color,13)
    })
    stroke('M256 326 L284 364 L256 402 L228 364Z',accent,1,true)
    stroke('M256 339 L270 364 L256 388 L242 364Z','#37b8bd',1,true)
  }
  function curl(col:string,w:number){
    stroke('M0 183 C18 138 145 228 164 97 C177 11 77 7 82 65 C87 109 149 86 123 50 C134 67 109 77 107 61 M41 169 C131 173 49 114 141 108 M159 127 Q188 64 230 97 Q194 98 185 152 Q174 190 128 177 Q196 163 184 126',col,w)
  }
  for(const i of Object.values(decor)){
    c.save();c.translate(i%4*512,Math.floor(i/4)*512)
    const white=[3,6,7,8,11].includes(i)
    const ramp=c.createLinearGradient(0,0,0,512)
    ramp.addColorStop(0,white?'#b9c4cc':'#081628');ramp.addColorStop(.45,white?'#fff7ec':dark)
    ramp.addColorStop(1,white?stone:'#14273e')
    c.fillStyle=ramp;c.fillRect(0,0,512,512)
    frame(11,13,white?'#b8ac97':shade);frame(18,6,highlight);frame(31,3,gold)
    if(i===decor.name){
      c.fillStyle='#0d263b';c.fillRect(15,24,482,464)
      frame(22,6,gold)
      mirror(()=>{
        for(const d of [0,1])warp(170,d?475:37,.237,d?-.63:.63,()=>curl(gold,6))
      })
      c.save();c.translate(256,268);c.scale(.28,.905)
      c.textAlign='center';c.textBaseline='middle'
      c.font='bold 401px "KaiTi","STKaiti","SimSun","Noto Serif CJK SC",serif'
      for(let j=0;j<3;j++){
        const x=(j-1)*411
        c.fillStyle=shade;c.fillText('栖云宗'[j],x+4,11)
        c.fillStyle='#ffdd89';c.fillText('栖云宗'[j],x,0)
      }
      c.restore()
    }else if(i===decor.screen||i===decor.wing){
      const glow=c.createRadialGradient(256,272,12,256,256,336)
      glow.addColorStop(0,'#ffdc8a');glow.addColorStop(.65,'#c28250');glow.addColorStop(1,'#58342a')
      c.fillStyle=glow;c.fillRect(37,37,438,438)
      for(let j=0;j<=6;j++)for(let a=0;a<=6;a++){
        warp(40+j*72,40+a*72,1,1,()=>{
          stroke('M0 -34 L30 0 L0 34 L-30 0Z M0 -34 V-43 M30 0 H44 M-30 0 H-44',dark,9)
          stroke('M0 -23 L21 0 L0 23 L-21 0Z',shade,2)
        })
      }
      frame(39,13,dark);frame(27,6,gold)
      stroke('M50 119 H462 M50 390 H462 M128 45 V467 M384 45 V467',dark,14)
    }else if(i===decor.frieze||i===decor.cloud){
      mirror(()=>{
        warp(2,79,1,1.62,()=>curl(white?'#98a9bd':gold,8))
        warp(226,415,-.63,-.77,()=>curl(white?'#bfa782':highlight,9))
      })
      stroke('M256 92 L298 256 L256 420 L214 256Z',white?gold:highlight,6)
      stroke('M256 154 L282 256 L256 358 L230 256Z',white?'#b8ad9b':'#44acb4',1,true)
    }else{
      if(i===decor.flag){
        c.fillStyle=lacquer;c.fillRect(9,5,494,73);c.fillRect(9,445,494,68)
        for(const s of [1,-1]){
          warp(28,s===1?14:502,1.76,.31*s,()=>curl(highlight,10))
          warp(38,s===1?72:441,1.79,.45*s,()=>curl('#477c9e',6))
        }
      }
      if(i===decor.road){
        for(let j=0;j<4;j++)mirror(()=>{
          warp(117,11+j*118,.44,.56,()=>curl('#99a9b6',7))
          warp(114,9+j*118,.44,.56,()=>curl('#ffffff',6))
        })
      }
      mirror(()=>{
        stroke('M0 37 L99 75 L163 57 L206 75 V155 Q178 258 208 374 V436 H170 L0 475',white?shade:gold,5)
        stroke('M0 50 L97 88 L152 70 L190 86 V160 Q160 255 191 369 V421 H170 L0 465',white?gold:highlight,3)
      })
      if(i===decor.sword||i===decor.flag)warp(0,502,1,-.91,()=>sword(gold,shade))
      if(i===decor.door){
        warp(0,-38,1,.8,()=>sword(gold,highlight))
        for(let j=0;j<4;j++){
          warp(32,249+j*46,1.91,.47,()=>curl('#467b93',18))
          warp(32,246+j*46,1.91,.47,()=>curl(highlight,5))
        }
      }
      if(i===decor.wall){
        frame(47,6,'#d1b68b')
        for(const s of [1,-1])mirror(()=>warp(18,s===1?28:484,.86,.32*s,()=>curl(gold,7)))
      }
      if(i===decor.road)for(let j=0;j<4;j++)warp(112,66+j*101,1.07,.51,()=>curl('#dba854',8))
    }
    c.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=4
  return tex
}

export function gilded(renderer:T.WebGLRenderer,scene:T.Scene,buildings:T.Mesh[],paper:T.Texture){
  const focus=V(40,363,-243),sunCam=new T.OrthographicCamera(-142,142,142,-142,10,700)
  sunCam.position.copy(focus).addScaledVector(env.sun.value,345)
  sunCam.lookAt(focus);sunCam.updateMatrixWorld()
  const size=2048
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)})
  const hidden=scene.children.filter(o=>o.visible&&!buildings.includes(o as T.Mesh))
  const surface=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  for(const o of hidden)o.visible=false
  scene.overrideMaterial=surface
  renderer.setRenderTarget(target);renderer.render(scene,sunCam);renderer.setRenderTarget(null)
  scene.overrideMaterial=null;surface.dispose()
  for(const o of hidden)o.visible=true
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{...env,paper:{value:paper},localDepth:{value:target.depthTexture},
      vp:{value:new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)}},
    vertexShader:`
      attribute vec4 dye;attribute float finish;
      uniform float time;varying vec3 base,wp,N;varying float kind;varying vec2 st;
      void main(){
        vec3 p=position;
        if(finish>6.5){
          float t=clamp(2.-uv.y*3.,0.,1.);
          p.z+=t*(.44*sin(8.*t-time*2.+p.x*.22)+.17*sin(12.*t-time*2.6));
          p.x+=t*t*(.76*sin(3.*t+time*1.4)+.2*sin(time*3.1));
        }
        wp=(modelMatrix*vec4(p,1.)).xyz;
        N=mat3(modelMatrix)*normal;st=uv;kind=finish;base=dye.rgb;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:atmosphere+`
      uniform sampler2D paper,rock,localDepth; uniform mat4 vp;
      varying vec3 base,wp,N;varying float kind;varying vec2 st;
      float shadow(vec3 q,float ndl){
        vec3 clip=(vp*vec4(q,1.)).xyz*.5+.5;
        float d=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          float sampleD=textureLod(localDepth,clip.xy+vec2(float(i),float(j))*.00051,0.).x;
          d+=step(clip.z-.00019-.00044*(1.-ndl),sampleD);
        }
        return d/9.;
      }
      void main(){
        vec3 eye=normalize(cameraPosition-wp),n=normalize(N);
        if(dot(n,eye)<0.)n=-n;
        float l=max(0.,dot(n,sun));
        float lit=shadow(wp+n*.096,l);
        float hemi=.5+.5*n.y;
        vec3 albedo=kind>5.5?texture2D(paper,st).rgb:base;
        float g=texture2D(rock,(wp.xy+wp.zz*vec2(.31,1.28))*.128).g;
        float metal=kind>.5&&kind<1.5?1.:smoothstep(.25,.57,albedo.r-albedo.b)*.6;
        vec3 ambient=mix(vec3(.39,.44,.56),vec3(.77,.855,.98),hemi);
        vec3 light=ambient*(.84+.16*lit)+vec3(.66,.536,.324)*l*lit;
        vec3 h=normalize(sun+eye);
        float spec=max(0.,dot(n,h));
        float rim=pow(clamp(1.-dot(n,eye),0.,1.),4.);
        float glazed=kind>4.5&&kind<5.5?1.:0.;
        vec2 uvw=wp.xy+wp.zz*vec2(.31,1.28);
        float vein=n2(.35*uvw+vec2(g)*.21);
        float fleck=texture2D(rock,uvw*.64).g;
        float grain=(g-.47)*.17+(fleck-.45)*.103;
        vec3 rgb=albedo*light*(1.+grain);
        if(kind>1.5&&kind<2.5){
          rgb+=vec3(.052,.04,.013)*smoothstep(.46,.5,vein)*(1.-smoothstep(.5,.548,vein));
          rgb+=vec3(.14,.127,.118)*max(0.,n.z)*(.75+.23*n.y);
          if(n.y>.99){
            vec2 p=(wp.xz-vec2(40.,5.))/vec2(4.,2.4);
            vec2 a=abs(fract(p+.5)-.5)/max(fwidth(p),vec2(.003));
            float joint=1.-smoothstep(.05,.55,min(a.x,a.y));
            rgb*=.94-.14*joint+.05*hash(floor(p));
          }
        }
        float goldEdge=.5+.5*sin(12.*dot(n,normalize(vec3(.7,.6,.5)))+g*.55);
        rgb+=vec3(.995,.71,.29)*metal*(.09+.21*hemi*hemi+.31*rim+.19*goldEdge+pow(spec,28.)*.86*lit);
        rgb+=vec3(.94,.84,.57)*pow(max(dot(n,normalize(vec3(-.28,.32,.904))),0.),38.)*metal*.39;
        if(kind>5.5&&albedo.r>.73&&albedo.g>.54)rgb+=vec3(.114,.084,.033);
        if(glazed>.5){
          float course=wp.y*2.2-abs(wp.x-40.)*.008;
          float lip=smoothstep(.8,1.,fract(course))*(1.-smoothstep(.18,.56,fwidth(course)));
          rgb*=.89+.12*vein+.18*g-.21*lip;
          rgb+=vec3(.11,.245,.37)*(.72*pow(spec,10.)*lit+.47*rim+.048);
        }
        if(kind>2.5&&kind<3.5)rgb=vec3(1.22,.786,.307)*(.94+.12*cos(time*1.1+wp.x))+.2*hemi;
        if(kind>3.5&&kind<4.5)rgb=vec3(.13,.86,.97)+vec3(.59,.5,.4)*(rim+l*.57+.18*cos(time*1.65));
        float gate=1.-smoothstep(5.,19.,length((wp-vec3(40.,354.,-263.))*vec3(1.,.69,1.)));
        rgb+=gate*vec3(.23,.096,.015);
        float plaque=(1.-smoothstep(.08,.22,abs(wp.z+243.3)))*(1.-smoothstep(13.,13.2,abs(wp.x-40.)))*(1.-smoothstep(3.45,3.6,abs(wp.y-364.92)));
        rgb+=vec3(.31,.25,.12)*plaque*metal;
        rgb+=vec3(.5,.195,.035)*max(0.,1.-length((wp-vec3(40.,356.,-265.))*.093))*gate;
        rgb=rgb/(1.+.68*max(vec3(0.),rgb-.89));
        gl_FragColor=vec4(aerial(rgb,wp),1.);
      }`
  })
}
