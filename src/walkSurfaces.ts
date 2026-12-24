import type {WalkSurface} from './walk'
import strips from './walkAreas.json'

// See tools/walk-surfaces.ts. Only a row lookup and a handful of intervals
// per step, even in the middle of a detailed building.
function flat(rows:number[][]):WalkSurface{
  const base=rows[0][0],index:number[][]=[]
  for(const row of rows)for(let j=row[0];j<=row[1];j++)index[j-base]=row
  return {inside(x,z){
    const row=index[Math.round(z*8)-base]
    if(!row)return false
    const k=Math.round(x*8)
    for(let j=2;j<row.length;j+=2){
      if(k<row[j])return false
      if(k<=row[j+1])return true
    }
    return false
  }}
}

// The strip at the crown ends before either gatehouse. Follow the same
// 44 straight mesh spans as palace.bridge, including their actual slope.
const levels=Array.from({length:45},(_,j)=>7+23*(.5-.5*Math.cos(j/44*6.283))-30)
const bridge:WalkSurface={
  inside:(x,z)=>Math.abs(x)<49&&Math.abs(z)<7.1,
  height(x){
    const u=22+x*(44/310),i=Math.floor(u)
    return levels[i]+(levels[i+1]-levels[i])*(u-i)
  }
}
// Stop inside the floor sigil, short of the raised rim and northern stairs.
const altar:WalkSurface={inside:(x,z)=>x*x+(z+164)**2<182**2}
export const walkSurfaces=strips.map((rows,i)=>i===7?altar:i===10?bridge:flat(rows))

