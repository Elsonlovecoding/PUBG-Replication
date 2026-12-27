import * as T from 'three'
import {Kit,FABRIC} from './geometry.js'
import {TAU,PI,sin,cos,clamp,range,mix,max,min} from './math.js'
const bone=0xe2ddc9,olive=0x777c55,dark=0x333e3f,shade=0x252e30,ochre=0xe7a13b,trim=0x596255
const cells=13
function surface(u,t,h){
 const x=(u-.5)*8.5
 const drop=-1.496*Math.pow(x/4.25,2)
 const lobe=Math.pow(Math.max(0,Math.sin(t*PI)),.61)
 let bow=Math.pow(Math.abs(sin(u*PI*cells)),.68)
 let thick=sin(t*PI*.72)*.28
 let y=drop+Math.sin(t*PI)*.32-t*.24+h*(thick+.119*bow*(.25+.75*lobe))
 return [x,y,(t-.5)*(3.19-.67*Math.pow(x/4.25,2))-.018*x*x]
}
function canopy(mat){
 const k=new Kit()
 const line=(u,t,h)=>surface(u/cells,t,h)
 for(let i=0;i<cells;i++){
  let n=Math.min(i,cells-i-1),c=[dark,olive,ochre,bone,trim,dark,trim][n]
  for(let j=0;j<10;j++){
   let t=j/10,d=t+.1
   for(let h of [-1,1]){
    for(let m=0;m<6;m++){
     const a=i+m/6,b=a+1/6
     let color=j===0?dark:j===9&&n!==2?shade:j===8&&n<3?ochre:c
     k.quad(line(a,t,h),line(b,t,h),line(b,d,h),line(a,d,h),color,FABRIC,.946)
    }
    k.beam(line(i,t,h),line(i,d,h),.012,shade,9,4)
    if(i===cells-1)k.beam(line(cells,t,h),line(cells,d,h),.014,dark,9)
   }
   for(let p of (i===cells-1?[i,i+1]:[i]))k.quad(line(p,t,-1),line(p,d,-1),line(p,d,1),line(p,t,1),n?trim:dark,9)
  }
  k.quad(line(i,.92,1),line(i+1,.92,1),line(i+1,.92,-1),line(i,.92,-1),0x202625)
  for(let h of [-1,1])for(let j=0;j<6;j++){
   k.beam(line(i+j/6,1,h),line(i+(j+1)/6,1,h),.023,dark,9,6)
  }
 }
 return k.mesh(mat)
}
export class Wing{
 constructor(scene,mat,actor){
  this.actor=actor
  this.root=new T.Group()
  this.wing=canopy(mat)
  this.root.add(this.wing)
  const pilot=new Kit()
  pilot.tube([0,0,0],[0,.128,0],.286,.194,bone,9,12)
  pilot.tube([0,.128,0],[0,.175,0],.194,.026,trim,9,12)
  this.pilot=pilot.mesh(mat,false)
  this.root.add(this.pilot)
  const g=new T.BufferGeometry()
  this.lines=new T.BufferAttribute(new Float32Array(192*6),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',this.lines)
  this.wires=new T.LineSegments(g,new T.LineBasicMaterial({color:0x242924,transparent:true,opacity:.737}))
  this.wires.frustumCulled=false;this.root.add(this.wires)
  // Four risers and two brake loops follow the skinned hands at all
  // perspectives. Their vertices are updated in canopy-local space.
  const sling=new T.BufferGeometry(),order=[],swatch=[]
  for(let i=0;i<16;i++){
   let j=i*4;order.push(j,j+2,j+1,j+1,j+2,j+3)
   const c=new T.Color(i%8<4?i%2?0x545b48:0x383f38:i%8<7?0xc79749:0x514536)
   for(let n=0;n<4;n++)swatch.push(c.r,c.g,c.b)
  }
  this.belts=new T.BufferAttribute(new Float32Array(64*3),3).setUsage(T.DynamicDrawUsage)
  sling.setAttribute('position',this.belts)
  sling.setAttribute('color',new T.Float32BufferAttribute(swatch,3))
  sling.setIndex(order)
  this.straps=new T.Mesh(sling,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  this.straps.frustumCulled=false;this.root.add(this.straps)
  this.grip=new T.Vector3();this.left=new T.Vector3();this.right=new T.Vector3()
  this.mid=new T.Vector3()
  scene.add(this.root)
  this.a=new T.Vector3();this.b=new T.Vector3();this.c=new T.Vector3()
 }
 update(s,x,y,z){
  const release=s.releasing?range(0,.53,s.age):0
  this.root.visible=s.chute||(s.releasing&&release<1)
  if(!this.root.visible)return
  const t=s.releasing?1:s.open,extract=range(.015,.46,t),stretch=range(.109,.585,t),unfold=range(.255,.981,t)
  this.root.position.set(x,y,z);this.root.rotation.y=PI-s.heading
  const rise=mix(1.23,6.98,stretch)+sin(s.time*1.8)*.079
  this.wing.visible=t>.118
  this.pilot.visible=t>.014&&t<.65
  this.pilot.position.set(0,1.45+extract*6.05,-.26-extract*.56)
  this.pilot.scale.setScalar(range(0,.16,t)*(1-range(.44,.65,t)))
  this.wing.position.set(s.bank*3.06,rise-2.28*release-.24*s.flare,-.21-.76*(1-unfold)-2.9*release)
  this.wing.scale.set((.029+.971*unfold)*(1-release*.948),(.18+.818*unfold+.045*sin(s.time*6.3))*(1-release*.66),(.094+.906*unfold)*(1-release*.78))
  this.wing.rotation.set(.08*s.forward-.36*s.flare+release*.65+.015*cos(s.time*2.47),-.17*s.bank,s.bank*.61+.015*sin(s.time))
  this.wing.updateMatrix()
  this.root.updateMatrixWorld()
  let ptr=0,tape=0
  const band=(a,b,w,z=0)=>{
   this.belts.setXYZ(tape++,a.x-w,a.y,a.z-z)
   this.belts.setXYZ(tape++,a.x+w,a.y,a.z+z)
   this.belts.setXYZ(tape++,b.x-w,b.y,b.z-z)
   this.belts.setXYZ(tape++,b.x+w,b.y,b.z+z)
  }
  this.straps.visible=t>.24&&release<.56
  const thread=(a,b)=>{
   this.lines.setXYZ(ptr++,a.x,a.y,a.z)
   this.lines.setXYZ(ptr++,b.x,b.y,b.z)
  }
  if(this.pilot.visible)thread(this.a.set(0,1.31,-.14),this.pilot.position)
  if(this.wing.visible)for(let side of [-1,1]){
    const p=this.a
    this.actor.b[side===1?'ShoulderL':'ShoulderR'].getWorldPosition(p)
    this.root.worldToLocal(p)
    for(let j of [.14,.43,.72,.923]){
      const mid=this.b.set(mix(p.x,side*.38+s.bank*.42,stretch),mix(p.y,2.27,stretch),mix(p.z,(j-.5)*.375,stretch))
      if(this.straps.visible)band(p,mid,.0148,(j-.434)*.024)
      else thread(p,mid)
      for(let i=0;i<=6;i++){
       let u=(side===1?cells-i:i)/cells
       const dest=this.c.fromArray(surface(u,j,-1)).applyMatrix4(this.wing.matrix)
       thread(mid,dest)
      }
    }
    if(this.straps.visible){
     const grip=this.grip.set(-side*.014,-.086,.042)
     this.actor.b[side===1?'HandL':'HandR'].localToWorld(grip)
     this.root.worldToLocal(grip)
     const left=this.left.copy(grip);left.z-=.072;left.y-=.009
     const right=this.right.copy(grip);right.z+=.069;right.y+=.007
     const top=this.mid.copy(grip);top.y+=.223;top.x-=side*.032
     band(left,right,.018);band(left,top,.011,.007);band(right,top,.011,-.007)
     const junction=this.b.set(mix(grip.x,side*.561+s.bank*.43,stretch),mix(top.y,2.57,stretch),grip.z-.14*stretch)
     band(top,junction,.005)
     for(let m of [.071,.154,.242]){
       const dest=this.c.fromArray(surface(side===1?1-m:m,.053,-1)).applyMatrix4(this.wing.matrix)
       thread(junction,dest)
     }
    }
  }
  if(this.straps.visible)this.belts.needsUpdate=true
  this.wires.material.opacity=.737*(1-range(.0,.72,release))
  this.wires.geometry.setDrawRange(0,ptr);this.lines.needsUpdate=true
 }
}
