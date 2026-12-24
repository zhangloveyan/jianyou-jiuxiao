import {swordVertex,swordLight} from './tinglanMaterial'

// Dark folded steel needs a much narrower highlight than the pale jade sword.
// All coordinates are blade-local so the red-hot vein stays in its channel.
export const emberSurface={
 vertexShader:swordVertex,
 fragmentShader:swordLight+`
 vec3 magma(float u,float x,float t){
   float drift=u*.0174-t;
   float bend=.36*sin(drift*1.76+.42*sin(u*.025))+.092*sin(drift*4.57+1.3*t);
   float split=.52*sin(1.3+drift*1.18)+.17*cos(.071*u-t*1.2);
   float a=x-bend,b=x-split;
   float knot=gleam(bend-split,.132);
   float pulse=.53+.4*sin(drift*1.74+.43*sin(2.1*drift))+.54*speed;
   vec3 r=vec3(.205,.014,.033);
   r+=vec3(.78,.012,.001)*(.24+.43*speed+.38*pulse)*gleam(a,.49);
   r+=vec3(.93,.115,.012)*(.24+pulse)*gleam(b,.14);
   r+=vec3(1.,.34,.036)*band(a,.05)*(.57+pulse);
   r+=vec3(1.,.45,.07)*band(b,.024)*(.37+pulse);
   r+=vec3(1.,.56,.17)*gleam(a,.16)*knot*(.42+pulse);
   r*=1.-.45*smoothstep(.77,1.,abs(x));
   r+=vec3(.92,.15,.022)*band(abs(x)-.96,.022);
   return r;
 }
 void main(){
   vec3 n=normalize(N),v=normalize(V),l=normalize(L);
   if(dot(n,v)<0.)n=-n;
   float z=p.z,u=st.x,x=abs(st.y);
   vec3 base=surface.rgb;
   bool blade=surface.a>3.5;
   if(blade){
     float dent=.054*sin(6.8*z)+.053*sin(11.2*z+.37)+.05*z;
     n=normalize(n+vec3(1.18*p.x+.28*dent,0.,dent*.6+.23*p.x));
   }
   vec3 r=reflect(-v,n),studio=polish(r);
   float grazing=pow(1.-abs(dot(n,v)),3.);
   vec3 light=mix(vec3(1.),vec3(1.12,.85,.61),sunset);
   light=mix(light,vec3(.78,.83,1.04),night)*(1.-.31*night-.15*rain);
   float key=max(0.,dot(n,l)),spec=pow(max(0.,dot(n,normalize(l+v))),64.);
   float t=.92*time;
   float amber=smoothstep(.06,.35,base.r-base.b);
   vec3 gold=vec3(1.,.71,.36),fire=vec3(1.,.21,.027);
   vec3 c=base*(.21+.09*key+.075*n.y+.78*studio);
   c+=spec*vec3(.93,.87,.74)*.41+grazing*base*.26;
   c+=.23*studio*studio*mix(vec3(.52,.66,.84),vec3(1.,.79,.48),amber)*smoothstep(.18,.77,base.r);
   float ao=mix(.55,1.,smoothstep(.001,.042,abs(p.y+.013)));
   ao*=1.-.33*gleam(abs(p.x)-.107-.4*(z-.57),.023)*gleam(z-.61,.12);
   float scales=gleam(z-.444,.105)*gleam(p.x,.078);
   c*=light*ao*(1.-.35*scales);
   c+=gold*.12*gleam(p.x,.043)*gleam(z-.414,.09);
   if(blade){
     float facet=smoothstep(.812,.84,x);
     float ribbon=r.z+.27*r.x+.17*z;
     float grain=sin(u*.047+sin(24.*x+z)*1.8+34.*x);
     float damask=sin(77.*x+sin(u*.044+13.*x)+4.*cos(u*.024+2.*x)+2.1*grain);
     float seam=band(damask+.58,.04)*smoothstep(.31,.64,x);
     float glint=gleam(ribbon-.21,.043)+gleam(ribbon+.24,.09)+.23*key;
     float tip=1.-smoothstep(92.,259.,u);
     c=base*(.44+studio*.61)+vec3(.082,.092,.116)*glint;
     c*=.94+.052*grain+.036*damask;
     c+=vec3(.47,.32,.19)*seam*(.46+.61*glint);
     c+=.14*studio*facet+.068*spec;
     c*=light*(.79+.21*smoothstep(.45,.7,x));
     c+=gold*(.24+.43*glint)*band(x-.242,.013);
     c+=fire*(.17+.124*speed)*gleam(x-.21,.096)*smoothstep(120.,340.,u);
     float heat=.37+.55*tip+.44*gleam(sin(u*.017-.5*t),.31)+.24*speed;
     c+=vec3(1.,.49,.08)*heat*gleam(x-.998,.053);
     c+=vec3(1.,.83,.5)*band(x-.992,.016);
     c+=gold*tip*gleam(x-.834,.058)*.85;
     c+=gold*tip*gleam(p.x,.013)*(.51+.28*key);
   }else if(surface.a>2.5){
     float a=atan(p.y+.013,p.x);
     float weave=sin(1000.*z+11.*a)*sin(1500.*z-6.*a);
     c=(base*(.62+.16*key+.13*weave+.15*n.y)+.061*studio+.055*grazing)*light;
   }else if(surface.a>1.5){
     float flash=gleam(r.z-.29*r.x+.38,.078);
     if(z>1.135){
       float q=length(st),bevel=abs(n.x+.47*n.z);
       float shards=abs(sin(atan(st.x,st.y)*4.+.1));
       c=base*vec3(.48,.29,.31)*(.39+.44*studio)*(.49+.43*shards);
       c+=vec3(.35,.023,.036)*gleam(shards,.28);
       c+=vec3(.94,.20,.076)*gleam(q-.84,.16)*(.14+.69*shards);
       c+=vec3(1.,.75,.68)*gleam(r.z-r.x*.66-.85,.05)*(.21+.8*shards);
       c+=vec3(.98,.088,.045)*(.21+.43*speed+.48*bevel)*gleam(q-.66,.137);
       c+=vec3(1.,.63,.47)*(.2+.67*flash)*band(abs(st.x)-abs(st.y),.021);
       c+=vec3(1.,.64,.39)*flash*.5+vec3(.91,.23,.13)*gleam(q,.18)*(.58+.19*sin(t*2.));
       c+=spec*.67;
     }else if(z<.63){
       c=vec3(1.11,.40,.069)+vec3(.23,.34,.07)*gleam(st.y,.54);
     }else{
       c=base*(.72+studio*.41)+vec3(.32,.018,.006)*(.39+speed*.61);
       c+=flash*vec3(.23,.045,.042);
     }
   }else if(surface.a>.5){
     c=magma(u,st.y,t)+studio*.04+spec*.12;
   }
   if(planted>.5&&p.y>.006&&z<.38){
     c*=sole(p.xz,vec2(.046,-.331),vec2(.009,-.181));
     c*=sole(p.xz,vec2(-.060,.112),vec2(-.022,.268));
   }
   c=mix(c,.78+.22*(1.-exp(-4.5*(c-.78))),step(.78,c));
   gl_FragColor=vec4(c,1.);
 }`
}
