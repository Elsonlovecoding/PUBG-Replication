import {CHROME,PAINT,SEAT,LAMP,RUBBER,steel,alloy,black,vinyl,ivory,amber,red} from './chassis.js'
import {sin,cos,max,min,abs,round,clamp} from './math.js'

export const consoleAxis=[.739,.487,.524]
export function helm(k,d){
 const [x,y,z]=d.seat,rib=d.id==='rib'
 const [dx,dy,a]=consoleAxis
 const wheel=k.wheelCenter=[x+.46,y+.323,z]
 k.bar([x+.731,y+.22,z],wheel,.042,steel,CHROME)
 k.rim(...wheel,.17,.016,0,0x343534,RUBBER,36,1.04)
 k.rim(...wheel,.185,.004,0,alloy,CHROME,36,1.035)
 k.tube([wheel[0]-.042,wheel[1],z],[wheel[0]+.048,wheel[1],z],.066,.056,alloy,CHROME,17)
 k.tube([wheel[0]-.046,wheel[1],z],[wheel[0]-.044,wheel[1],z],.046,.046,black,RUBBER,17)
 // Chartplotter bracket, bevel and sun hood. The screen follows this axis.
 const point=(u,h,w)=>[x+dx+cos(a)*u+sin(a)*h,y+dy+cos(a)*h-sin(a)*u,z+w]
 for(const s of [-1,1]){
  k.quad(point(.01,-.107,s*.307),point(.012,.109,s*.307),point(.146,.108,s*.307),point(.146,-.107,s*.307),vinyl,SEAT)
  k.quad(point(.011,s*.108,-.307),point(.01,s*.108,.307),point(.146,s*.108,.307),point(.146,s*.108,-.307),black,SEAT)
  if(s===1)k.bar(point(-.018,.105,.306),point(-.018,.105,-.306),.009,black,RUBBER)
  k.bar(point(.001,-.102,.304*s),point(0,.105,.304*s),.008,steel,CHROME)
  for(let j=-2;j<3;j++)k.bar(point(.01,j*.034,.289*s),point(-.005,j*.034,.289*s),.009,j===2&&s===1?amber:steel,j===2?LAMP:RUBBER,7)
 }
 for(const u of [.007,.145])k.quad(point(u,-.108,-.307),point(u,.108,-.307),point(u,.108,.307),point(u,-.108,.307),black,SEAT)
 k.quad(point(-.071,.107,-.31),point(-.071,.107,.31),point(.109,.107,.31),point(.109,.107,-.31),vinyl,RUBBER)
 k.box(x+.834,y+.399,z,.239,.076,.482,vinyl,RUBBER)
 const side=rib?1:-1
 const lever=z+.338*side
 k.box(x+.56,y+.182,lever,.314,.261,.115,0x515960,CHROME)
 k.bar([x+.558,y+.253,lever],[x+.663,y+.401,lever],.015,alloy,CHROME)
 k.bar([x+.661,y+.4,lever-.043],[x+.661,y+.4,lever+.043],.035,black,RUBBER,10)
 k.box(x+.66,y+.435,lever,.021,.005,.061,red,PAINT)
 if(rib)return
 // Weatherproof switches and a gimballed compass to port of the helm.
 for(let i=0;i<5;i++){
  const zz=z-.453-i*.05
  k.box(x+.464,y+.4,zz,.049,.024,.038,vinyl,RUBBER)
  k.box(x+.451,y+.413,zz,.012,.004,.022,i===2?amber:alloy,i===2?LAMP:CHROME)
 }
 k.column(x+.72,y+.39,z-.66,.112,.025,black,RUBBER,16)
 k.pod(x+.72,y+.425,z-.66,.112,.064,.112,0x29343d,SEAT,14)
 k.rim(x+.72,y+.442,z-.66,.111,.006,1,alloy,CHROME,21)
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12,u=sin(a),v=cos(a),r=j%3?.088:.07
  k.bar([x+.103*u+.72,y+.456,z-.66+.103*v],[x+r*u+.72,y+.472,z-.66+r*v],.002,j===18?red:ivory,PAINT,4)
 }
 k.bar([x+.651,y+.478,z-.659],[x+.627,y+.462,z-.659],.006,red,PAINT)
}

// The depth profile samples 120 m of real terrain along the bow heading.
// Independent of the map layer, including under bridges and at a shoal.
export function marinePanel(g,s,v,heading){
 const x=v.x,z=v.z,forward=sin(v.yaw),ahead=-cos(v.yaw)
 const sound=u=>max(0,-s.collision.terrain(x+forward*u,z+ahead*u))
 const text=(t,x,y,size,color='#edf3e6')=>{
  g.fillStyle=color;g.font='bold '+size+'px monospace';g.fillText(t,x,y)
 }
 const knots=abs(v.speed)*1.943844,depth=sound(0),shoal=v.spec.draft+.65
 const mint='#87f6c3',blue='#93e4ff',orange='#ff9548'
 g.fillStyle='#143545';g.fillRect(8,8,664,178)
 g.fillStyle='#081820';g.fillRect(12,12,173,170);g.fillRect(497,12,171,170)
 text('SPEED',98,37,24,blue)
 text(knots.toFixed(1),98,95,57,mint)
 text('KNOTS',98,152,22)
 text('DEPTH',582,37,24,blue)
 text(depth.toFixed(1),582,95,57,depth>shoal?mint:orange)
 text('METRES',582,152,22)
 text(String(heading%360).padStart(3,'0')+'°',340,40,39)
 const width=291
 g.fillStyle='#0f2638';g.fillRect(196,78,width,95)
 for(let j=0;j<3;j++){
  g.fillStyle='#28505e';g.fillRect(196,98+34*j,width,2)
 }
 let near=121
 for(let i=0;i<73;i++){
  const a=i*120/72,h=sound(a)
  if(h<shoal)near=min(near,a)
  const y=81+83*clamp(h/25.)
  g.fillStyle=h<shoal?'#bc6132':'#cfa061';g.fillRect(196+i*4,y,4,173-y)
  g.fillStyle=h<shoal?orange:'#fbf5bf';g.fillRect(196+i*4,y,4,3)
 }
 text(near<70?'SHOAL '+round(near)+'m':'120m',435,43,16,near<70?orange:blue)
 text('HDG',234,43,18,blue)
}
