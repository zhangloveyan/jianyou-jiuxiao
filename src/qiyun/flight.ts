import type {hulls} from '../land'

// In the full game the bridge owns the relocated gate and its piers.
export function courtBounds(includeGate:boolean){
  const extra:typeof hulls=[]
  function wall(x:number,y:number,z:number,w:number,h:number,d:number){
    extra.push({x,y:y+h/2,z,w:w/2,h:h/2,d:d/2,round:false})
  }
  function stairs(x:number,y:number,z:number,w:number,rise:number,run:number,n:number){
    for(let i=0;i<n;i++)wall(x,y-1,z+(i+.5)*run/n,w,1+rise*(1-i/n),run/n)
  }
  wall(40,337.7,-275,110,5.13,61)
  stairs(40,337.8,-244.6,39,5,11.75,14)
  stairs(40,307.5,-212.7,31,30.34,33.5,29)
  if(includeGate){
    wall(40,306.97,-179,49,.68,28)
    wall(40,324.07,-179,46,6.2,12.5)
    wall(40,327.6,-179,59,3.37,20)
    wall(40,330,-179,44,7.3,14)
  }
  wall(40,342.7,-284,84,25,24)
  wall(40,361.3,-243.7,27,8,1.8)
  wall(40,365,-275,95,20,56)
  wall(40,368.8,-275,123,6.5,71)
  wall(40,385,-275,112,7.1,65)
  wall(40,391.8,-275,92,7.71,43)
  wall(40,399.47,-275,74,5.56,29)
  wall(40,405,-275,63,2.6,8)
  wall(40,407,-275,14,9,2.6)
  for(const s of [-1,1]){
    if(includeGate)wall(40+s*18,307.2,-179,11.4,18.6,10)
    wall(40+s*24.9,342.7,-265,35.4,24,23)
    for(const offset of [14.5,28,43.5])wall(40+offset*s,342.7,-249.2,3.8,23.6,3.8)
    wall(40+s*42,337.7,-225,1.31,22.8,1.31)
    const x=40+s*77
    wall(x,337.64,-273,40.4,10.72,30)
    stairs(x,337.78,-258.2,20,10.68,15.12,19)
    wall(x,357.16,-273,42.9,4.83,28.6)
    wall(x,361,-273,32,6.75,16)
    wall(x,337.68,-304,17,9.8,34)
    wall(x,353,-304,17.3,5.22,35)
    for(const a of [-1,1]){
      wall(x+a*9.48,348,-275.82,7.5,9.6,1.25)
      for(let j=-2;j<=2;j++)wall(x+j*7.2,348,-273+a*9.4,1.59,10.25,1.59)
      for(let j=0;j<5;j++)wall(x+a*5,347.3,-288.6-j*7.08,.99,6.67,.99)
    }
  }
  return extra
}
