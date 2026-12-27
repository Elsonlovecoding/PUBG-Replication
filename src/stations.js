import * as T from 'three'
import {sin,cos,abs,hypot,clamp,max,min,height,mix,PI,TAU,at} from './math.js'
import {links,taxiZ} from './airfield.js'
import {runway,towns} from './plan.js'
import {Scenery,WOOD,IRON,BEACON,GLASS} from './geometry.js'
import {overlaps} from './mobility.js'
import {letter} from './signs.js'
const white=0xe1ddc1,yellow=0xf7ba47,black=0x28302e,red=0xc4391c,metal=0x747e79,teal=0x235c66
const two=[-1,1]
const anchor=(v,u=0,t=0)=>{
 const {x,z,yaw}=v.origin,c=sin(yaw),s=-cos(yaw)
 return {x:x+c*u-s*t,z:z+s*u+c*t,c,s}
}
function clear(c,p,w,d,y,h){
 for(const a of c.nearby(p.x,p.z,max(w,d))){
  if(a.top<y+.074||a.bottom>y+h)continue
  if(overlaps(p.x,p.z,p.c,p.s,w*.5+.115,d*.5+.115,a))return false
 }
 return true
}
function paint(k,c,p,a,b,wide,col,level=.039){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=hypot(dx,dz)
 const n=Math.ceil(length/.722)
 const vertex=(u,s)=>{
  const x=mix(a[0],b[0],u)-dz/length*wide*.5*s,z=mix(a[1],b[1],u)+dx/length*wide*.5*s
  return [x,c.terrain(...at(p,x,z))+level,z]
 }
 for(let i=0;i<n;i++)k.quad(vertex(i/n,-1),vertex((i+1)/n,-1),vertex((i+1)/n,1),vertex(i/n,1),col,IRON)
}
function pad(k,c,v){
 const p=anchor(v)
 k.set(p)
 const point=a=>[5.624*cos(a),5.624*sin(a)]
 for(let j=0;j<72;j++)paint(k,c,p,point(j*TAU/72),point((j+1)*TAU/72),.198,white)
 for(let s of two){
  paint(k,c,p,[-2.32,s*1.312],[2.32,s*1.312],.582,yellow)
  for(let i=0;i<5;i++)paint(k,c,p,[5.99*s,.737-i*.381],[6.831*s,.737-i*.381],.16,white)
 }
 paint(k,c,p,[0,-1.171],[0,1.171],.53,yellow)
 for(let i=0;i<12;i++){
  const a=TAU*i/12,x=6.791*sin(a),z=6.791*cos(a)
  const h=c.terrain(...at(p,x,z))
  k.column(x,h-.067,z,.148,.127,black,IRON,10)
  k.column(x,h+.061,z,.094,.068,0x56d9b0,15,10)
 }
}

function shelter(k,c,v){
 for(const u of [-.82,.64,1.68,-2.15]){
  const p=anchor(v,u,3.661),y=c.terrain(p.x,p.z)+.053
  if(!clear(c,p,4.65,1.706,y,2.78))continue
  if(two.some(s=>abs(c.terrain(...at(p,s*2.102,0))-y)>.19))continue
  k.set(p)
  k.box(0,y-.121,0,4.716,.25,1.856,0xa7a599,16)
  c.box(p,0,0,4.716,1.856,y-.291,y,'walk')
  k.box(0,y+2.581,.008,4.692,.109,2.016,teal,IRON)
  c.box(p,0,0,4.692,2.016,y+2.516,y+2.662,'roof')
  k.box(0,y+2.417,-.962,4.621,.211,.096,white,IRON)
  const name=towns.findIndex(a=>a[0]===v.home)
  if(name>=0)letter(k,0,y+2.413,-1.018,1.93,.199,name,-1)
  k.box(0,y+1.309,.761,4.392,2.315,.031,0x446169,GLASS)
  c.box(p,0,.76,4.434,.123,y,y+2.574,'wall')
  for(let j=-2;j<=2;j++)k.column(j*1.091,y,.731,.055,2.627,teal,IRON,7)
  for(const s of two){
   const x=s*2.156
   k.column(x,y,-.751,.057,2.553,teal,IRON)
   k.box(x,y+1.308,0,.049,2.297,1.471,0x567079,GLASS)
   c.box(p,x,0,.136,1.642,y,y+2.566,'wall')
   k.box(x*.548,y+.221,.19,.144,.443,.463,black,IRON)
   k.box(x*.738,y+1.386,.694,.82,1.09,.047,white,IRON)
   for(let n=0;n<8;n++)k.box(x*.738,y+1.759-n*.105,.659,.647,.027,.013,n?metal:teal,IRON)
  }
  for(let i=0;i<4;i++){
   k.box(0,y+.476,.014+i*.14,3.914,.069,.128,0x956845,WOOD)
   k.box(0,y+.586+i*.119,.533,3.914,.107,.061,0x916448,WOOD)
  }
  c.box(p,0,.237,3.914,.608,y,y+.511,'bench')
  c.box(p,0,.533,3.914,.068,y+.447,y+1.039,'bench')
  return
 }
}
function bay(k,c,v){
 const p=anchor(v),bus=v.stop==='bus'
 k.set(p)
 const long=max(4.35,v.spec.length*.5+2.43)-.336
 const tone=bus?yellow:white
 const end=bus?1.51:1.34
 for(let i of two)paint(k,c,p,[long*i,-2.285],[long*i,end],.127,tone)
 paint(k,c,p,[-long,end],[long,end],.122,tone)
 for(let a=-long;a<long-.38;a+=1.691)paint(k,c,p,[a,-2.33],[a+.674,-2.33],.107,tone)
 if(bus)shelter(k,c,v)
}
function landing(k,c,v){
 // A low floating finger where there is room, with bollards, removable
 // fenders, contrasting edge strips and a life ring on the seaward end.
 const d=v.spec
 if(d.float)return false
 const length=clamp(d.length+.576,4.306,8.336)
 for(let s of two){
  const p=anchor(v,-.77,s*(d.width*.5+1.48))
  if(!clear(c,p,length,1.433,-.283,2.215))continue
  if(two.some(t=>c.terrain(...at(p,t*length*.5,0))>-.71))continue
  k.set(p)
  k.box(0,.021,0,length,.528,1.41,0x333f41,IRON)
  c.box(p,0,0,length,1.45,-.35,.39,'jetty')
  const n=Math.ceil(length/.307)
  for(let i=0;i<n;i++)k.box(((i+.5)/n-.5)*length,.321,0,length/n-.015,.124,1.474,i%3===1?0x94704e:0xa17f55,WOOD)
  for(let t of two){
   const u=t*(length*.5-.422)
   k.box(0,.221,t*.752,length,.15,.054,white,IRON)
   k.box(0,.127,t*.778,length,.063,.057,black,IRON)
   k.column(u,.37,t*.517,.071,.217,black,IRON)
   k.column(u,.571,t*.517,.096,.063,metal,IRON)
   k.tube([u-.192,.094,-.787*s],[u+.192,.094,-.787*s],.154,.154,black,0,9)
  }
  const u=-length*.5+.283
  k.column(u,.362,.546*s,.049,1.55,metal,IRON)
  c.box(p,u,.547*s,.139,.184,.379,1.941,'pole')
  const ring=i=>[u+.311*cos(i*TAU/24),1.374+.311*sin(i*TAU/24),.437*s]
  for(let j=0;j<24;j++)k.beam(ring(j),ring(j+1),.077,j%6<2?white:red,IRON,7)
  k.column(u,1.898,.546*s,.073,.092,0xff5934,BEACON)
  return p
 }
}
function numbers(k,x,y,z,sign,n){
 const lines=[[-1,-3,1,-3],[1,-3,1,0],[1,0,1,3],[-1,3,1,3],[-1,0,-1,3],[-1,-3,-1,0],[-1,0,1,0]]
 const strokes={0:'012345',9:'012356',2:'01643',7:'012'}
 for(const i of strokes[n]){
  const [a,b,c,d]=lines[+i]
  k.box(x-sign*(b+d)*1.22,y,z+sign*(a+c)*1.477,abs(d-b)*2.44+.824,.038,abs(c-a)*2.953+.824,white,IRON)
 }
}
function guides(k,y){
 const ink=0xe5a633,cool=0x3387e1
 function stripe(x1,z1,x2,z2,w=.24,col=ink){
  const l=hypot(x2-x1,z2-z1),dx=(z1-z2)*w*.5/l,dz=(x2-x1)*w*.5/l
  const a=y+.034
  k.quad([x1-dx,a,z1-dz],[x1+dx,a,z1+dz],[x2+dx,a,z2+dz],[x2-dx,a,z2-dz],col,IRON)
 }
 function bend(x,z,h,v,r){
  const point=i=>[x+h*r*(1-sin(i*PI/32)),z+v*r*(1-cos(i*PI/32))]
  for(let i=0;i<16;i++)stripe(...point(i),...point(i+1))
 }
 const a=links[0],b=links.at(-1),t=taxiZ
 stripe(a+11,t,b-11,t)
 for(let x of links){
  if(x!==a)bend(x,t,-1,1,11)
  if(x!==b)bend(x,t,1,1,11)
  stripe(x,t+11,x,2441)
  bend(x,2456,1,-1,15)
  if(x!==a)bend(x,2456,-1,-1,15)
  for(let j=0;j<4;j++){
   const z=t+10.53+j*.48
   if(j>1)stripe(x-6,z,x+6,z,.218)
   else for(let i=-6;i<6;i++)stripe(x+i,z,x+i+.58,z,.22)
  }
 }
 for(let x of [0,63,126,341,379,417]){
  const z=x>150?2382:2403
  stripe(x,z,x,t-7)
  bend(x,t,1,-1,7)
  stripe(x-3,z,x+3,z,.371,white)
  if(x>150){
   for(const s of two){
    stripe(x+13*s,z-6,x+13*s,z+23,.276,white)
    stripe(x,z-6,x+13*s,z-6,.235,white)
    stripe(x+13*s,z+23,x+9*s,z+27,.261,white)
   }
   stripe(x-9,z+27,x+9,z+27,.26,white)
  }
 }
 stripe(234,2471,234,2476)
 stripe(456,2471,456,2476)
 stripe(241,2483,449,2483)
 bend(234,2483,1,-1,7);bend(456,2483,-1,-1,7)
 for(let x=a;x<=b;x+=24){
  if(links.some(i=>abs(i-x)<11))continue
  for(let s of two){
   if(s<0&&(x<169&&x>-45||x>282&&x<520))continue
   const z=t+6.51*s
   k.column(x,y-.14,z,.152,.181,black,IRON,6)
   k.column(x,y+.039,z,.097,.082,cool,15,7)
  }
 }
 // Red hatch markings delimit the fuel service lane.
 for(const t of two)stripe(458,2399+t*2,501,2399+t*2,.241,red)
 for(let x=458;x<498;x+=3.53)stripe(x,2397,x+4,2401,.39,white)
}
function airfield(k,c){
 const [x,z,w,d]=runway,y=c.terrain(x,z)
 guides(k,y)
 for(let s of two){
  const u=x-s*(w*.5-64)
  numbers(k,u,y+.038,z-5*s,s,s===1?0:2)
  numbers(k,u,y+.038,z+5*s,s,s===1?9:7)
  for(let j=0;j<5;j++){
   const xx=x+s*(w*.5-125-j*34)
   for(let side of two)for(let a=0;a<(j<2?3:j<4?2:1);a++)
    k.box(xx,y+.03,z+side*(8+a*2.29),16,.049,1.322,0xcec8af,IRON)
  }
  for(let j=-15;j<=15;j++){
   const px=x+29.923*j,pz=z+(d*.5+1.565)*s
   if(s===-1&&links.some(x=>abs(x-px)<10))continue
   k.column(px,y-.171,pz,.141,.25,black,IRON)
   k.column(px,y+.076,pz,.084,.078,j>12?0xf63d32:0xecdbbe,15,9)
  }
 }
}
export function stations(c,units){
 const records=[],berths=[],field=new Scenery()
 const register=(k,p,r)=>{
  if(k.idx.length)records.push({k,x:p.x,z:p.z,r})
 }
 for(const v of units){
  if(!v.stop)continue
  const k=new Scenery(),p=anchor(v)
  if(v.stop==='stop'||v.stop==='bus')bay(k,c,v)
  if(v.stop==='pad')pad(k,c,v)
  if(v.stop==='berth'){
   const pontoon=landing(k,c,v)
   if(pontoon)berths.push(pontoon)
  }
  register(k,p,v.stop==='pad'?797:v.stop==='berth'?431:346)
 }
 airfield(field,c);register(field,{x:runway[0],z:runway[1]},4495)
 return {records,berths}
}
export class Stations{
 constructor(scene,mat,fixtures){
  this.entries=fixtures.records.map(({k,x,z,r})=>{
   const m=k.mesh(mat,true);m.layers.enable(2);scene.add(m)
   return {m,x,z,r}
  })
  fixtures.records.length=0
 }
 update(cam,q){
  for(const e of this.entries){
   const delta=(cam.position.x-e.x)**2+(cam.position.z-e.z)**2
   e.m.visible=delta<e.r*e.r*(q===0?.43:1)&&cam.position.y<e.r*.76
  }
 }
}
