// Local reflections give the small blade distinct dark and bright facets
// against a bright sky. All parts share one pass, including the moving inlay.
export const swordVertex=`
 attribute vec4 finish;
 varying vec4 surface;
 varying vec2 st;
 varying vec3 p,N,V,L;
 uniform vec3 sun;
 void main(){
   surface=finish; st=uv;
   p=position;
   N=normal;
   vec4 eye=modelViewMatrix*vec4(position,1.);
   V=-eye.xyz*mat3(modelViewMatrix);
   L=sun*mat3(modelMatrix);
   gl_Position=projectionMatrix*eye;
 }`
export const swordLight=`
 varying vec4 surface;
 varying vec2 st;
 varying vec3 p,N,V,L;
 uniform float night,rain,sunset,time,speed,planted;
 float sq(float a){return a*a;}
 float band(float a,float width){
   float delta=max(fwidth(a),.0002);
   return (1.-smoothstep(width-.3*delta,width+delta,abs(a)))*min(1.,width*2./delta);
 }
 float gleam(float a,float width){return 1./(1.+sq(a/width));}
 // Narrow contact under the heel pin and a softer one under the forefoot.
 // The two feet are fixed by IK. No scene shadow map or extra decal pass.
 float sole(vec2 pt,vec2 toe,vec2 heel){
   vec2 q=pt-toe;
   q.x-=q.y*.305;
   float d=length(q/vec2(.048,.085)), h=distance(pt,heel);
   float shade=.34*(1.-smoothstep(.55,1.26,d))+.19*gleam(d,1.58);
   shade+=.56*(1.-smoothstep(.003,.019,h))+.23*gleam(h,.037);
   return 1.-shade;
 }
 vec3 polish(vec3 r){
   float a=r.y-.23*r.z+.18*r.x;
   vec3 c=mix(vec3(.10,.121,.20),vec3(.74,.87,1.),smoothstep(-.3,.6,a));
   c*=.33+.67*smoothstep(-.44,-.17,a)+.24*smoothstep(.68,.8,a);
   c+=vec3(.9,.83,.7)*gleam(a+.285,.082);
   c+=vec3(.55,.76,1.)*gleam(a-.26,.11);
   c*=1.-.57*gleam(a-.65,.077);
   c+=vec3(1.,.96,.89)*gleam(r.z+.37*r.x-.20,.016);
   c+=vec3(.96,.98,1.)*gleam(r.z-.25*r.x+.55,.052);
   return c*.78;
 }
`
export const jadeSurface={
 vertexShader:swordVertex,
 fragmentShader:swordLight+`
 vec3 current(float t){
   float u=st.x*.008, x=st.y;
   float r=u-.44*t;
   float y=x+.37*sin(u*2.8-.78*t)+.14*sin(4.2*u+.375*t);
   float core=.57*sin(3.1*u-.7*t+.75*sin(1.56*u-.5*t))+.07*cos(7.5*u-t);
   float width=.069+.046*cos(u*2.81-.89*t);
   float v=.5+.5*sin(3.65*r+2.3*x+.77*sin(4.3*u-.46*t+4.*x));
   float eddy=sin(y*6.+r*1.8+.98*cos(x*5.56+u-.48*t));
   float vein=sin(1.9*u-.5*t-2.*x+.8*sin(2.6*u-.6*t+x*2.4));
   vec3 c=mix(vec3(.013,.125,.185),vec3(.059,.57,.49),.19+.55*v+.19*eddy);
   c+=vec3(.11,.49,.41)*(.13+.68*speed)*gleam(vein-.2,.23);
   c+=vec3(.04,.21,.255)*gleam(y+.19*sin(r),.084);
   c+=vec3(.12,.33,.41)*band(y-.47,.021);
   c+=vec3(.76,.93,.86)*band(x-core,.023)*(.38+.53*sq(vein));
   c+=vec3(.4,.76,.78)*gleam(x-core,width)*(.31+.45*speed);
   c+=vec3(.1,.36,.38)*band(y-.5,.011);
   float point=sin(1.76*u-.46*t+.03);
   c+=vec3(.73,1.,.92)*gleam(point,.041)*gleam(x-core,.106);
   c*=1.-.55*smoothstep(.69,1.,abs(x));
   c+=vec3(.36,.83,.86)*band(abs(x)-.95,.021);
   return mix(c,vec3(.66,.94,1.),1.-smoothstep(98.,191.,st.x));
 }
 void main(){
   vec3 n=normalize(N),v=normalize(V),l=normalize(L);
   if(dot(n,v)<0.)n=-n;
   float z=p.z;
   vec3 base=surface.rgb;
   bool blade=surface.a>3.5;
   if(blade){
     float k=.08*sin(6.8*z)+.04*sin(13.*z+.37)+.067*z;
     n=normalize(n+vec3(k*.28+1.74*p.x,0.,k*.77+.68*p.x));
   }
   vec3 r=reflect(-v,n);
   vec3 studio=polish(r);
   float sky=.48+.52*n.y;
   float grazing=pow(1.-abs(dot(n,v)),3.);
   float day=1.-.39*night-.19*rain;
   vec3 light=mix(vec3(1.),vec3(1.08,.82,.65),sunset);
   light=mix(light,vec3(.79,.90,1.13),night);
   vec3 spec=pow(max(0.,dot(n,normalize(l+v))),55.)*vec3(1.,.88,.74);
   float key=max(0.,dot(n,l));
   float t=time*(.87)+speed*.25;
   float blue=1.-smoothstep(.28,.52,base.r);
   float alloy=smoothstep(.16,.4,base.r-base.b);
   vec3 c=base*(.24+sky*.19+key*.13)+base*studio*(.615+.19*alloy);
   c+=spec*.35+grazing*base*.124;
   c+=blue*(studio*vec3(.048,.062,.09)+.013*key);
   c=mix(c,base*(vec3(.17+.12*key)+studio*.66)+.19*studio*studio*vec3(1.,.88,.72)+spec*.39,alloy);
   // Fine brushed grain on the silver and warm gold, plus contact shadows
   // beneath the setting and across each recessed row of feathers.
   float grain=fract(sin(dot(gl_FragCoord.xy,vec2(35.57,97.86)))*8192.);
   float occlusion=1.-.63*gleam(length(vec2(z-.63,p.x*1.25)),.088);
   occlusion*=1.-.41*gleam(abs(p.x)-.133-(z-.74)*.44,.025)*smoothstep(.59,.69,z)*(1.-smoothstep(.76,.89,z));
   c*=mix(.68,1.,smoothstep(-.04,.026,p.y))*mix(occlusion,1.,.29*alloy)+.03*(grain-.5);
   c+=.14*alloy*spec;
   if(blade){
     float ribbon=r.z+.4*r.x+.12*z;
     c=mix(c,base*(.44+.17*key)+.22*studio,.65);
     c+=vec3(.68,.8,1.)*(gleam(ribbon-.21,.037)*.24+gleam(ribbon+.16,.039)*.23);
     c+=.32*smoothstep(.88,1.,abs(st.y)*.43);
     c+=.17*gleam(abs(st.y)*.43-.485,.047);
     c+=vec3(.014,.05,.067)*gleam(p.x,.063);
     c*=1.-.31*smoothstep(.23,.57,z);
   }
   c*=light*day;
   if(blade){
     c=mix(c,vec3(.92,.97,1.),.17*smoothstep(.85,1.,abs(st.y)*.43));
   }else if(surface.a>2.5){
     float a=atan(p.y+.013,p.x);
     float cord=sin(1220.*z+8.*a)*sin(1500.*z-6.*a);
     c=base*(.71+.22*key+.10*cord)+.096*studio*sky;
     c*=light*day;
   }else if(surface.a>1.5){
     float rad=length(st);
     float glint=gleam(length(st-vec2(-.24,.36)),.062);
     vec3 deep=vec3(.006,.104,.117),mist=vec3(.32,1.,.84);
     float lake=.37-.51*st.y+.069*sin(5.*st.x+st.y*2.-t);
     float beam=gleam(st.x-.32*st.y+.16*cos(3.*st.y+t),.2);
     c=mix(deep,mist,max(.03,lake)*(1.-.71*pow(rad,4.)));
     c+=vec3(.028,.12,.09)*beam+vec3(.14,.45,.39)*pow(rad,9.);
     c+=studio*(.03+.09*sky)*(.4+.6*abs(n.y))+glint*.91;
     c+=vec3(.54,.9,.96)*gleam(r.x+.31,.135)*gleam(r.z-.21,.21);
     c+=.56*spec;
     if(z>1.1)c+=mist*(.13+.32*speed+.14*sin(2.*time))*gleam(rad,.51);
   }else if(surface.a>.5){
     c=current(t)+studio*.084+spec*.19+vec3(.22,.37,.41)*grazing;
   }
   if(planted>.5&&p.y>.006&&p.z<.38){
     c*=sole(p.xz,vec2(.046,-.331),vec2(.009,-.181));
     c*=sole(p.xz,vec2(-.060,.112),vec2(-.022,.268));
   }
   // Soft shoulder keeps pearly ridges visible in midday sun.
   c=mix(c,.75+.25*(1.-exp(-4.*(c-.75))),step(.75,c));
   gl_FragColor=vec4(c,1.);
 }`
}
