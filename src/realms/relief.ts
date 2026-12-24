import * as T from 'three'
import {Kit} from '../qiyun/kit'
import type {Vec} from '../forms'

// Record small, independent ornaments while modelling. The far draw is a
// prefix of the same index buffer. Faces and their normals stay identical.
export class Relief extends Kit {
 private gaps:number[]=[]
 constructor(private scale:number){super(true)}
 private thin(first:number,width:number){
   if(width<this.scale&&this.i.length>first)this.gaps.push(first,this.i.length)
 }
 override rod(a:Vec,b:Vec,r:number,c:number,end=r,n=6){
   const start=this.i.length
   super.rod(a,b,r,c,end,n)
   this.thin(start,Math.max(r,end))
 }
 override sweep(path:Vec[],r:number,end:number,c:number,n=6,bulge=0){
   const start=this.i.length
   super.sweep(path,r,end,c,n,bulge)
   this.thin(start,Math.max(r,end)+bulge)
 }
 override post(x:number,y:number,z:number,r:number,h:number,c:number,end=r,n=8){
   const start=this.i.length
   super.post(x,y,z,r,h,c,end,n)
   this.thin(start,Math.max(r,end))
 }
 override oval(x:number,y:number,z:number,rx:number,ry:number,rz:number,c:number,n=12,rows=8){
   const start=this.i.length
   super.oval(x,y,z,rx,ry,rz,c,n,rows)
   this.thin(start,Math.max(rx,ry,rz))
 }
 override diamond(x:number,y:number,z:number,r:number,c?:number){
   const start=this.i.length
   super.diamond(x,y,z,r,c)
   this.thin(start,r*.35)
 }
 levels(){
   const geo=this.buffer(),index=geo.index!.array
   let kept=0,read=0
   for(let j=0;j<this.gaps.length;j+=2){
     while(read<this.gaps[j])index[kept++]=this.i[read++]
     read=this.gaps[j+1]
   }
   while(read<this.i.length)index[kept++]=this.i[read++]
   let out=kept
   for(let j=0;j<this.gaps.length;j+=2)
     for(let i=this.gaps[j];i<this.gaps[j+1];i++)index[out++]=this.i[i]
   return {geo,kept}
 }
}

// Depth is baked once, after the original landscape and sect have finished
// their own bakes. Each new site uses only its own local extent.
const gateGold=`if(kind<2.6){
        float pale=smoothstep(.53,.86,base.b);
        rgb=mix(rgb,base*(.74+.24*max(0.,dot(n,normalize(vec3(-.65,.73,.68))))+.115*n.z)
          +vec3(.053,.067,.081)*(1.-.5*n.y),pale*.86*(1.-night));
        rgb+=vec3(.102,.094,.05)*pale*(.31+.69*night);
        rgb=mix(rgb,base*vec3(.91,.815,.624)+vec3(.053,.044,.01),metal*.49*(1.-night));
      }`
const ambient=`
 if(kind<2.5||kind>4.5){
   float sunKey=max(0.,dot(n,normalize(vec3(-.67,.885,-.41))));
   float darken=(1.-lit)*(.74+.26*sunKey);
   rgb*=mix(vec3(1.03,1.,.995),vec3(.52,.646,.786),darken*.72);
   rgb*=.924+vec3(.157,.113,.084)*sunKey;
   rgb*=mix(1.,.863,metal);
   rgb+=vec3(.156,.12,.062)*metal*(.5+.5*sin(dot(eye+n,vec3(4.,15.,2.))));
 }`
export function stoneLight(r:T.WebGLRenderer,tile:T.ShaderMaterial,mesh:T.Mesh,isGate:boolean){
 const k=mesh.parent!.scale.x,edge=(isGate?415:90)*k
 const center=mesh.parent!.position.clone().add(new T.Vector3(0,isGate?-24:21,isGate?100:5).multiplyScalar(k))
 const light=new T.OrthographicCamera(-edge,edge,edge,-edge,.28*edge,4.8*edge)
 light.position.copy(center).addScaledVector(new T.Vector3(-.67,.885,-.41).normalize(),edge*2.41)
 light.lookAt(center);light.updateMatrixWorld()
 const n=isGate?1536:768
 const target=new T.WebGLRenderTarget(n,n,{depthTexture:new T.DepthTexture(n,n,T.UnsignedIntType)})
 const surface=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const cast=new T.Mesh(mesh.geometry,surface)
 cast.matrixAutoUpdate=false;cast.matrix.copy(mesh.matrixWorld);cast.updateMatrixWorld(true)
 const previous=r.getRenderTarget()
 r.setRenderTarget(target);r.render(cast,light);r.setRenderTarget(previous)
 surface.dispose()
 const vp=new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
 const fragment=tile.fragmentShader
    .replace('float lit=shadow(wp+n*.096,l);','float lit=shadow(wp,l);')
    .replace('*.00051','*'+(1/n).toFixed(7))
    .replace('float side=keySide(n,lit);',(isGate?gateGold:'')+ambient+'\nfloat side=keySide(n,lit);')
    .replace('aerial(rgb+flash*.28,wp)',isGate?'aerial(rgb+flash*.28,mix(cameraPosition,wp,.52+.48*smoothstep(1240.,2320.,distance(wp,cameraPosition))))':'aerial(rgb+flash*.28,wp)')
 return new T.ShaderMaterial({side:T.DoubleSide,vertexShader:tile.vertexShader,fragmentShader:fragment,
   uniforms:{...tile.uniforms,localDepth:{value:target.depthTexture},vp:{value:vp}}})
}
