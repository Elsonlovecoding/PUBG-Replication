import {Parcels} from './parcels.js'
import {local,abs} from './math.js'

// Broad-phase reservation on a four-metre terrain grid alone can leave
// a narrow vehicle snug against a trunk. Test the final, jittered centers
// against each actual oriented parking envelope, including its pull-out.
export function freeCurbs(w){
 const cars=new Parcels()
 w.props=w.props.filter(p=>{
  if(p.kind!=='van'&&p.kind!=='sedan')return true
  for(const other of cars.at(p.x,p.z)){
   const [a,b]=local(p.x,p.z,other)
   if(abs(a)<.5*(other.w+p.w)+4.275&&abs(b)<3.48)return false
  }
  cars.add(p,11.3)
  return true
 })
 return cars
}
export function clearTrees(t,cars){
 let write=0
 outer:for(let i=0;i<t.length;i+=6){
  const x=t[i],z=t[i+2]
  if(t[i+3]>2.9){
   for(const p of cars.at(x,z)){
    const [a,b]=local(x,z,p)
    if(abs(a)<p.w*.5+3.6&&abs(b)<p.d*.5+1.36)continue outer
   }
  }
  if(write!==i)for(let k=0;k<6;k++)t[write+k]=t[i+k]
  write+=6
 }
 t.length=write
}
