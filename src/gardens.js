import {at,abs,cos,height,local,rand,sin,TAU} from './math.js'
import {Parcels} from './parcels.js'

// Keep planting out of the approach to every usable door. Plants in this
// pass are soft, walk-through shrubs. Large trees still have trunk colliders.
export function gardens(w,lanes){
 const random=rand(1672928),plots=new Parcels(w.buildings)
 const fixtures=new Parcels(w.props.filter(p=>p.kind!=='wire'&&p.kind!=='yard'&&p.kind!=='pale'&&p.kind!=='fence'))
 const start=w.plants.length
 function add(x,z,size,tone){
  const r=size*.35
  if(lanes.clearance(x,z)<r+.65)return
  const y=height(w.grid,x,z)
  if(y<1.31)return
  for(const p of plots.at(x,z)){
   if(abs(p.x-x)+abs(p.z-z)>p.w+p.d+13)continue
   const [a,b]=local(x,z,p)
   if(abs(a)<p.w*.5+r&&abs(b)<p.d*.5+r)return
   if(abs(a)<p.door*.5+1.033+r&&abs(b)<p.d*.5+8)return
  }
  for(const p of fixtures.at(x,z)){
   if(abs(p.x-x)+abs(p.z-z)>p.w+p.d+4)continue
   const [a,b]=local(x,z,p)
   if(abs(a)<p.w*.5+r+.133&&abs(b)<p.d*.5+r+.133)return
  }
  w.plants.push(x,y-.05,z,size,4,tone)
 }
 function hedge(b,a,c,u,v,d,step,h){
  const tint=random()*.84
  for(let t=0;t<d;t+=step*(.85+.33*random())){
   const jitter=.197*(random()-.5)
   const [x,z]=at(b,a+u*t+v*jitter,c+v*t+u*jitter)
   add(x,z,h*(.648+.513*random()),tint+random()*.156)
  }
 }
 for(const b of w.buildings){
  if(b.door>2||b.kind==='ruin'||b.kind==='watch'||b.campus||b.clinic)continue
  const h=b.w*.5,d=b.d*.5
  const front=random()<.52
  for(const s of [-1,1]){
   if(front&&random()<.75)hedge(b,s*1.952,d+.724,s,0,h-2.055,.705,.556+random()*.713)
   if(random()<.263)hedge(b,s*(h+1.107),-d+.694,0,1,b.d*(.31+.414*random()),1.092,1.299+random()*.43)
   if(random()<.217){
    const [x,z]=at(b,s*(h+1.531),-d-1.662)
    for(let n=0;n<4;n++){
     const a=random()*TAU,k=random()*1.8
     add(x+k*sin(a),z+k*cos(a),n?.975+random()*.48:1.841+random()*.791,random())
    }
   }
  }
 }
 for(const p of w.props){
  if((p.kind==='fence'||p.kind==='yard')&&random()<.314)
   hedge(p,.375-p.w*.5,p.kind==='yard'?-.49:.531,1,0,p.w-.51,.762,1.224+random()*.393)
 }
 // Around a mature street tree, vary the foreground scale with a loose skirt.
 for(let k=0;k<start;k+=6){
  if(w.plants[k+3]<4.41||random()<.73)continue
  for(let j=0;j<3;j++){
   const a=random()*TAU,r=.582+random()*.891
   add(w.plants[k]+r*cos(a),w.plants[k+2]+r*sin(a),.64+.74*random(),random())
  }
 }
 return (w.plants.length-start)/6
}
