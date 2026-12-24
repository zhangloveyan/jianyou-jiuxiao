import * as T from 'three'
import {V,Vec,clamp} from '../../src/forms'
type Frame={eye:Vec,aim:Vec,fov:number,label:string,bank:number}
const ascent=new T.CatmullRomCurve3([V(-100,151,352),V(-94,212,327),V(-82,282,305),V(-71,337,287),V(-56,363,268)])
export const views=[.28,.275,.42,.54,.45,.43,.41,.67,.42]
export function shot(i:number,s=.5):Frame{
  const eye=(a:number[],b:number[])=>V().fromArray(a).lerp(V().fromArray(b),s)
  switch(i){
    case 0:return {eye:eye([-56,363,268],[-5,390,210]),aim:V(-14,340,-203),fov:57,label:'破云见山门',bank:.22}
    case 1:return {eye:eye([-10,296,113],[1,309,-30]),aim:V(1+12*s,314+14*s,-45-68*s),fov:54,label:'接引山门',bank:0}
    case 2:return {eye:eye([-43,378,-86],[84,353,-127]),aim:V(40,367,-266),fov:45,label:'栖云正殿',bank:.25}
    case 3:return {eye:eye([14,212,288],[107,251,231]),aim:V(124,161,-32),fov:64,label:'天池 · 三叠云瀑',bank:-.27}
    case 4:return {eye:eye([-114,351,233],[-269,417,-7]),aim:V(-322,474,-208),fov:55,label:'悬玉断阶',bank:-.3}
    case 5:return {eye:eye([-383,547,-40],[-181,589,-79]),aim:V(-212,520,-485),fov:42,label:'悬空仙宫',bank:.24}
    case 6:return {eye:eye([-391,618,-346],[-268,597,-374]),aim:V(-296,606,-501),fov:45,label:'临风观星楼',bank:.31}
    case 7:return {eye:eye([-183,577,-356],[-61,608,-347]),aim:V(-85,592,-518),fov:54,label:'凌虚桥 · 五重藏经塔',bank:.23}
    default:return {eye:eye([-373,403,-301],[-214,425,-307]),aim:V(-282,439,-483),fov:42,label:'岛底 · 垂晶',bank:.3}
  }
}
export const length=36
export function tour(t:number){
  if(t<3){
    const u=t/3
    return {eye:ascent.getPointAt(u),aim:V(-14,340,-203),fov:57+2*(1-u),label:'破云见山门',bank:.22*u}
  }
  const marks=[3,6,10,13.5,17,20.5,26,30,33,length],order=[0,1,2,3,4,5,6,7,8]
  const i=order.findIndex((_,i)=>t<marks[i+1])
  const j=i<0?8:i,s=clamp((t-marks[j])/(marks[j+1]-marks[j]))
  return shot(order[j],s)
}
