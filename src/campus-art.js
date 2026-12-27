import {BRICK,STUCCO,IRON,WOOD,STONE,TARMAC} from './geometry.js'
import {letter} from './signs.js'
import {towns} from './plan.js'
import {PI,TAU,sin,cos,min,max} from './math.js'

const ivory=0xd8d6bc,iron=0x39454a,metal=0x888881,teal=0x286578,black=0x272826
export function furniture(k,id,x,y,z,w,h,d){
 const top=y+h*.5
 if(id==='ward'){
  const t=x<0?-1:1
  k.box(x,top-.063,z,2.26,.175,1.014,0xbac0a8,9)
  k.box(x-t*.399,top+.019,z,1.424,.103,1.075,0x4e838a,9)
  k.box(x+t*.809,top+.087,z,.511,.154,.783,ivory,9)
  k.box(x,top-.196,z,2.291,.112,1.037,0x405764,IRON)
  for(const a of [-1,1]){
   k.box(x+1.143*a,top+.187,z,.064,.083,1.053,ivory,IRON)
   for(const u of [-.49,.49])k.column(x+1.143*a,y-h*.5,z+u,.04,.947,metal,IRON,7)
  }
  k.column(x+t*.978,y-h*.5,z-.62,.021,2.237,metal,IRON,7)
  k.box(x+t*.978,top+1.49,z-.62,.04,.046,.406,metal,IRON)
  k.box(x+t*.978,top+1.285,z-.741,.132,.309,.084,ivory,9)
  k.box(x+t*.978,top+1.285,z-.741,.144,.115,.098,teal,1)
 }else if(id==='desk'){
  k.box(x,top-.041,z-.274,w,.085,.623,0xa87c46,WOOD)
  k.box(x,top-.164,z-.532,w-.18,.235,.038,0x94643e,WOOD)
  k.box(x,top-.334,z+.318,w-.15,.067,.426,0x895b30,WOOD)
  k.box(x,top-.101,z+.513,w-.196,.216,.046,0x764927,WOOD)
  for(const t of [-1,1]){
   k.box(x+t*.516,y,z-.386,.051,h,.077,iron,IRON)
   k.box(x+t*.516,y,z+.456,.049,h,.072,iron,IRON)
   k.box(x+t*.516,y-h*.41,z,.071,.07,.946,iron,IRON)
  }
  if(Math.sin(x*75+z*49+y*3)>.1)k.box(x-.16,top+.016,z-.31,.31,.021,.24,ivory,0,.8,.17)
 }else if(id==='backboard'){
  k.box(x,y,z,w,h,d,0xd7cdad,1)
  const i=x>0?1:-1
  k.box(x+i*1.227,y+.316,z,2.41,.134,.127,iron,IRON)
  k.beam([x,y+.189,z],[x+i*2.41,y+2.54,z],.065,iron)
  for(const t of [-1,1]){
   k.box(x-i*.072,y-.154+t*.211,z,.021,.039,.584,0x913824,4)
   k.box(x-i*.072,y-.154,z+t*.283,.021,.443,.039,0x913824,4)
  }
  const p=(j,r=.244,t=0)=>[x-i*.343+r*cos(j*TAU/16),y-.36+t,z+r*sin(j*TAU/16)]
  for(let j=0;j<16;j++){
   k.beam(p(j),p(j+1),.021,0xb34021)
   if(!(j%2))k.beam(p(j),p(j+2,.145,-.38),.006,ivory)
  }
 }else if(['bleacher','board','poolTile','poolStep','apron'].includes(id)){
  const bleacher=id==='bleacher',board=id==='board'
  k.box(x,y,z,w,h,d,bleacher?0xa07046:board?0xc0c8aa:id==='apron'?0xaca48c:0x92b9be,bleacher?WOOD:board||id==='apron'?STONE:21,.68)
  if(id==='poolStep'||bleacher)k.box(x,top+.005,z+(z<0?1:-1)*(d*.5-.056),w,.012,.083,bleacher?0x4f4340:teal,1)
 }else return false
 return true
}
export function campusArt(k,b,lod){
 const {w,d,y,campus:r,fh,floors}=b,W=w/2,D=d/2,H=floors*fh
 const pool=r==='pool',gym=r==='gym',sport=pool||gym,near=lod===0
 const box=(x,a,z,s,h,t,col=ivory,id=IRON)=>k.box(x,y+a,z,s,h,t,col,id)
 if(lod===2){
  box(0,H,0,w+.117,.166,d+.117,0x52524f,TARMAC)
  return
 }
 // A felt roof with flashing around the top and the stair opening.
 if(!near||sport||r==='lodge')box(0,H+.014,0,w,.044,d,0x555554,TARMAC)
 for(let i of [-1,1]){
  const t=H+(sport?.126:.39)
  box(i*(W-.092),t,0,.269,.064,d+.1,ivory,STONE)
  box(0,t,i*(D-.092),w,.064,.27,ivory,STONE)
  if(!near&&!sport){
   box(i*(W-.12),t-.189,0,.208,.38,d,metal,STONE)
   box(0,t-.189,i*(D-.12),w,.38,.208,metal,STONE)
  }
 }
 if(r==='lodge')return
 const plaque=pool?10:gym?11:r==='hall'?12:13
 box(0,3.035,D+.11,3.98,.749,.19,iron)
 letter(k,0,y+3.035,D+.216,3.79,.681,towns.length+plaque)
 for(let s of [-1,1]){
  const gap=s===1||sport?b.door+.156:0
  for(const dir of [-1,1])box(dir*(w+gap)*.25,.6,s*(D+.025),(w-gap)*.5,.328,.077,0x95523a,BRICK)
  box(s*(W+.024),.6,0,.071,.328,d+.051,0x95523a,BRICK)
 }
 if(r==='hall'){
  // Recessed brick piers and a deep two-tier canopy at the main entrance.
  for(const dir of [-1,1]){
   const x=dir*2.34
   box(x,1.563,D+.26,.446,3.214,.544,0x93452f,BRICK)
   box(x,.372,D+.31,.566,.73,.625,metal,STONE)
   box(x,3.327,D+.372,.581,.218,.784,ivory,STONE)
   box(dir*1.59,1.718,D+.041,.355,.667,.116,0x746144,IRON)
   box(dir*1.59,1.798,D+.103,.178,.035,.018,ivory)
  }
  box(0,3.535,D+1.114,5.647,.22,2.267,0xc2b29d,STONE)
  box(0,3.706,D+1.114,5.798,.116,2.412,0x545044,IRON)
  box(0,3.397,D+1.38,1.117,.062,.308,ivory,15)
 }
 if(!near)return
 if(sport){
  for(let l=-3;l<=3;l++){
   let x=l*(W-.9)/3
   box(x,H-.391,0,.146,.345,d-.29,iron)
   for(let side of [-1,1]){
    box(x,.736,side*(D-.258),.161,1.42,.154,metal)
    k.beam([x,y+H-1.37,side*(D-.29)],[x,y+H-.488,side*(D-2.032)],.073,iron)
    box(x,H-.597,side*3.68,.369,.091,2.137,black)
    box(x,H-.655,side*3.68,.232,.039,2.029,0xd4d5b9,15)
   }
  }
  if(pool){
   for(let side of [-1,1]){
    for(let t of [-1,1]){
     box(t*(W+1.24)*.5,1.01,side*(D-.233),W-1.73,2.031,.046,0xbecec4,21)
     box(t*(W+1.24)*.5,1.037,side*(D-.197),W-1.73,.158,.034,teal)
    }
   }
   for(let i=-1;i<=1;i++){
    const z=i*2.78
    box(0,-1.353,z,13.048,.013,.176,0x205773,21)
    for(let s of [-1,1]){
     box(6.07*s,-1.349,z,.177,.012,.984,teal)
     box(7.189*s,-.804,z,.029,1.134,.181,teal)
     box(7.18*s,-.628,z,.042,.163,1.168,teal)
    }
   }
   for(let x of [-6.3,5.91]){
    for(let i of [-1,1]){
     const p=t=>[x+.319*i,y+.41+.492*sin(t),-4.978-.5*cos(t)]
     for(let j=0;j<8;j++)k.beam(p(j*PI/8),p((j+1)*PI/8),.032,metal)
     k.column(x+i*.319,y-1.361,-4.478,.032,1.773,metal,4,7)
     k.column(x+i*.319,y,-5.478,.033,.413,metal,4,7)
    }
    for(let j=0;j<5;j++)box(x,-1.149+.307*j,-4.456,.63,.049,.055,metal)
   }
   for(let i of [-1,1]){
    const u=-9.28+.616*i
    k.beam([u,y+.998,4.3],[u,y+2.46,1.46],.036,iron)
    for(let j=0;j<8;j++)k.column(u,y+.194+j*.199,4.3-j*.362,.022,.867,iron,4,6)
   }
  }else{
   // Gymnasium hardwood, painted key, center circle, free throw lines.
   box(0,.012,0,w-.67,.023,d-.64,0xbb8852,WOOD)
   box(0,.033,0,.102,.009,12.12)
   const hoop=(x,z,r)=>{
    let p=t=>[x+r*cos(t*TAU/40),y+.042,z+r*sin(t*TAU/40)]
    for(let t=0;t<40;t++)k.beam(p(t),p(t+1),.042,ivory)
   }
   hoop(0,0,1.595)
   for(let i of [-1,1]){
    box(0,.041,6*i,28.1,.008,.104)
    box(14*i,.041,0,.107,.009,12.12)
    box(i*11.7,.031,0,4.51,.01,4.162,0x557875,WOOD)
    for(let side of [-1,1])box(i*11.7,.041,2.08*side,4.53,.008,.103)
    box(i*9.46,.04,0,.091,.008,4.22)
    hoop(i*9.46,0,1.68)
   }
  }
  return
 }
 for(let f=0;f<floors;f++){
  const floor=f*fh,z=-D+3.52
  for(let t of [-1,1]){
   const x=t*(W+2.08)*.5
   box(x,floor+1.643,z+.135,5.349,1.63,.106,0x453523,WOOD)
   box(x,floor+1.643,z+.203,5.175,1.476,.051,0x2c4843,1)
   box(x,floor+.828,z+.21,5.369,.088,.318,0xa69875,WOOD)
   for(let i=0;i<17;i++){
    let u=sin(b.seed+i*3),v=cos(i*7)
    box(x+u*2,floor+1.695+.53*v,z+.232,.078+.295*Math.abs(u),.013,.011,0xc6c7ac,1)
   }
   for(let m of [0,1,2]){
    const q=z+2.16+2.9*m
    box(x,floor+fh-.274,q,2.76,.127,.418,0x999992)
    box(x,floor+fh-.341,q,2.51,.035,.307,0xd4d5c2,15)
   }
   box(t*1.969,floor+.51,(D+z-4.21)/2,.061,1.026,D-z-4.22,0x487373,1)
  }
 }
}
