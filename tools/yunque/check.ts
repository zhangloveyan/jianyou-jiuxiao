import * as T from 'three'
import {hulls,resolve,gateAt} from '../../src/land'
import {Pilot,flightPath} from '../../src/flight'
import {V} from '../../src/forms'
import {tour,length} from './tour'
export function verify(meshes:T.Mesh[]){
  const problems:string[]=[]
  const assert=(pass:boolean,message:string)=>{if(!pass)problems.push(message)}
  for(const m of meshes){
    const g=m.geometry
    for(const a of Object.values(g.attributes)){
      assert(a.count===g.attributes.position.count,m.name+' attribute mismatch')
      assert(a.array.every(Number.isFinite),m.name+' invalid data')
    }
    assert(g.index!.array.every(i=>i>=0&&i<g.attributes.position.count),m.name+' invalid index')
  }
  const group=new T.Group();group.position.set(0,-900,0)
  const keys=new Set<string>(),cam=new T.PerspectiveCamera(55,1.78,.21,8000)
  const root=new T.Group(),pilot=new Pilot()
  pilot.jump(3,0);pilot.mountain()
  const track=[],hits=[],cine=[]
  for(let j=0;j<=length*24;j++){
    const frame=tour(j/24)
    if(resolve(frame.eye.clone(),.24,true))cine.push(j)
  }
  let through=false
  for(let i=0;i<30*150;i++){
    pilot.move(1/30,keys,group)
    pilot.camera(cam,root,1/30,i/30,false,5.65)
    if(pilot.pos.z<gateAt.z-55&&pilot.pos.distanceTo(gateAt)<195)through=true
    if(i%60===0)track.push(pilot.pos.toArray().map(Math.round))
    if(pilot.lastImpact>0)hits.push(i)
  }
  assert(pilot.mode==='tour'&&through,'lost route')
  assert(track.some(([x,y,z])=>Math.abs(x+2)<4&&Math.abs(y-306)<3&&Math.abs(z+6)<20),'missed gate')
  assert(!hits.length,'impacts at '+hits[0]+'..'+hits[hits.length-1])
  assert(!cine.length,'tour obstruction '+cine.slice(0,6))
  const routeCollisions=[]
  for(let j=0;j<5000;j++){
    const p=flightPath.getPointAt(j/5000)
    if(resolve(p))routeCollisions.push(p.toArray().map(Math.round))
  }
  assert(!routeCollisions.length,'collisions on world tour')
  for(const [x,y,z] of [[-2,306,-6],[4,312,-8],[206,354,-154],[212,349.85,-165],[-296,582,-492],[-131,549,-493]]){
    assert(!resolve(V(x,y,z)),[x,y,z]+' blocked')
  }
  for(const [x,y,z] of [[16,307,-6],[40,370,-275],[-44,608,-526],[-296,610,-499]]){
    assert(resolve(V(x,y,z)),[x,y,z]+' missing collision')
  }
  const passages=[]
  for(const [id,seconds] of [[11,18.6],[13,5.4]]){
    const flight=new Pilot(),forward=new Set(['KeyW'])
    flight.jump(id,0)
    for(let step=0;step<seconds*30;step++){
      flight.move(1/30,forward,group)
      if(flight.lastImpact>0){problems.push('obstruction after jump '+id+' near '+flight.pos.toArray().map(Math.round));break}
    }
    passages.push(flight.pos.toArray().map(Math.round))
  }
  return {passages,problems,routeCollisions:routeCollisions.slice(0,4),count:hulls.length,track,cinematic:cine.slice(0,7)}
}
