import {PI,sin,cos,rand,min,max,abs,floor,range} from './math.js'
import {BRICK,STUCCO,TARMAC,GLASS,IRON,TILE,STONE,WOOD,CLAD,tint} from './geometry.js'
import {furniture,campusArt} from './campus-art.js'
import {structures,opening,fireEscape} from './structures.js'
import {towns} from './plan.js'
import {frontage} from './frontage.js'
import {letter} from './signs.js'
const walls=[0xc8b9a4,0xc9b389,0xbcbcb1,0xc3af8e,0x9a6150,0x8f9d9e,0x78887d,0xb5ab93]
const roofs=[0x9f5840,0x95543f,0x76594a,0x824534,0x68675f,0x855d4b,0x7b786a]
const concrete=0x948e81,ivory=0xddd1b5,shadow=0x48443a,rail=0x555348
export function architecture(k,b,lod){
 k.set(b)
 const {w,d,y,fh,floors,rise,kind,door}=b,H=floors*fh,W=w*.5,D=d*.5,top=y+H
 const r=rand(b.seed),metal=door>2,near=lod===0,mid=lod<2
 const ruin=kind==='ruin',mil=kind==='hangar'||kind==='barracks',apart=kind==='flats'
 const school=b.campus,sport=school==='gym'||school==='pool',hospital=b.clinic,port=towns[b.town]?.[6]==='port'
 const brick=kind==='brick'||kind==='factory'||port&&metal
 const pigment=school?sport?0x95664c:0xaa7752:hospital?0xb1876b:brick?0x925643:mil?0x86877a:metal?0x938f82:walls[b.seed%walls.length]
 const wallType=school?22:brick?BRICK:metal?CLAD:22
 const roofCol=mil?0x605f54:metal?0x686b68:roofs[b.seed%roofs.length]
 const roofKind=metal?CLAD:TILE
 const trim=school?0xd6cdc1:metal?0x535549:b.seed%3===1?0xcebfaa:0xe2d9c6
 const pane=b.seed%2?0x292e33:0x1c292e
 if(!near){
  k.box(0,y+(H-1)*.5,0,w,H+1,d,pigment,wallType,.69)
  if(mid){
   k.box(0,y+.07,0,w+.12,.42,d+.12,concrete,STONE)
   k.box(0,y+1.08,D+.036,door,min(fh-.1,metal?4.8:2.2),.076,0x39362e,WOOD)
   for(let i=1;i<floors;i++)k.box(0,y+fh*i,0,w+.1,.16,d+.1,trim,STUCCO)
  }
 }else{
  structures(b,(x,z,width,depth,low,high,what)=>{
   const h=high-low,midY=low+h*.5
   if((school||hospital)&&furniture(k,what,x,midY,z,width,h,depth))return
   if(['roof','wall','unit','chimney','leaf','canopyRoof','post'].includes(what))return
   if(what==='outerStep'||what==='outerLanding'){
    k.box(x,midY,z,width,h,depth,0x6a716b,IRON)
    k.box(x-width*.5+.025,high,z,.054,.014,depth+.007,0xbcb6a4,4)
    if(what==='outerLanding')for(let a of [-1,1])k.column(x+.61,y-.45,z+a*.676,.053,fh+.45,rail,IRON,6)
    return
   }
   if(what==='outerGuard'){
    if(width<1)return
    for(let a of [0,.416,.91]){
     k.beam([-2.34,y+.13+a,z],[2.34,top+a,z],a?.038:.089,rail,4,6)
     k.box(3.032,top+a,z,1.412,.048,.067,rail,4)
    }
    for(let i=0;i<7;i++)k.column(-2.34+.78*i,y+fh*i/6,z,.031,1.047,rail,4,5)
    return
   }
   if(what==='crossrail'){
    for(let v of [.06,.39,h])k.box(x,low+v,z,.069,.056,depth,rail,IRON)
    for(let u of [-.43,0,.43])k.box(x,midY,z+depth*u,.044,h,.046,rail,IRON)
    return
   }
   if(what==='partition')k.box(x,midY,z,width,h,depth,0xbcaf96,1,.69)
   else if(what==='step'){
    k.box(x,midY,z,width,h,depth,0x72624c,WOOD)
    k.box(x-.121,high,z,.054,.034,depth+.02,0xa68e6d,WOOD)
   }else if(what==='guard'||what==='rail'){
    const n=Math.ceil(width/.76)
    k.box(x,high,z,width,.054,.067,rail,IRON)
    k.box(x,low+.38,z,width,.028,.032,rail,IRON)
    for(let i=0;i<=n;i++)k.box(x-width*.5+i*width/n,midY,z,.046,h,.041,rail,IRON)
   }else if(what==='table'||what==='bench'){
    k.box(x,high-.045,z,width,.09,depth,0x83684d,WOOD)
    for(let u of [-1,1])for(let v of [-1,1])k.box(x+u*(width/2-.087),midY,z+v*(depth/2-.09),.076,h-.04,.078,0x514030,WOOD)
    if(what==='table'){
     k.box(x,high-.138,z,width-.092,.143,depth-.093,0x705640,WOOD)
     if(b.seed%4!==0){
      k.box(x+.17,high+.037,z,.421,.073,.285,0x5c5647,9,.95,.22)
      k.box(x+.2,high+.085,z+.076,.295,.054,.276,0xb8aa94,9,.95,.31)
      k.column(x-.37,high,z-.12,.094,.175,0x767670,4)
      k.column(x-.37,high+.175,z-.12,.08,.004,0x38332a,0)
     }
    }else{
     k.box(x,high+.045,z,width-.04,.105,depth-.01,0x736c52,9)
     k.box(x+width*.441,high+.199,z,.068,.436,depth,0x5c4934,3)
    }
   }else if(what==='locker'||what==='crate'){
    const c=what==='crate'?0x9d8260:0x686d60
    k.box(x,midY,z,width,h,depth,c,WOOD)
    for(let side of [-1,1])k.box(x+side*(width*.5-.092),midY,z,.085,h+.036,depth+.036,tint(c,.71),IRON)
    k.box(x,midY,z,width+.04,.081,depth+.042,tint(c,.67),IRON)
    if(what==='locker'){
     k.box(x,midY,z-depth*.5-.006,.024,h,.014,0x282b27,4)
     for(let j of [-1,1]){
      k.box(x+.079*j,midY,z-depth*.5-.022,.045,.186,.044,0x97845c,4)
      for(let l=0;l<3;l++)k.box(x+.221*j,high-.167-.063*l,z-depth*.5-.014,.22,.026,.016,0x2b2c26,0)
     }
    }
   }else{
    const flat=school&&what==='floor'&&high>=top-.1
    k.box(x,midY,z,width,h,depth,flat?0x565353:what==='foundation'?0x898171:0xb7ad9a,flat?TARMAC:what==='foundation'||metal?STONE:STUCCO,.79)
    if((what==='floor'||what==='foundation')&&high<top-.1){
     k.box(x,high+.002,z,width-.02,.007,depth-.015,metal?0x827f77:0x8d765e,metal?STONE:WOOD)
    }
   }
  })
  // Trim, pendant fixtures and small domestic details use no additional draw calls.
  if(!ruin&&!metal){
   for(let l=0;l<floors;l++){
    const low=y+fh*l,yy=low+fh-.207
    k.column(.488,yy-.302,.54,.015,.31,rail,4,5)
    k.tube([.488,yy-.42,.54],[.488,yy-.27,.54],.29,.096,0x465047,4,10)
    k.column(.488,yy-.451,.54,.175,.029,0xe2d7b3,15,8)
    // Interior skirting board and a faded woven runner.
    for(let side of [-1,1])k.box(side*(W-.249),low+.079,0,.06,.15,d-.47,0x665840,3)
    k.box(0,low+.079,-D+.25,w-.49,.145,.053,0x665840,3)
    if(!school&&!hospital&&d>7.9&&b.seed%5!==2){
     let col=[0x775042,0x8c6e51,0x586353,0x66534b][b.seed%4]
     k.box(.293,low+.014,.895,2.467,.013,2.646,col,9)
     k.box(.293,low+.022,.895,2.254,.008,2.431,0xb09875,9)
     k.box(.293,low+.028,.895,2.106,.008,2.287,tint(col,.91),9)
    }
    if(W>4.78){
     let x=W-.244
     k.box(x-.026,low+1.648,1.354,.072,.985,1.237,0x4b4136,3)
     k.box(x-.078,low+1.648,1.354,.039,.816,1.12,0xb4aa8a,1)
     k.box(x-.108,low+1.594,1.354,.019,.432,.92,0x716c54,9)
    }
   }
   // Open, hinged front door, recessed beside the clear opening.
   const p=b.seed%3===1?0x536b61:0x69513c
   const side=b.seed%2===0?1:-1,dx=side*(door*.5+.077)
   k.box(dx,y+1.061,D+.55,.102,2.143,door-.047,p,WOOD)
   for(let i of [.583,1.612])k.box(dx+side*.059,y+i,D+.551,.03,.841,.948,tint(p,1.31),3)
   k.box(dx-side*.092,y+1.055,D+1.019,.083,.056,.196,0xb59a62,4)
   if(kind!=='shop'&&kind!=='garage'){
    k.box(door*.5+.418,y+1.53,D+.04,.423,.286,.105,0x37474f,4)
    for(let j=-1;j<=1;j++)k.box(door*.5+.418+j*.092,y+1.53,D+.093,.036,.154,.019,ivory,1)
   }
  }
 }
 if(rise>0){
  const Y=top+.13,ext=W+.325,over=D+.325
  for(let i of [-1,1]){
   const z=i*over
   const upper=(z)=>kind==='hangar'?Y+rise*Math.sqrt(max(0,1-(z/over)**2)):Y+rise*(1-abs(z)/over)
   let n=kind==='hangar'?10:1
   for(let j=0;j<n;j++){
    const a=z*j/n,c=z*(j+1)/n,h1=upper(a),h2=upper(c)
    k.quad([-ext,h2,c],[ext,h2,c],[ext,h1,a],[-ext,h1,a],roofCol,roofKind,.87)
    for(let u of [-1,1]){
     const x=u*W
     k.quad([x,top,c],[x,top,a],[x,h1,a],[x,h2,c],pigment,wallType,.8)
     if(near)k.beam([u*ext,h1,a],[u*ext,h2,c],.097,rail,WOOD)
    }
   }
   if(mid)k.box(0,Y-.048,z,w+.74,.197,.172,rail,WOOD)
  }
  if(mid){
   k.box(0,Y+rise,0,w+.805,.139,.159,roofCol,4)
   if(!metal&&b.seed%3!==2){
    k.box(-W+.99,Y+rise+.17,.65,.56,1.51,.58,0x865743,BRICK)
    k.box(-W+.99,Y+rise+.96,.65,.69,.13,.72,concrete,STONE)
   }
  }
 }else if(!ruin){
  if(!near&&!school)k.box(0,top,0,w+.23,.28,d+.29,0x949287,STONE)
  if(kind==='watch'){
    for(let i of [-1,1])for(let j of [-1,1]){
     k.box(i*(W-.27),top+1.56,j*(D-.27),.129,3.12,.129,rail,4)
     if(near){
      k.beam([i*(W-.27),top+2.19,j*(D-.27)],[i*(W-1.09),top+3.067,j*(D-.27)],.057,rail)
      k.beam([i*(W-.27),top+2.19,j*(D-.27)],[i*(W-.27),top+3.067,j*(D-1.09)],.057,rail)
     }
    }
    k.box(0,top+3.12,0,w+.82,.26,d+.82,rail,4)
    if(!near)k.box(0,top+.44,0,w,.94,d,concrete,1)
    if(mid){
     for(let i of [-1,1]){
      k.box(i*(W-.11),top+.965,0,.275,.09,d+.1,0x6d6760,4)
      k.box(0,top+.966,i*(D-.11),w+.1,.09,.275,0x6d6760,4)
     }
     k.column(-1.08,top+3.22,1.2,.049,2.76,rail,4,6)
     k.column(-1.08,top+5.98,1.2,.105,.21,0xd94b27,11,8)
    }
  }else if(mid){
   k.box(W-1.63,top+.53,D-1.43,1.54,1.04,1.36,0x898c83,4)
   k.box(W-1.63,top+1.11,D-1.43,1.69,.16,1.45,0x535555,4)
   if(near){
    for(let i=0;i<7;i++)k.box(W-1.63,top+.296+.096*i,D-.742,1.337,.049,.046,0x3f4647,4)
    k.column(W-1.63,top+1.19,D-1.43,.482,.05,0x292b28,4,16)
    for(let i=-4;i<=4;i++)k.box(W-1.63+i*.105,top+1.25,D-1.43,.031,.026,2*Math.sqrt(.235-(i*.105)**2),rail,4)
    if(apart||kind==='office'){
     const u=-W+.88,v=D-1.114
     k.column(u,top,v,.047,2.84,rail,4,6)
     for(let i=0;i<4;i++)k.box(u,top+2.73-i*.194,v,1.22+i*.156,.029,.033,rail,4)
     k.beam([u,top+1.73,v],[u+1.59,top+.029,v-.21],.014,rail)
    }
   }
  }
 }
 if(hospital){
  for(let x of [1,-1])k.box(0,top+(near?.021:.167),0,x===1?5.1:1.376,.028,x===1?1.376:5.1,0xad3729,STUCCO)
  if(near)for(let i=0;i<floors;i++)for(const sign of [-1,1]){
   const t=y+i*fh,z=-D+3.419,x=(W+2.25)*.5*sign
   k.box(x,t+.66,z,W-2.31,1.322,.039,0x5f8680,STUCCO)
   k.box(x,t+1.35,z,.96,.036,.047,0xbaafa1,4)
   k.box(x,t+fh-.274,.67,1.74,.113,.446,0x655c4c,4)
   k.box(x,t+fh-.342,.67,1.57,.031,.319,0xd8d7cb,15)
  }
 }
 if(school)campusArt(k,b,lod)
 if(!mid)return
 frontage(k,b,near)
 // The close mesh actually cuts glazing and doors into all four wall faces.
 for(let side=0;side<4;side++){
  const sign=side%2===0?1:-1,front=side<2,span=front?w:d-.48,half=span/2,ex=front?D:W
  const box=(u,z,t,width,hh,dd,c,id=0,ao=.89)=>{
   if(width<.001||hh<.001)return
   if(front)k.box(u,z,sign*(ex+t),width,hh,dd,c,id,ao)
   else k.box(sign*(ex+t),z,u,dd,hh,width,c,id,ao)
  }
  const panel=(u,h,t,sw,sh,c,id)=>{
   let a=u-sw*.5,right=u+sw*.5,low=h-sh*.5,high=h+sh*.5
   let p=(a,z)=>front?[a,z,sign*(ex+t)]:[sign*(ex+t),z,a]
   k.quad(p(a,low),p(right,low),p(right,high),p(a,high),c,id)
   if(id===30){
    // Use the color lanes for coordinates and a stable per-room dimmer.
    const hue=(abs(b.seed+floor(u*23)+side*9+floor(h*7))%75+15)/91
    const start=k.paint.length-16
    for(let i=0;i<4;i++){
     const j=start+i*4
     k.paint[j]=i===1||i===2?1:0;k.paint[j+1]=+(i>=2);k.paint[j+2]=hue
    }
   }
  }
  if(near&&ruin&&side%2===1){
   for(let j=0;j<8;j++){
    let h=.37+r()*2
    box(-half+span*(j+.5)/8,y+h*.5,-.12,span/8,h,.24,pigment,7,.46)
   }
   continue
  }
  for(let l=0;l<floors;l++){
   let yy=y+l*fh,o=opening(b,side,l),hasDoor=!!o
   const n=max(1,floor(span/(sport?5.05:metal?5.8:3.08)))
   const sill=sport?2.173:metal?min(fh-.95,fh*.61):.924,winH=sport?fh-3.21:school?1.883:metal?min(1.44,fh-sill-.28):1.34
   const winW=min(sport?5.37:school?2.134:metal?3.64:kind==='shop'&&l===0?2.33:1.385,span/n-.61)
   const color=l&&!school&&!hospital&&b.seed%4===0&&!metal&&!brick?tint(walls[(b.seed+3)%walls.length],1.02):pigment
   const partition=(a,b,base=0,high=fh)=>box((a+b)*.5,yy+(base+high)*.5,-.12,b-a,high-base,.24,color,wallType,l?.917:.72)
   let prev=-half
   let slots=[]
   if(hasDoor)slots.push({a:o.x-o.w*.5,b:o.x+o.w*.5,isDoor:true})
   for(let i=0;i<n;i++){
    const xc=-half+span*(i+.5)/n
    if(hasDoor&&abs(xc-o.x)<o.w*.5+winW*.5+.42)continue
    if(metal&&!school&&!l&&side===0&&abs(xc)<door+.417+winW*.5)continue
    slots.push({a:xc-winW*.5,b:xc+winW*.5})
   }
   slots.sort((a,b)=>a.a-b.a)
   for(let {a,b:end,isDoor} of slots){
    let xc=(a+end)*.5
    if(near){
     partition(prev,a);prev=end
     if(isDoor){
      let dh=o.h
      partition(a,end,dh)
      for(let x of [a,end])box(x,yy+dh*.5,-.076,.105,dh,.346,shadow,WOOD)
      box(xc,yy+dh,-.073,o.w+.183,.131,.351,shadow,WOOD)
      if(!metal&&!l){
       box(0,yy+dh+.247,.443,door+.815,.112,1.02,rail,IRON)
       box(0,y-.117,.428,door+.78,.173,.89,concrete,STONE)
       if(kind!=='shop'){
        for(let side of [-1,1]){
         const x=(door*.5+.233)*side
         k.beam([x,y+2.18,D+.038],[x,y+dh+.211,D+.886],.041,rail,4)
         k.box(x,y+dh+.157,D+.457,.054,.066,.872,rail,4)
        }
       }
      }
      continue
     }
     partition(a,end,0,sill);partition(a,end,sill+winH)
     let h=yy+sill+winH*.5
     for(let x of [a,end])box(x,h,-.011,.118,winH+.131,.18,trim,1)
     for(let sy of [sill,sill+winH])box(xc,yy+sy,-.002,winW+.197,.117,.28,trim,1)
     box(xc,h,-.093,.054,winH,.062,shadow,4)
     box(xc,h+.203,-.098,winW,.044,.06,shadow,4)
     if(school){
      for(const i of [-1,1])box(xc+winW*i*.251,h,-.094,.049,winH,.061,shadow,4)
      if(sport)for(const i of [-1,1])box(xc,h+winH*i*.27,-.097,winW,.059,.067,shadow,4)
     }
     if(b.seed%3===0&&!metal&&!apart&&!school&&!hospital)for(let pos of [a-.235,end+.235]){
      box(pos,h,.08,.343,winH,.066,0x596458,WOOD)
      for(let n of [-1,1])box(pos,h+.455*n,.116,.353,.065,.021,0x384238,4)
     }
     box(xc,yy+sill-.086,.089,winW+.223,.102,.35,concrete,10)
     if((b.seed+l+floor(xc))%4===0&&!metal&&!school&&!hospital){
      for(let dx of [-1,1])panel(xc+dx*winW*.359,h,-.257,winW*.265,winH,dx<0?0xb2a386:0xa59775,9)
     }
     if((b.seed+l+side+floor(a))%6===0)panel(xc,h,-.119,winW,winH,pane,30)
    }else if(isDoor&&l){
     panel(xc,yy+o.h*.5,.026,o.w,o.h,0x2b343a,0)
    }else if(!isDoor){
     panel(xc,yy+sill+winH*.5,.046,winW,winH,pane,(b.seed+l+side+floor(a))%3===0?30:GLASS)
     panel(xc,yy+sill-.046,.05,winW+.123,.107,trim,1)
    }
   }
   if(near)partition(prev,half)
   if(near&&l)box(0,yy,.025,span+.06,.155,.139,trim,1)
   if(l&&side===0&&(apart||kind==='house'||kind==='office'||kind==='shop')&&!near){
    box(W-2.46,yy,.563,3.81,.23,1.21,concrete,1)
    box(W-2.46,yy+.54,1.17,3.81,.56,.08,rail,4)
   }
  }
  if(near&&!ruin){
   const baseCol=metal?0x646761:b.seed%4===1?0x817763:0x99917f
   const skirt=(x,w)=>{
    box(x,y+.191,.023,w,.416,.079,baseCol,10,.66)
    box(x,y+.421,.047,w,.057,.117,tint(baseCol,1.167),10)
   }
   if(opening(b,side,0)){
    const gap=door+.18
    for(let p of [-1,1])skirt(p*(span+gap)*.25,(span-gap)*.5)
   }else skirt(0,span)
   if(front&&!metal){
    for(let p of [-1,1]){
     box(p*(half-.155),y+H*.5,.019,.308,H,.051,tint(pigment,.884),wallType)
     for(let l=0;l<floors;l++)for(let j=0;j<4;j++)box(p*(half-.125),y+fh*(l+j*.25)+.38,.042,.254,.045,.035,0x9a937c,1)
    }
   }
   box(half-.198,y+H*.49,.081,.088,H,.096,rail,4)
   box(0,top-.09,.032,span,.145,.139,trim,1)
   if(hospital&&side===0){
    box(0,y+2.821,.11,4.31,.679,.19,0x954433,4)
    letter(k,0,y+2.821,D+.225,4.247,.601,towns.length+14)
    for(const sign of [-1,1]){
     box(sign*(W-1.345),y+H-.468,.158,1.17,.349,.083,0xa33a2d,1)
     box(sign*(W-1.345),y+H-.468,.162,.349,1.17,.083,0xa33a2d,1)
    }
   }

  }
 }
}
