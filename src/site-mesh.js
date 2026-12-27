import {PI,TAU,sin,cos,rand,max,abs} from './math.js'
import {IRON,STONE,WOOD,CLAD,BRICK,STUCCO,TARMAC} from './geometry.js'
import {siteParts,cupola} from './site-parts.js'
const salt=0xc8c2ad,iron=0x474d49,wood=0x6a5038,black=0x252925,
 oxide=0x8a482d,gold=0xddad57,moss=0x666746

export function site(k,p,near){
 const {w,d,y,h,kind}=p,W=w*.5,D=d*.5,random=rand(p.seed)
 siteParts(p,(x,z,w,d,a,b,id,col,mat,rise)=>{
  k.box(x,y+(a+b)*.5,z,w,b-a,d,col,mat,.64)
  if(rise){
   for(let v of [-1,1]){
    const top=y+b+rise
    const left=[-W*v,y+b,D*v],right=[W*v,y+b,D*v]
    k.quad(left,right,[W*v,top,0],[-W*v,top,0],moss,STONE,.91)
    k.quad([W*v,y+b,D*v],[W*v,y+b,-D*v],[W*v,top,0],null,0x756f60,STONE)
   }
  }
 })
 const stripe=(x,t,z,w,h,d,col=salt)=>k.box(x,y+t,z,w,h,d,col,IRON)
 const hoop=(x,t,z,r,start=0,angle=TAU,col=salt,size=.042)=>{
  for(let i=0;i<24;i++){
   const pt=j=>[x+r*cos(start+angle*j/24),y+t,z+r*sin(start+angle*j/24)]
   k.beam(pt(i),pt(i+1),size,col,IRON,5)
  }
 }
 switch(kind){
  case 'chapel':{
   const green=0x42635c,edge=0xddcfaf,lead=0x48534e
   stripe(0,7.77,-5.99,w+.59,.197,13.08,lead)
   const pos=([a,r],t)=>[(r+.021)*cos(t),y+a,-5+(r+.021)*sin(t)]
   for(let j=1;j<cupola.length;j++){
    const [a,r]=cupola[j-1],[b,q]=cupola[j],roof=j>4
    k.tube([0,y+a,-5],[0,y+b,-5],r,q,roof?green:j===3?0xcbad83:edge,roof?IRON:STONE,near?48:24,false)
    for(let n=0;n<16;n++){
     const t=n*TAU/16
     if(roof)k.beam(pos(cupola[j-1],t),pos(cupola[j],t),.056,lead)
     if(j===3){
      k.box(r*cos(t),y+9.11,-5+r*sin(t),.087,1.43,.524,0x3f4641,5,.82,t)
      if(near)k.box((r+.052)*cos(t),y+9.14,-5+(r+.052)*sin(t),.081,1.49,.046,edge,STONE,.8,t)
     }
    }
   }
   k.column(0,y+14.23,-5,.28,.37,gold,IRON)
   stripe(0,15.04,-5,.139,1.47,.143,gold)
   stripe(0,15.29,-5,1.07,.139,.139,gold)
   // Remains of the southern entrance. Stone surrounds, leaded panes,
   // stone voussoirs over the door and an oculus in the upper spandrel.
   for(const dir of [-1,1]){
    const x=dir*4.51
    const disc=(t,r,z,col,mat)=>k.tube([x,y+t,D+z],[x,y+t,D+z+.076],r,r,col,mat,near?24:12)
    disc(3.94,.966,.016,edge,STONE)
    k.box(x,y+2.683,D+.059,1.93,2.517,.115,edge,STONE)
    disc(3.94,.733,.082,0x344346,5)
    k.box(x,y+2.792,D+.129,1.461,2.355,.066,0x35474b,5)
    for(const i of [-1,0,1])stripe(x+i*.367,3.029,D+.177,.044,2.827,.057,iron)
    for(const t of [2.332,3.019,3.692])stripe(x,t,D+.179,1.494,.042,.069,iron)
    k.box(x,y+1.484,D+.112,2.271,.243,.386,edge,STONE)
    k.box(dir*4.661,y+.314,D+.079,5.812,.692,.183,0x8d887b,STONE)
    k.box(dir*6.946,y+3,D+.127,.719,6.037,.357,edge,STONE)
    k.box(dir*1.73,y+2.048,D+.116,.41,4.231,.382,edge,STONE)
   }
   k.box(0,y+4.19,D+.162,4.486,.27,.466,edge,STONE)
   for(const [r,z,col] of [[.697,.019,edge],[.498,.104,lead],[.274,.187,0xad8751]])
    k.tube([0,y+5.146,D+z],[0,y+5.146,D+z+.09],r,r,col,STONE,24)
   stripe(0,4.31,-D+.49,.238,4.37,.26,wood)
   stripe(0,5.16,-D+.49,2.54,.247,.251,wood)
   k.box(0,y+1.633,-9.37,2.86,.138,1.154,edge,STONE)
   for(const i of [-1,1]){
    const x=i*(W-.39)
    for(let j=-3;j<3;j++){
     const z=j*4+2
     if(i===1&&j>0)continue
     const point=n=>[x,y+3.606+1.601*sin(PI*n/12),z+1.601*cos(PI*n/12)]
     for(let n=0;n<12;n++){
      const a=point(n),b=point(n+1)
      k.beam(a,b,.411,n===5||n===6?0xb29f82:edge,STONE,6)
     }
     for(const q of [-1,1])k.box(x,y+2.49,z+q*1.558,.847,2.46,.221,edge,STONE)
    }
    for(const z of [-9.67,-.75]){
     k.column(i*3.72,y+.55,z,.629,6,0xb49b7d,STONE,12)
     k.column(i*3.72,y+6.19,z,.728,.311,edge,STONE,12)
    }
    if(!near)continue
    for(const u of [-.29,.29]){
     const xx=i*.776+u
     k.column(xx,y+1.694,-9.45,.102,.335,0xe8cca3,STONE,8)
    }
    stripe(i*1.146,.011,2.26,.049,.015,15.6,0xbb955b)
   }
   k.box(0,y+.005,2.26,2.53,.011,15.7,0x78362c,9)
   break
  }
  case 'vault':
   for(const i of [-1,1]){
    k.box(i*W,y+4.681,0,1.41,.554,13.88,0x7f7a71,STONE)
    stripe(i*(W+.73),4.673,0,.08,.44,5.28,iron)
    for(let n=-3;n<=3;n++)stripe(i*(W+.78),4.679,n*.76,.058,.429,.38,gold)
    for(const u of [-1,1]){
     const x=i*(W+.82)
     k.box(x,y+2.11,u*3.49,.26,4.22,1.36,0x535b4d,CLAD)
     for(let n of [.25,2.09,3.94])stripe(x+i*.157,n,u*3.49,.09,.145,1.36,iron)
     stripe(x+i*.195,1.63,u*3.27,.114,.565,.078,gold)
    }
    stripe(0,1.13,i*3.033,w-.67,.38,.052,0x54665c)
    k.beam([-W,y+3.91,i*2.44],[W,y+3.91,i*2.44],.134,oxide)
   }
   for(let n=-6;n<=6;n++){
    const x=n*10
    k.box(x,y+4.144,0,.49,.612,5.96,0x594f41,STONE)
    stripe(x,3.795,0,.56,.118,1.71,black)
    stripe(x,3.716,0,.34,.047,1.568,0xfbeac1)
    if(near){
     for(let u of [-1,1]){
      k.beam([x,y+2.93,u*2.85],[x,y+4.07,u*1.71],.148,iron)
      stripe(x,1.19,u*2.735,.48,.225,.038,gold)
     }
     for(let z of [-1.79,1.79])stripe(x,.014,z,5.25,.019,.085,0xb3a671)
    }
   }
   for(let x of [-38,0,38]){
    k.box(x,y+h-.49,0,3.48,1.28,2.11,0x847f71,STONE)
    stripe(x,h+.57,0,3.65,.123,2.32,iron)
    for(const s of [-1,1])stripe(x+s*1.52,h+.34,0,.126,.477,2,iron)
    if(near)for(let z of [-1,1])for(let j=0;j<3;j++)stripe(x,h+.206+.119*j,z*.96,2.96,.061,.097,black)
   }
   break
  case 'jetty':
   for(const s of [-1,1]){
    k.box(s*(W-.153),y-.38,0,.46,.91,d,wood,WOOD)
    if(!near)continue
    const n=Math.ceil(d/11)
    for(let j=0;j<=n;j++){
     const z=(d-1.1)*(j/n-.5)
     stripe(s*(W-.287),.47,z,.512,.191,.512,iron)
     if(j===n)continue
     k.beam([s*(W-.22),y-.49,z],[s*(W-.22),y-4.74,z+(d-1.1)/n],.21,wood,WOOD)
     k.beam([s*(W-.22),y-4.74,z],[s*(W-.22),y-.49,z+(d-1.1)/n],.21,wood,WOOD)
    }
   }
   if(near)for(let n=-D+.31;n<D;n+=.51)stripe(0,.007,n,w-.04,.018,.026,0x3e352b)
   break
  case 'court':{
   const t=h+.02
   stripe(0,t,0,.09,.017,15)
   hoop(0,t,0,1.8)
   for(const i of [-1,1]){
    stripe(i*14,t,0,.08,.017,15)
    stripe(0,t,i*7.5,28,.017,.09)
    k.box(i*11.18,y+h+.006,0,5.52,.013,4.9,0x945949,TARMAC)
    hoop(i*8.4,t,0,1.76)
    hoop(i*12.6,t,0,6.74,i>0?PI*.5:-PI*.5,PI)
    stripe(i*8.4,t,0,.084,.016,4.9)
    for(let z of [-2.43,2.43])stripe(i*11.2,t,z,5.6,.016,.08)
    stripe(i*14.6,3.32,0,1.69,.153,.14,iron)
    stripe(i*13.66,3.51,0,.06,.71,.96,black)
    stripe(i*13.61,3.51,0,.055,.565,.812,salt)
    hoop(i*13.36,3.26,0,.26,0,TAU,oxide,.026)
    if(near)for(let j=0;j<10;j++){
     const a=TAU*j/10
     k.beam([i*13.36+cos(a)*.25,y+3.26,sin(a)*.25],[i*13.36+cos(a+.33)*.16,y+2.77,sin(a+.33)*.16],.01,salt)
    }
   }
   break
  }
  case 'range':
   for(let j=0;j<4;j++)k.box(0,y+j+.41,D-5.57-j*.04,w,.99,.33,0x786a52,WOOD)
   for(let i=-3;i<=3;i++){
    for(let j=0;j<2;j++){
     const x=i*8,z=D-10-j*19-(i%2)*1.52
     k.box(x,y+1.371,z-.137,1.144,1.218,.12,0xe4d3ae,1)
     for(let t=0;t<4;t++)k.tube([x,y+1.424,z-.2-t*.018],[x,y+1.424,z-.218-t*.018],.47-.109*t,.47-.109*t,t%2?0xd9cfb1:0x542d23,IRON,12)
    }
    stripe(i*8,3.11,-D+6,.24,.21,7.1,wood)
   }
   break
  case 'conveyor':
   for(const s of [-1,1]){
    k.beam([-W,y+1.18,s*1.58],[W,y+8.48,s*1.58],.26,iron)
    k.beam([-W,y+2.74,s*1.58],[W,y+10.01,s*1.58],.085,oxide)
    for(let i=-10;i<=10;i+=2){
     stripe(i,5.627+i*.33,s*1.58,.111,1.552,.154,oxide)
     if(s===1)stripe(i,5.337+i*.33,0,1.99,.111,2.53,black)
    }
   }
   break
  case 'wire':
   for(let h of [.536,1.34,2.31,3.02])stripe(0,h,0,w,.061,.085,iron)
   for(let i of [-1,1])stripe(i*W,1.57,0,.152,3.58,.152,0x63564a)
   if(near){
    for(let j=-W+.17;j<W;j+=.39)stripe(j,1.68,0,.024,2.548,.024,iron)
    for(let z=.72;z<3;z+=.411)stripe(0,z,0,w,.02,.031,iron)
   }else stripe(0,1.51,0,.133,2.744,.084,iron)
   break
  case 'ancient':case 'pale':{
   if(kind==='pale'&&abs(p.x-111)<62&&abs(p.z+795)<69){
    k.box(0,y+.27,0,w,1.146,d,0x95543f,BRICK,.63)
    k.box(0,y+.09,0,w,.41,d+.046,salt,STONE)
    k.box(0,y+.86,0,w,.14,d+.067,salt,STONE)
    for(const i of [-1,1])k.box(i*(W-.137),y+.91,0,.284,1.79,d-.134,oxide,BRICK)
    for(let t of [1.034,1.518])stripe(0,t,0,w,.057,.069,iron)
    const count=near?26:12
    for(let i=1;i<count;i++)stripe(w*(i/count-.5),1.33,0,.044,.861,.043,iron)
    break
   }
   const old=kind==='ancient'
   k.box(0,y+h*.5-.22,0,w,h+.42,d,old?0x8e8066:0xb6aa93,old?STONE:STUCCO,.59)
   k.box(-W,y+h*.5,0,d+.26,h+.61,d+.18,old?0x8a836c:oxide,old?STONE:BRICK)
   if(!old)k.box(0,y+h,0,w+.04,.136,d+.13,salt,STONE)
   else if(near)for(let j=-W+.46;j<W;j+=.75){
    k.box(j,y+h-.266,0,.725,.57+random()*.49,d+.16,0x8e8870,STONE,.62,random()*.34-.17)
   }
   break
  }
  case 'transformer':
   k.box(0,y+.28,0,w,.88,d,0x838077,STONE)
   k.box(0,y+2.13,0,w*.75,3.32,4.27,0x585e55,CLAD)
   for(let q of [-1,1]){
    k.tube([-4,y+4.03,1.45*q],[4,y+4.03,1.45*q],.58,.58,0x5f5b48,IRON,12)
    if(near)for(let x=-3.86;x<3.9;x+=.267)stripe(x,2.04,2.376*q,.1,2.52,.55,iron)
    for(let j of [-1,0,1]){
     k.column(j*3,y+4,1.42*q,.18,2.61,0x574f40,IRON,7)
     for(let n=0;n<6;n++)k.column(j*3,y+4.68+n*.303,1.42*q,.316,.12,0x46443a,IRON,8)
    }
   }
   break
 }
}
