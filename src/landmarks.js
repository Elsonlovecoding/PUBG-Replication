import {PI,sin,cos} from './math.js'
import {STONE,IRON,CLAD,GLASS,WOOD} from './geometry.js'
import {shell,posts} from './profiles.js'

// Local plans built from the footprint on the chart. The collision system
// shares the foundation, shell and observation platform dimensions.
export function cooling(k,p,near){
 const {y,w,h}=p,n=near?48:24
 const rust=0x934331,pale=0xc6c0ac,stone=0x989688,dark=0x313736
 const T=(a,b,r,s,t,m=STONE,c=false)=>k.tube([0,y+a,0],[0,y+b,0],r,s,t,m,n,c)
 const at=(i,v,r)=>[r*cos(i*PI/18),y+v,r*sin(i*PI/18)]
 for(let i=1;i<shell.length;i++){
  const [a,r]=shell[i-1],[b,s]=shell[i]
  const tint=a>=.95||a>=.8&&b<=.873?rust:a>=.73?pale:stone
  T(a*h,b*h,w*r,w*s,tint)
  if(near&&a>=.14&&a<.73)T(a*h-.19,a*h+.21,w*r+.1,w*r+.1,0x807f74)
 }
 T(-3,1.82,w*.512,w*.505,0x777770,STONE,true)
 T(1.78,h*.089,w*.478,w*.438,0x393b37)
 T(h*.086-.46,h*.086+.58,w*.467,w*.467,pale)
 for(let j=0;j<36;j++){
  const a=at(j,1.69,.484*w)
  k.beam(a,at(j+1.01,h*.086,.456*w),.62,stone,STONE,6)
  if(near)k.beam(a,at(j-1.01,h*.086,.456*w),.57,pale,STONE,6)
 }
 const r=w*.292
 // A dark, recessed safety screen. The grate is deliberately visible from
 // above so a parachute landing never leaves the visitor suspended in air.
 T(h-.98,h,r+.45,r+.45,pale,STONE,true)
 T(h,h+.038,r-.64,r-.64,0x222929,IRON,true)
 for(let i=-11;i<=11;i++){
  const x=i*(r-.75)/12,z=Math.sqrt((r-.68)**2-x*x)
  k.box(x,y+h+.068,0,.124,.094,z*2,dark,IRON)
  if(near||i%3===0)k.box(0,y+h+.072,x,z*2,.13,.106,0x4b4944,IRON)
 }
 if(!near)return
 for(let j=0;j<36;j++){
  k.beam(at(j,h,r+.21),at(j,h+.926,r+.21),.058,dark)
  k.beam(at(j,h+.926,r+.21),at(j+1,h+.926,r+.21),.07,dark)
 }
 for(let m=0;m<2;m++){
  const j=m*18+2
  for(let i=1;i<shell.length;i++){
   const [a,r]=shell[i-1],[b,s]=shell[i]
   const l=at(j,a*h,r*w+.24),u=at(j,b*h,s*w+.24)
   k.beam(l,u,.205,0x706758)
  }
 }
}

export function array(k,p,near){
 const {y,w,h,d}=p
 const oxide=0x724634,iron=0x444847,faded=0xa57252
 for(const u of posts){
  const x=u*w
  for(let i of [-1,1]){
   const z=d*.38*i
   k.box(x,y+.31,z,2.75,3.03,2.47,0x84837c,STONE)
   k.box(x,y+h*.49,z,.64,h,.617,oxide,IRON)
   for(let b=0;b<6;b++){
    let a=y+h*b/6,t=y+h*(b+1)/6
    k.beam([x,a,z],[x,t,-z],.159,iron)
    k.box(x,t,0,.49,.33,d*.8,faded,IRON)
    if(u<.47&&b>0&&b<5){
     k.beam([x,a,z],[x+w*.235,t,z],.167,oxide)
     if(near||i>0)k.beam([x,t,z],[x+w*.235,a,z],.168,iron)
    }
   }
  }
 }
 for(const a of [.34,.66,1]){
  k.box(0,y+h*a-.24,0,w,.5,d,iron,IRON)
  for(let i of [-1,1])k.box(0,y+h*a-.27,d*.5*i,w+.35,.68,.18,faded,IRON)
 }
 for(let j=0;j<4;j++){
  const level=y+h*(.39+j*.159)
  k.box(0,level,-3.14,w,.33,.28,oxide,IRON)
  const count=near?32:16
  for(let i=0;i<count;i++){
   const x=w*((i+.5)/count-.5)
   k.box(x,level+1.75,-3.14,.2,5.28,.192,iron,IRON)
   k.beam([x,level+1.6,-3.14],[x,level+1.6,-6.24],.133,oxide)
   k.box(x,level+1.6,-6.16,1.18,.133,.167,faded,IRON)
   if(near)for(let n=0;n<4;n++)k.box(x,level+.65+n*1.18,-3.17,1.27,.097,.08,iron,IRON)
  }
 }
 for(let x of [-w*.47,0,w*.47]){
  k.box(x,y+h+1.15,3.81,.22,3,.22,oxide,IRON)
  k.column(x,y+h+2.65,3.81,.184,.39,0xef4223,IRON,7)
 }
 if(near)for(let u of [-.235,.235]){
  const x=u*w
  k.box(x,y+h*.171,3.77,.91,h*.34,.142,iron,IRON)
  for(let i=0;i<37;i++)k.box(x,y+i*.396+.31,3.91,.99,.068,.19,0xa98868,IRON)
 }
}

export function steeple(k,p,near){
 const {w,d,y,h}=p,t=h*.71,stone=0xd1bc97
 const edge=0xded2b4,metal=0x435650,dark=0x342c25
 k.box(0,y+t*.5-.8,0,w,t+1.6,d,stone,1,.68)
 k.box(0,y+.23,0,w+.36,1.61,d+.36,0x7b7568,STONE)
 for(const a of [.57,.93,1])k.box(0,y+t*a-.11,0,w+.53,.38,d+.53,edge,STONE)
 for(let i of [-1,1]){
  for(let j of [-1,1])k.box(i*(w/2-.37),y+t/2,j*(d/2-.37),.97,t,.97,edge,STONE)
  for(let j of [-1,1]){
   const dy=t*.733
   k.box(w*.5*i,y+dy,1.17*j,.183,t*.211,1.286,dark,GLASS)
   k.box(1.17*j,y+dy,d*.5*i,1.286,t*.211,.183,dark,GLASS)
   if(near)for(let v=0;v<5;v++){
    const a=y+dy+(v-2)*t*.035
    k.box((w*.5+.087)*i,a,1.17*j,.19,.093,1.312,metal,WOOD)
    k.box(1.17*j,a,(d*.5+.087)*i,1.312,.093,.19,metal,WOOD)
   }
  }
  k.box(i*1.03,y+1.59,d*.5,.26,3.33,.49,edge,STONE)
 }
 k.box(0,y+1.56,d*.5,1.85,3.08,.167,dark,WOOD)
 k.box(0,y+3.24,d*.5,2.88,.28,1.15,metal,IRON)
 for(let j=0;j<4;j++){
  const m=w*.546,n=d*.546,b=y+t
  const ring=[[-m,b,-n],[m,b,-n],[m,b,n],[-m,b,n]]
  k.quad(ring[(j+1)%4],ring[j],[0,y+h,0],null,metal,CLAD,.68)
 }
 k.column(0,y+h-.53,0,.348,.644,0xb8995b,IRON,9)
 k.box(0,y+h+.81,0,.126,1.86,.126,0xd4ae66,IRON)
 k.box(0,y+h+1.16,0,1.12,.147,.121,0xd4ae66,IRON)
}
