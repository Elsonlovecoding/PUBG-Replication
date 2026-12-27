import {orient,at,sin,cos,TAU,PI} from './math.js'
import {IRON,STUCCO,STONE,WOOD,GLASS} from './geometry.js'

export const turns=4,perTurn=28,steps=turns*perTurn
const dt=TAU/perTurn,rise=.18,section=perTurn*rise
const n=16,rad=3.62,thick=.442,width=(rad+thick*.49)*2*Math.tan(PI/n)
const chalk=0xddd3b8,iron=0x3e4546,brass=0xc99847

// All walking surfaces and wall segments use the same local frames in
// rendering and physics. The open, final half-turn leads to the gallery.
export function lightParts(p,emit){
 const y=p.y+.16,top=y+steps*rise
 const panel=(theta,r,w,d,low,high,kind,color,mat)=>{
   const base=orient(...at(p,r*sin(theta),r*cos(theta)),p.a-theta)
   emit(base,w,d,low,high,kind,color,mat)
 }
 for(let j=0;j<n;j++){
  const angle=j*TAU/n
  for(let level=0;level<turns;level++){
   const base=y+level*section,col=p.kind==='control'?(level===0?p.paint:0xaba99c):level%2===0?chalk:p.paint
   const wall=(lo,hi)=>panel(angle,rad,width,thick,base+lo,Math.min(top-.191,base+hi),'lightWall',col,STUCCO)
   if(level===0&&j===0)wall(2.45,section)
   else if(j%4===2){
    // Deep openings beside the treads, stepping up with the stair.
    const h=j===2?1.16:j===6?2.3:j===10?3.46:.18
    wall(0,h);wall(h+1.28,section)
    for(const side of [-1,1])panel(angle+side*.15,rad,.41,thick,base+h,base+h+1.28,'jamb',col,STUCCO)
   }else wall(0,section)
  }
 }
 for(let j=0;j<steps;j++){
  const a=(j+.5)*dt+.146
  const high=y+(j+1)*rise
  panel(a,2.32,.792,2.215,high-.136,high,'step',0x807769,STONE)
 }
 for(let j=0;j<perTurn;j++){
  const a=(j+.5)*dt+.146
  panel(a,4.056,1.104,1.524,top-.249,top,'balcony',chalk,STONE)
  panel(a,4.689,1.068,.091,top,top+1.085,'galleryRail',iron,IRON)
  if(j<14)panel(a,2.32,.79,2.215,top-.186,top,'floor',0x80796a,STONE)
 }
}
export function lightCollision(c,p){
 const base=p.y+.16,top=base+steps*rise
 c.disc(p,3.927,p.y-.74,base,'foundation')
 c.disc(p,1.257,base,top,'shaft')
 if(p.kind==='control'){
  c.disc(p,1.55,top,top+3.1,'lantern')
  c.disc(p,5.95,top+3.13,top+3.62,'roof')
  c.disc(p,1.61,top+3.62,top+4.97,'unit')
  c.disc(p,.16,top+4.97,top+11.59,'antenna')
  c.box(p,0,.66,5.19,.618,top+5.34,top+6.87,'antenna')
  for(let j=0;j<n;j++){
   const a=j*TAU/n
   const o=orient(...at(p,4.719*sin(a),4.719*cos(a)),p.a-a)
   c.box(o,0,0,1.97,.151,top+1.08,top+3.13,'window')
  }
 }else{
  c.disc(p,1.519,top,top+5.23,'lantern')
  c.disc(p,1.809,top+3.52,top+3.704,'eave')
 }
 lightParts(p,(frame,w,d,lo,hi,kind)=>c.box(frame,0,0,w,d,lo,hi,kind))
}
export function lightMesh(k,p,near){
 const base=p.y+.16,top=base+steps*rise
 k.set(p)
 k.column(0,p.y-.74,0,3.927,.9,0x817c71,STONE,24)
 if(!near){
   for(let i=0;i<turns;i++)k.column(0,base+i*section,0,rad+.172,section,p.kind==='control'?(i?0xaba99c:p.paint):i%2?p.paint:chalk,STUCCO,n)
   k.column(0,top-.25,0,4.808,.25,chalk,STONE,24)
 }else{
   k.column(0,base,0,1.257,top-base,0x73726b,STONE,20)
   // A continuous handrail around the inside edge and scalloped supports.
   let last
   for(let j=0;j<=steps;j++){
     const a=j*dt+.146,pt=[1.368*sin(a),base+.893+j*rise,1.368*cos(a)]
     if(last)k.beam(last,pt,.039,0x785636,WOOD,7)
     if(j%3===0)k.column(pt[0],pt[1]-.93,pt[2],.037,.934,iron,IRON,5)
     last=pt
   }
   lightParts(p,(axis,w,d,lo,hi,kind,col,mat)=>{
    k.set(axis)
    if(kind==='galleryRail'){
     k.column(0,lo,0,.05,hi-lo,iron,IRON,6)
     for(const h of [.312,.723,1.066])k.box(0,lo+h,0,w+.022,.051,.064,iron,IRON)
    }else{
     k.box(0,(lo+hi)*.5,0,w,hi-lo,d,col,mat,.83)
     if(kind==='step'){
      k.box(-w/2+.04,hi+.003,0,.078,.015,d,0xc9c1a0,IRON)
     }
    }
   })
   k.set(p)
   for(let i=0;i<turns;i++){
    for(let j=2;j<n;j+=4){
     const a=j*TAU/n
     k.set(orient(...at(p,3.383*sin(a),3.383*cos(a)),p.a-a))
     const h=base+i*section+(j===2?1.16:j===6?2.3:j===10?3.46:.18)
     k.box(0,h+.016,0,.981,.083,.296,0xbfb49a,STONE)
     for(const side of [-1,1])k.box(.39*side,h+.64,.195,.052,1.24,.084,iron,IRON)
     k.box(0,h+.645,.174,.876,.057,.077,iron,4)
    }
    k.set(p)
    k.box(-2.18,base+i*section+1.953,2.466,.26,.14,.201,iron,4)
    k.box(-2.18,base+i*section+1.709,2.466,.199,.34,.171,0xead5a7,15)
   }
   for(const a of [-1,1]){
     k.box(a*.792,base+1.226,3.839,.127,2.48,.226,iron,IRON)
     k.column(a*.92,base,3.988,.047,2.87,iron,IRON,6)
     k.beam([a*.92,base+2.83,3.976],[a*.92,base+2.61,4.54],.056,iron)
   }
   k.box(0,base+2.558,3.89,1.9,.221,.35,iron,IRON)
   k.box(0,base+2.683,4.13,2.17,.124,.86,0x555e5a,WOOD)
   k.box(0,base+3.384,3.875,.914,.381,.16,iron,IRON)
   for(let n=0;n<=p.number;n++)k.box((n-p.number/2)*.166,base+3.384,3.968,.057,.237,.042,chalk)
   for(let j=0;j<perTurn;j++){
     const a=(j+.5)*dt+.146
     k.beam([3.671*sin(a),top-1.42,3.671*cos(a)],[4.71*sin(a),top-.213,4.71*cos(a)],.071,iron,IRON,5)
   }
 }
 k.set(p)
 if(p.kind==='control')return watchRoom(k,p,near,top)
 // Upper lantern, louvres, copper cap, finial and rotating Fresnel glow.
 k.column(0,top-.435,0,3.997,.211,iron,IRON,24)
 k.column(0,top,0,1.524,1.269,iron,IRON,16)
 k.column(0,top+1.26,0,1.458,2.266,0x5f7c83,19,16)
 for(let i=0;i<12;i++){
  let a=i*PI/6
  k.column(1.461*sin(a),top+1.23,1.461*cos(a),.062,2.331,iron,IRON,5)
 }
 for(let h of [1.23,1.378,2.36,3.45])k.column(0,top+h,0,1.553,.086,h===1.378?brass:iron,4,20)
 k.column(0,top+3.52,0,1.809,.184,iron,IRON,24)
 k.tube([0,top+3.69,0],[0,top+5.23,0],1.786,.183,p.paint,IRON,20)
 k.column(0,top+5.21,0,.105,.967,iron)
 k.column(0,top+6.1,0,.191,.352,brass)
}

// Glazed, outward-raked control room above the last flight of stairs.
function watchRoom(k,p,near,y){
 const rust=0xc65239,white=0xd4d1be,dark=0x343c41
 for(let i=0;i<3;i++)k.column(0,y-17.2+i*section,0,3.972,.297,dark,IRON,n)
 k.tube([0,y-2.327,0],[0,y-.253,0],3.917,5.123,0x777974,IRON,n,false)
 k.tube([0,y-.331,0],[0,y+.02,0],5.326,5.326,dark,IRON,n,false)
 k.tube([0,y-.067,0],[0,y+1.025,0],4.932,4.976,white,IRON,n,false)
 k.tube([0,y+.791,0],[0,y+1.069,0],5.011,5.011,rust,IRON,n,false)
 k.tube([0,y+1.052,0],[0,y+3.203,0],4.891,5.568,0x335666,33,n,false)
 k.column(0,y+3.17,0,5.94,.315,dark,IRON,n)
 k.column(0,y+3.485,0,5.89,.131,white,IRON,n)
 for(let i=0;i<n;i++){
  const a=i*TAU/n,s=sin(a),c=cos(a)
  k.beam([4.91*s,y+.983,4.91*c],[5.61*s,y+3.274,5.61*c],.086,dark,IRON,6)
  if(i%4===0)k.column(5.2*s,y+3.6,5.2*c,.111,.216,0xf44d35,11)
  if(!near)continue
  k.beam([3.8*s,y-2.86,3.8*c],[5.19*s,y-.327,5.19*c],.122,iron,IRON,5)
 }
 k.column(0,y+3.617,0,1.61,1.357,0x767772,IRON,12)
 for(let j=0;j<6;j++)k.column(0,y+4.961+j*1.067,0,.146,1.069,j%2?white:rust,IRON,8)
 k.column(0,y+11.333,0,.19,.257,0xff4525,11)
 k.box(0,y+6.11,.54,5.198,1.421,.371,0x636e69,IRON)
 for(const u of [-1,1]){
  k.box(u*2.52,y+6.122,.554,.204,1.44,.449,rust,IRON)
  k.beam([u*2.016,y+5.641,.517],[0,y+4.307,0],.087,dark)
  k.column(u*3.61,y+3.609,-.132,.048,3.89,dark,IRON,5)
 }
 if(!near)return
 for(let j=0;j<13;j++)k.box(.378*(j-6),y+6.141,.741,.084,1.21,.055,0xa5aca0,IRON)
 k.column(0,y,0,1.315,3.18,0x697072,IRON,n)
 k.column(0,y+.831,0,1.582,.12,0x89857c,IRON,n)
 for(let j=0;j<8;j++){
  const a=j*TAU/8
  k.set(orient(p.x,p.z,-a))
  k.box(0,y+1.369,1.291,.892,.611,.099,dark,IRON)
  k.box(0,y+1.384,1.345,.787,.494,.017,0x163935,GLASS)
  for(let h=0;h<6;h++){
   const u=sin(j*4+h*2.72)*.314,v=y+1.387+cos(h*6.62+j*1.2)*.164
   k.box(u,v,1.358,.053,.023,.008,h===1?0xce7934:0x64b893,15)
  }
  for(let i=0;i<3;i++)k.box(-.208+i*.199,y+.966,1.459,.144,.031,.082,dark,IRON)
  k.box(0,y+3.133,2.583,1.27,.093,.217,0xcabf9c,15)
 }
}
