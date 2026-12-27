import {roadside} from './roadside.js'
import {site} from './site-mesh.js'
import {cooling,array,steeple} from './landmarks.js'
import {letter} from './signs.js'
import {lightMesh} from './beacon.js'
import {bridges,runway,towns} from './plan.js'
import {height,at,orient,min,max,hypot,abs,cos,sin,PI,mix,rand} from './math.js'
import {Scenery,tint,STONE,IRON,CARGO,WOOD,BEACON,TARMAC,CLAD,GLASS} from './geometry.js'
const cement=0x948f84,steel=0x465453,light=0xc8c1a9,oxide=0x904e34,signal=0xe1b85a,black=0x242929

export function bridge(entry,material){
 const [x,z,u,v,y,w,name]=entry,L=hypot(u-x,v-z),W=w*.5
 const n=Math.ceil(L/48),step=L/n
 const k=new Scenery(),axis=orient((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x))
 k.set(axis)
 k.box(0,y-.767,0,L,1.14,w-.36,cement,STONE)
 k.box(0,y-.072,0,L+.53,.16,w,0x5d5c5a,TARMAC)
 for(let i=0;i<L/12-1;i++)k.box(-L/2+i*12+4,y+.011,0,4.1,.013,.169,0xbbb59d,IRON)
 const truss=L>=450
 for(let s of [-1,1]){
  const edge=s*(W-.192)
  k.box(0,y+.011,s*(W-1.02),L,.016,.127,0xb9b5aa)
  k.box(0,y-.706,edge,L,1.06,.486,steel,4)
  for(let h of [.51,1.014])k.box(0,y+h,edge,L,.116,.126,steel,IRON)
  k.box(0,y+.132,edge,L,.262,.451,cement,STONE)
  for(let j=0;j<=n*12;j++){
   let p=-L/2+step*j/12
   k.box(p,y+.653,edge,.118,.94,.166,steel,4)
   if(j%6===0)k.box(p,y+.941,s*(W-.312),.138,.25,.064,signal,4)
  }
  for(let j=0;j<=n;j++){
   let p=-L/2+step*j
   if(j>0&&j<n){
    k.box(p,y-25.38,edge*.675,2.62,49.58,2.03,cement,STONE,.529)
    k.box(p,y-2.186,edge*.54,3.08,2.43,W+.45,cement,STONE)
    k.box(p,.63,edge*.677,4.26,2.24,3.83,cement,STONE)
   }
   if(truss&&j<n){
    for(let l=0;l<4;l++){
     let from=p+step*l/4,to=from+step/4
     k.box(from,y+5.62,edge,.457,11.24,.431,steel,4)
     k.box(from,y+.851,edge,.626,1.702,.577,steel,4)
     k.box(from,y+10.91,edge,.622,.736,.553,steel,4)
     k.beam([from,y+(l%2?11:.34),edge],[to,y+(l%2?.34:11),edge],.257,steel,4,5)
     let a=(l%2?1:-1)*edge
     if(s===1){
      k.beam([from,y+11,a],[to,y+11,-a],.119,steel,4,4)
      k.box(from,y+11.01,0,.389,.596,w,steel,4)
      for(let side of [-1,1])k.beam([from,y+8.48,a*side],[from,y+11,(a-Math.sign(a)*2.417)*side],.196,steel)
     }
    }
   }
   if(j%2===(s>0?1:0)){
    k.column(p,y,edge,.109,7.44,steel,4,6)
    k.beam([p,y+7.424,edge],[p,y+7.98,edge-1.49*s],.061,steel)
    k.box(p,y+7.976,edge-1.597*s,.36,.168,.83,light,32)
   }
  }
  if(truss){
   k.box(0,y+11,edge,L,.695,.481,steel,4)
   k.box(L/2,y+5.54,edge,.53,11.148,.48,steel,4)
  }
 }
 const mesh=k.mesh(material)
 mesh.name=name
 return mesh
}
export function markings(world,mat){
 const k=new Scenery()
 const [x,z,w,d]=runway
 const y=height(world.grid,x,z)
 for(let i=-1;i<=1;i+=2){
  for(let j=-6;j<=6;j++)k.box(x+i*(w*.5-33),y+.027,z+j*2.69,27,.057,1.22,0xc5c3ad,4)
  k.box(x,y+.024,z+i*(d*.5-.85),w-4,.05,.42,light,IRON)
 }
 for(let j=-11;j<=11;j++)k.box(x+j*36,y+.024,z,18,.05,.758,light,IRON)
 // The ground material now draws the center lines directly on the grade.
 return k.mesh(mat,false)
}
export function prop(k,p,near){
 let {x,y,z,w,h,d,kind,seed}=p
 const randf=rand(seed),s=seed%3
 k.set(p)
 switch(kind){
  case 'van':case 'sedan':case 'freight':roadside(k,p,near);break
  case 'planter':{
   k.box(0,y+.12,0,w,.37,d,0x74695a,STONE)
   k.box(0,y+.302,0,w-.31,.046,d-.31,0x584737,WOOD)
   for(const t of [-1,1]){
    k.box(t*(w-.19)*.5,y+.31,0,.245,.146,d+.046,0xc3af95,STONE)
    k.box(0,y+.31,t*(d-.19)*.5,w-.214,.15,.246,0xc3af95,STONE)
   }
   break
  }
  case 'chapel':case 'jetty':case 'vault':case 'court':case 'range':case 'conveyor':
  case 'wire':case 'ancient':case 'pale':case 'transformer':site(k,p,near);break
  case 'cooling':cooling(k,p,near);break
  case 'arrayTower':array(k,p,near);break
  case 'tower':steeple(k,p,near);break
  case 'control':case 'beacon':lightMesh(k,p,near);break
  case 'walk':
   k.box(0,y+h-.172,0,w,.344,d,0xaba499,16,.63)
   k.box(0,y+h-.086,d*.5-.048,w+.01,.201,.17,0x98917f,10)
   if(near&&w>5){
    let m=Math.floor(w/4.124)
    for(let j=1;j<=m;j++)k.box(w*(j/(m+1)-.5),y+h-.066,d*.5-.04,.021,.199,.198,0x5e544b)
    if(seed%3!==1){
     k.box(0,y+h+.012,d*.221,.68,.025,.365,0x5e6261,4)
     for(let n=-3;n<=3;n++)k.box(.077*n,y+h+.027,d*.221,.043,.018,.285,black)
    }
   }
   break
  case 'entry':
   k.box(0,y+h-.114,0,w,.228,d,seed%2?0xa89b88:0x938b7c,16)
   break
  case 'yard':{
   const col=s===1?0x847957:cement
   k.box(0,y+h*.47,0,w,h*1.13,d,col,s===1?3:1,.54)
   k.box(0,y+h,0,w+.06,.1,d+.06,0xafa89a,10)
   for(const x of [-1,1])k.box((w*.5-.057)*x,y+h*.54,0,.33,h*1.29,.344,seed%2?0x844835:0x776b57,7)
   break
  }
  case 'bench':
   for(let side of [-1,1]){
    k.box(side*w*.366,y+.224,0,.091,.446,d*.756,steel,4)
    k.box(side*w*.366,y+.704,-.299,.057,.632,.064,steel,4)
   }
   for(let i=0;i<4;i++)k.box(0,y+.491,(i-1.5)*.163,w,.082,.151,0x895b3a,WOOD)
   for(let i=0;i<2;i++)k.box(0,y+.744+i*.163,-.248,w,.151,.086,0x9e7557,WOOD)
   break
  case 'bin':
   k.box(0,y+h*.49,0,w,h*.86,d,s===1?0x5e7572:0x4b6249,4)
   k.box(0,y+h*.977,0,w+.076,.142,d+.058,0x393f39,4)
   k.box(w*.237,y+.82,d*.51,.32,.17,.021,0xd6c6a9,1)
   if(near)for(let l of [-1,1])for(let z of [-1,1])k.box(l*w*.39,y+.085,z*d*.37,.169,.173,.079,black)
   break
  case 'cabinet':
   k.box(0,y+.15,0,w+.16,.43,d+.157,cement,STONE)
   k.box(0,y+h*.56,0,w,h*.83,d,0x778080,IRON)
   k.box(0,y+h,0,w+.071,.071,d+.086,steel,IRON)
   k.box(0,y+h*.59,d*.5,.016,h*.81,.023,steel,IRON)
   if(near)for(let i=0;i<5;i++)k.box(-.281,y+.488+i*.077,d*.5+.023,.38,.03,.048,black,IRON)
   break
  case 'townSign':
  case 'streetSign':{
   const large=kind==='townSign',length=large?2.88:1.327,high=large?.828:.364
   for(let u of large?[-.96,.96]:[0])k.column(u,y-.1,0,.056,h+.09,steel,4,6)
   k.box(0,y+h,0,length,high,.112,steel,4)
   if(near)for(let side of [-1,1]){
    letter(k,0,y+h,.067*side,length,high,large?p.town:48+p.seed%8,side)
    if(large&&side<0)k.quad([-1.334,y+h+.354,-.073],[-1.203,y+h+.354,-.073],[1.334,y+h-.359,-.073],[1.203,y+h-.359,-.073],0xc33f32,4)
   }
   break
  }
  case 'quay':
   k.box(0,y+1,0,w,2,d,cement,20)
   // Hanging fenders on the exposed faces of both finger piers.
   if(near&&w<40)for(let b of [-1,1])for(let j=-4;j<=4;j++){
    const side=b*w/2
    k.box(side,y+.54,j*12,1.034,2.71,1.31,black,IRON)
    k.box(side+b*.329,y+.54,j*12,.451,2.98,.63,0x393b37,IRON)
    for(let t of [-1,1])k.box(side+b*.201,y+.54+t*.961,j*12,.72,.158,1.38,steel,IRON)
   }
   for(let a of [-1,1])for(let b of [-1,1]){
     k.box(a*(w/2-2),y-25,b*(d/2-2),3,51,3,cement,STONE)
     k.column(a*(w/2-2),y+2,b*(d/2-2),.31,.56,black,IRON)
   }
   for(let i=0;i<w/8;i++)k.box(i*8-w/2+2,y+1.52,d*.5+.04,2.44,.62,.15,i%2?signal:black,IRON)
   break
  case 'container':{
   const col=[0x596962,0x96503a,0x486477,0x9f673e,0x777c72,0x974335,0xbda677,0x536a7b][seed%8]
   k.box(0,y+h/2,0,w,h,d,col,near?CARGO:0)
   if(near){
    for(let end of [-1,1]){
     k.box(0,y+h-.041,end*d/2,w,.13,.106,tint(col,.72),IRON)
     k.box(0,y+.054,end*d/2,w,.114,.117,tint(col,.61),IRON)
     for(let j of [-.8,-.23,.23,.8])k.box(end*w/2,y+h*.5,j,.115,h-.21,.06,0xb1ad95,4)
     k.box(-w*.37,y+1.82,end*(d*.5+.016),1.43,.724,.052,tint(col,.61),IRON)
     letter(k,-w*.37,y+1.82,end*(d*.5+.049),1.393,.692,towns.length+(p.x<0?8:9),end)
     k.box(w*.371,y+1.617,end*(d*.5+.018),.53,.589,.047,0xb89646,IRON)
     for(let j of [-1,1]){
      k.box(j*(w*.5-.097),y+h*.5,end*d*.5,.17,h,.13,tint(col,.78),IRON)
      k.box(end*w*.5,y+.867,j*.512,.14,.084,.485,light,IRON)
     }
    }
   }
   break
  }
  case 'pipe':{
   for(let side of [-1,1]){
    let z=side*.341,py=y+.296,rad=side>0?.202:.145
    k.tube([-w*.5,py,z],[w*.5,py,z],rad,rad,side>0?0x787e70:0x9c6337,IRON,near?12:6)
    if(near)for(let n=-2;n<=2;n++){
      let a=n*2.23
      k.tube([a-.08,py,z],[a+.08,py,z],rad+.043,rad+.043,steel,IRON,12)
    }
   }
   k.box(0,y+.061,0,w,.148,.194,steel,IRON)
   for(let j=-4;j<=4;j++)k.box(j*1.15,y+.094,0,.09,.063,1.29,steel,IRON)
   break
  }
  case 'barrier':{
    for(let i of [-1,1]){
     k.quad([-w/2,y+h*.27,i*d*.5],[w/2,y+h*.27,i*d*.5],[w/2,y+h*.72,i*.145],[-w/2,y+h*.72,i*.145],cement,STONE,.73)
     k.quad([i*w/2,y+h*.27,-d*.5],[i*w/2,y+h*.27,d*.5],[i*w/2,y+h*.72,.145],[i*w/2,y+h*.72,-.145],cement,STONE)
    }
    k.box(0,y+h*.103,0,w,h*.334,d,0x7e796e,STONE)
    k.box(0,y+h*.861,0,w,h*.287,.29,0xb6afa1,STONE)
    if(near){
     for(let i of [-1,1])for(let j of [-1,1])k.box(i*(w*.5-.229),y+h*.847,j*.149,.267,.118,.027,j>0?signal:oxide,4)
     for(let i of [-1,1])k.box(i*(w*.286),y+h+.005,0,.173,.016,.135,steel,IRON)
    }
    break
  }
  case 'tank':
  case 'waterTower':{
   const tower=kind==='waterTower',r=w*.5
   if(tower){
    for(let a of [-1,1])for(let b of [-1,1]){
     k.beam([a*r,y-1,b*r],[a*r*.77,y+h-4,b*r*.77],.148,steel)
     k.beam([a*r,y,b*r],[a*r*.83,y+h-5,-b*r*.86],.073,steel)
    }
    k.tube([0,y+h-6.3,0],[0,y+h-4,0],.84,r*1.5,oxide,4,12)
    k.column(0,y-1,0,.176,h-4.9,0x736758,IRON,9)
   }
   const h0=tower?y+h-4:y-1,n=near?24:12,R=tower?r*1.5:r
   k.column(0,h0,0,R,y+h-h0,tower?0x7a7062:0xafaa98,4,n)
   k.tube([0,y+h,0],[0,y+h+.69,0],R*1.045,.13,railColor(seed),4,n)
   if(!tower)k.column(0,y-.234,0,R*1.035,.549,cement,STONE,n)
   if(near){
    for(let i=1;i<5;i++)k.column(0,mix(h0,y+h,i/5),0,R+.038,.083,steel,4,n)
    k.column(0,y+h-.383,0,R+.018,.244,tower?oxide:0x79604f,4,n)
    k.column(0,y+h+.62,0,.189,.4,steel)
    k.column(0,y+h+.989,0,.269,.116,0x797b70)
    if(!tower){
     // Service risers, flanges, a ladder and valve wheel beside the seam.
     const clr=seed%2?0x75604c:0x526766
     for(let i of [-1,1]){
       const p=i*.578,offset=R+.113
       k.column(p,y+.64,offset,.092,h-.381,clr,4,9)
       for(let j of [.79,h*.483,h-.62])k.column(p,y+j,offset,.132,.178,steel,4,9)
       for(let u of [.689,h+.236])k.beam([p,y+u,R-.952],[p,y+u,offset],.113,clr,4,9)
       k.column(i*.315,y-.18,-R-.164,.041,h+.836,steel,4,6)
     }
     for(let j=.379;j<h+.76;j+=.341)k.beam([-.315,y+j,-R-.164],[.315,y+j,-R-.164],.027,steel)
     k.beam([.578,y+1.36,R+.07],[.578,y+1.36,R+.39],.053,steel)
     const wheel=a=>[.578+cos(a)*.19,y+1.36+sin(a)*.19,R+.352]
     for(let j=0;j<12;j++){
       k.beam(wheel(j*PI/6),wheel((j+1)*PI/6),.023,oxide,4,4)
       if(j%4===0)k.beam([.578,y+1.36,R+.352],wheel(j*PI/6),.017,oxide)
     }
     k.box(0,y+2.69,R+.012,.792,.576,.047,0x4a5a5a,IRON)
     for(let i=0;i<3;i++)k.box(0,y+2.53+i*.136,R+.045,i?.61:.27,.073,.018,light,IRON)
    }
   }
   break
  }
  case 'stack':
   for(let j=0;j<9;j++)k.tube([0,y+j*h/9,0],[0,y+(j+1)*h/9,0],w*(.58-j*.029),w*(.58-(j+1)*.029),j%2?light:oxide,4,near?18:9)
   k.column(0,y+h,0,.969,.118,black,4)
   break
  case 'crane':{
   const c=0xbb7d35
   for(let side of [-1,1]){
    for(let j of [-1,1])k.beam([4.1*side,y,4.1*j],[2.2*side,y+11,2.2*j],.54,c)
    if(near){
     for(let j of [-1,1]){
      k.box(4.1*side,y+.287,4.1*j,.948,.59,.958,steel,IRON)
      k.column(4.011*side,y+.747,j*4.011,.542,.23,black,IRON,7)
      k.column(4.411*side,y+.561,4.411*j,.096,.143,light,IRON,6)
     }
     for(let j=0;j<5;j++)k.beam([2.5*side,y+11+4.5*j,.16*j],[-2.5*side,y+15.5+4.5*j,.16*j+.17],.119,c,IRON,5)
     k.column(2.5*side,y+34.09,1,.149,.36,0xff4729,BEACON,6)
    }
    k.beam([2.5*side,y+10,0],[2.5*side,y+34,1],.44,c)
    k.beam([2.5*side,y+10,1],[2.5*side,y+24,10],.51,c)
    k.beam([2.5*side,y+24,-16],[2.5*side,y+34,1],.093,steel)
    k.beam([2.5*side,y+24,31],[2.5*side,y+34,1],.094,steel)
    for(let j=0;j<12;j++){
     let u=j*4-16
     k.beam([2.5*side,y+24+(j%2)*2.9,u],[2.5*side,y+24+(1-j%2)*2.9,u+4],.137,c)
    }
   }
   k.box(0,y+10,0,9,2,9,steel,4)
   k.box(0,y+24,8,5.68,1.01,48,c,4)
   k.box(0,y+26.9,8,5.4,.4,48,c,4)
   k.box(0,y+24,-14,6.32,5.33,4.62,steel,4)
   k.box(0,y+22.53,4.1,5.38,2.92,5,c,4)
   k.box(0,y+22.96,4.35,5.41,1.62,4.94,0x344449,GLASS)
   k.beam([0,y+24,25],[0,y+9,25],.074,black)
   k.box(0,y+9,25,2.38,.75,.831,c)
   break
  }
  case 'radio':
  case 'radar':{
   for(let a=0;a<3;a++){
    let p=(i,t)=>[cos(i*PI*2/3)*mix(3.17,.25,t),y+h*t,sin(i*PI*2/3)*mix(3.17,.25,t)]
    for(let j=0;j<9;j++){
     let c=j%2?light:oxide
     k.beam(p(a,j/9),p(a,(j+1)/9),.149,c)
     k.beam(p(a,j/9),p(a+1,(j+1)/9),.081,steel)
     k.beam(p(a,j/9),p(a+1,j/9),.084,c)
    }
    if(near)k.beam(p(a,.84),[cos(a*TAU3)*13,y,sin(a*TAU3)*13],.021,steel)
   }
   if(kind==='radio'){
    for(let i of [0,1,2])k.box(i-1,y+h-i*3,0,.58,3,1.03,0xdedbcd,4)
    k.column(0,y+h,0,.13,4,steel,IRON)
    k.column(0,y+h+4,0,.31,.62,0xff3d17,BEACON)
   }else{
    k.tube([0,y+h-4,0],[0,y+h,0],5.99,6.7,light,4,18)
    k.tube([0,y+h,0],[0,y+h+3.9,0],6.7,5.36,light,1,18)
    k.tube([0,y+h+3.9,0],[0,y+h+5.91,0],5.36,2.12,light,1,18)
   }
   break
  }
  case 'wall':k.box(0,y+h*.5-.15,0,w,h+.3,d,cement,1,.56);k.box(0,y+h+.021,0,w+.089,.11,d+.11,light,STONE);break
  case 'fence':
   for(let j=-4;j<=4;j++)k.box(w*j/8,y+.48,0,.116,h+.56,.12,0x726044,3)
   for(let t of [.42,.97])k.box(0,y+t,0,w,.155,.097,0x968161,3)
   break
  case 'pole':
  case 'lamp':{
   let lamp=kind==='lamp'
   k.column(0,y-.57,0,w*.44,h+.57,lamp?steel:0x564535,lamp?4:3,6)
   if(lamp){
    k.beam([0,y+h,0],[0,y+h+.536,1.67],.065,steel)
    k.box(0,y+h+.54,1.78,.44,.18,.915,0x938d7f,4)
    k.box(0,y+h+.427,1.78,.36,.067,.783,0xb5b9b6,32)
   }else{
    k.box(0,y+h-.49,0,.167,.18,2.86,0x514032,3)
    if(near)for(let j of [-1,0,1]){
     k.column(0,y+h-.42,j*1.19,.086,.27,light,4,6)
     if(!p.next)continue
     const [nx,ny,nz,a]=p.next,u=nx-x-sin(a)*1.19*j,v=nz-z+cos(a)*1.19*j
     const ex=u*p.c+v*p.s,ez=v*p.c-u*p.s
     let last=[0,y+h-.19,j*1.19]
     for(let m=1;m<=6;m++){
      let f=m/6,next=[f*ex,mix(y,ny,f)+h-.19-sin(f*PI)*.83,mix(j*1.19,ez,f)]
      k.beam(last,next,.024,black,0,3);last=next
     }
    }
   }
   break
  }
  case 'sign':
   k.column(0,y-.1,0,.063,2.3,railColor(seed))
   k.box(0,y+2.2,0,2.7,.851,.081,0x3c685e,4)
   for(let i=0;i<2;i++)k.box(0,y+2+i*.34,0,i?2.33:1.56,.064,.118,light)
   break
  case 'hay':{
   const half=w*.5,axis=y+h*.462,r=.781,n=near?19:9
   if(!near){k.tube([-half,axis,0],[half,axis,0],r,r-.014,0xb69b59,0,n);break}
   // Store normalized bale-space position in the three vertex tint channels.
   // End rings and lengthwise straw remain attached to each rotated roll.
   const first=k.xyz.length/3
   k.tube([-half+.048,axis,0],[half-.052,axis,0],r,r-.009,0,34,n,false)
   for(const end of [-1,1]){
    k.tube([end*(half-.05),axis,0],[end*half,axis,0],r-.006,r-.049,0,34,n,false)
    k.tube([end*half,axis,0],[end*(half-.041),axis,0],r-.049,.122,0,34,n,false)
    k.tube([end*(half-.043),axis,0],[end*(half-.04),axis,0],.122,.122,0,34,n)
   }
   for(let i=first;i<k.xyz.length/3;i++){
    const a=k.xyz[3*i]-x,b=k.xyz[3*i+2]-z
    k.paint[4*i]=.5+(a*p.c+b*p.s)*.5
    k.paint[4*i+1]=.5+(k.xyz[3*i+1]-axis)*.5
    k.paint[4*i+2]=.5+(b*p.c-a*p.s)*.5
   }
   break
  }
  case 'rock':{
   const n=near?10:6
   const col=tint([0x837d72,0x72746b,0x797265][s],.89+randf()*.24)
   const cut=randf()*.18+.05,lean=randf()*.223-.12
   const ring=(r,t,shift,scatter)=>Array.from({length:n},(_,i)=>{
    const a=(i+shift+randf()*.189)*2*PI/n
    const length=r*(.841+randf()*.298)
    return [(cos(a)*length+lean*Math.max(0,t))*w,y+h*(t+cut*cos(a)+scatter*(randf()-.66)),sin(a)*d*length]
   })
   // Extend the foot into sloping ground. Stagger the facets and let
   // the sunward shoulder tilt so the outcrop has an irregular silhouette.
   const A=ring(.427,-.48-(p.bedding||0)*1.37,0,.236)
   const B=ring(.528,.481,.1,.359),C=ring(.311,.892,-.1,.18)
   const tip=[lean*w,y+h,.019*d]
   for(let j=0;j<n;j++){
    const u=(j+1)%n
    k.quad(A[j],B[j],B[u],A[u],col,18,.74)
    k.quad(B[j],C[j],C[u],B[u],col,18,.91)
    k.quad(C[j],tip,C[u],null,col,18)
   }
   break
  }
 }
}
const TAU3=PI*2/3
function railColor(seed){return seed%2?steel:0x72604f}
