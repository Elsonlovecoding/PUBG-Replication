import {bridges,HALF,lights} from './plan.js'
import {clamp,sin,cos,hypot,abs,max,min,TAU,pixel} from './math.js'
import {R} from './collision.js'

// A map click is a vertical ray into the same collision data used while walking.
// Prefer the roadway to overhead trusses and keep feet clear of the side rail.
const unsuitable=new Set(['tree','pole','wire','pale','ancient','target','lamp','wall','barrier','rail','guard','outerGuard','rim','fence','radio','radar','antenna','array','stack','chimney','pipe','sign','unit','leaf','cabinet','bollard','crossbeam','girder','truss','leg','riser','bench','streetSign','townSign','craneLeg','craneMast','tower','cooling','arrayTower','craneWeight','pulley','pier'])
function footing(c,x,z,bridge){
 const y=c.surface(x,z,bridge?bridge[4]+.04:Infinity,0),kind=c.support?.kind
 if(unsuitable.has(kind))return
 const part=c.support?.owner
 const top=kind==='floor'&&part&&y>part.y+part.fh*part.floors-.065
 const swim=y<-.935,base=swim?-1.25:y
 const p={x,z,vx:0,vz:0}
 if(c.push(p,base,base+1.82,.005)||c.ceiling(x,base,z)<base+1.82)return
 // A clear center can be a pocket between parapets. Require a way out.
 for(let i=0;i<8;i++){
  const a=i*TAU/8
  p.x=x+.46*sin(a);p.z=z+.46*cos(a)
  if(abs(p.x)>HALF||abs(p.z)>HALF)continue
  if(!c.push(p,base,base+1.8,.404)&&c.surface(p.x,p.z,base+.406,R)<base+.406)
   return {x,y:base,z,swim,kind:bridge&&abs(bridge[4]-y)<.25?'bridge':top?'roof':kind}
 }
}
export function destination(c,east,south){
 let x=clamp(east,-HALF,HALF),z=clamp(south,-HALF,HALF)
 let deck
 for(let b of bridges){
  const [a,d,u,v,,w]=b
  const dx=u-a,dz=v-d,len=hypot(dx,dz)
  const along=((x-a)*dx+(z-d)*dz)/len
  const side=((z-d)*dx-(x-a)*dz)/len
  if(along<-.01||along>len+.01||abs(side)>w*.5+.001)continue
  const shift=clamp(side,-w*.5+1.12,w*.5-1.12)-side
  x-=shift*dz/len;z+=shift*dx/len
  deck=b;break
 }
 // A tower click can land on its top screen. Between the rim and the
 // ground apron, choose the nearest walkable edge instead of a steep ledge.
 for(const o of c.nearby(x,z,1)){
  if(o.kind!=='cooling'||o.owner.y-1<o.bottom)continue
  const d=c.distance(o,x,z),r=d+o.radius
  const inner=o.owner.w*.292-.74,outer=o.radius+R+.15
  if(r>inner&&r<outer){
   const shift=(r<(inner+outer)*.5?inner:outer)-r
   x+=c.nx*shift;z+=c.nz*shift
  }
 }
 let p=footing(c,x,z,deck)
 // Check concentric rings for a clear place next to a tree or other solid.
 for(let n=1;!p&&n<=114;n++){
  const r=n*.375,count=n*6
  for(let k=0;!p&&k<count;k++){
   const a=k*TAU/count
   p=footing(c,clamp(x+r*sin(a),-HALF,HALF),clamp(z+r*cos(a),-HALF,HALF),deck)
  }
 }
 if(!p)return
 p.offset=hypot(east-p.x,south-p.z)
 const mask=c.world.masks[pixel(p.x,p.z)*4+2]
 let where=p.swim?'Open water':p.kind==='bridge'?deck?.[6]||'Bridge':p.kind==='rock'?'Rock':p.kind==='roof'?'Rooftop':p.kind==='quay'||p.kind==='jetty'?'Pier':p.kind==='vehicle'?'Vehicle roof':p.kind==='court'?'Court':p.kind==='vault'?'Bunker roof':p.kind==='grate'?'Tower platform':
  p.kind==='container'?'Container':!p.kind&&p.y<0?'Shallows':c.groundType(p.x,p.y,p.z)==='asphalt'?'Road':
  p.kind?'Structure':p.y<3?'Beach':mask?'Farmland':p.y>142?'Highland':'Countryside'
 let nearest=Infinity,place=''
 for(const t of c.world.towns){
  const d=hypot(t.x-p.x,t.z-p.z)
  if(d<nearest&&d<max(t.w,t.d)+215){nearest=d;place=t.name}
 }
 for(const [name,u,v] of lights)if(hypot(p.x-u,p.z-v)<65)place=name
 if(hypot(p.x+606.3,p.z+132.66)<17)place='Pochinki Chapel'
 if(place&&where==='Countryside')where='Ground'
 return {...p,where,place:p.swim?'':place}
}
