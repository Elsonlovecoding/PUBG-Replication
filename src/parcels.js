import {floor} from './math.js'

// Overlap queries used only while building the deterministic street plan.
// Register a feature in every cell within its search radius. Insertion order
// is preserved, including for queries that span large waterfront parcels.
const cell=(x,z)=>floor(x/48)+floor(z/48)*256
const empty=[]
export class Parcels{
 constructor(list=[],radius=0){
  this.cells=new Map()
  for(const p of list)this.add(p,radius)
 }
 add(p,radius=0){
  const r=radius||p.w+p.d+7
  for(let j=floor((p.z-r)/48);j<=floor((p.z+r)/48);j++){
   for(let i=floor((p.x-r)/48);i<=floor((p.x+r)/48);i++){
    const key=i+j*256
    let a=this.cells.get(key)
    if(!a)this.cells.set(key,a=[])
    a.push(p)
   }
  }
 }
 at(x,z){return this.cells.get(cell(x,z))||empty}
}
