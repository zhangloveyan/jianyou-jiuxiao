import {Group} from 'three'
import {fenxiao} from './fenxiao'
import {tinglan,tinglanTail} from './tinglan'

export type SwordId='tinglan'|'fenxiao'
export const swordNames={tinglan:'听澜',fenxiao:'焚霄'}
export const isSword=(s:unknown):s is SwordId=>s==='tinglan'||s==='fenxiao'

// Both hilts end at station 1495. Holding the shared pivot fixed makes a
// change mid-turn independent of the pilot, foot pose and wake history.
export const swordTail=tinglanTail
export function flightSwords(root:Group){
 const pair={tinglan:tinglan(true),fenxiao:fenxiao(true)}
 root.add(pair.tinglan.mesh,pair.fenxiao.mesh)
 let active:SwordId="tinglan"
 function select(id:SwordId){
   active=id
   pair.tinglan.mesh.visible=id==='tinglan'
   pair.fenxiao.mesh.visible=id==='fenxiao'
 }
 select('tinglan')
 return {select,unfold:(value:number)=>{
   const m=pair[active].mesh
   m.visible=value>.012
   m.scale.set(value,value,Math.min(1,value*1.45))
 },update:(air:number,planted:boolean)=>{
   pair.tinglan.update(air,planted);pair.fenxiao.update(air,planted)
 },detail:(close:boolean)=>{
   pair.tinglan.detail(close);pair.fenxiao.detail(close)
 }}
}
