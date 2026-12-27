import {towns} from './plan.js'
import {cos,sin,PI,TAU,rand,min} from './math.js'
import {IRON,FABRIC,BRICK,CLAD,GLASS} from './geometry.js'
import {letter} from './signs.js'
import {balcony} from './structures.js'
const metal=0x494f4e,light=0xe4dcc1,sill=0xb3a88d,soot=0x232727
const fabrics=[0xb96842,0x354f64,0x436f67,0xd8b767,0x94493b,0x7399a3,0x8c654d,0x505847]

// Lightweight attachments share the house's own material and draw call.
// Keep the stoop, the stairwell, both faces of large doors and balcony
// thresholds clear. Shop names and loading signs use the town lettering atlas.
export function frontage(k,b,near){
 const {kind,w,d,seed,y,fh,door,floors,rise}=b
 if(b.campus||b.clinic||kind==='ruin'||kind==='watch')return
 const W=w*.5,D=d*.5,top=y+fh*floors
 const r=rand(seed^235717),accent=fabrics[seed%8]
 const mill=door>2,shop=kind==='shop',flat=kind==='flats'||kind==='office'
 if(rise>0&&kind!=='hangar')roof(k,b,top,W,D,near)
 if(mill){
  loadingBay(k,b,W,D,near)
  return
 }
 if(shop){
  const color=seed%3===0?0x8e342b:seed%3===1?0x2a585d:0x375246
  const width=w*.807,len=width/16
  const left=-width*.5,right=floors>1?W-4.474:width*.5
  const center=(left+right)*.5,board=right-left
  k.box(center,y+2.961,D+.149,board,.64,.24,color,IRON)
  letter(k,center,y+2.957,D+.281,min(5.6,board*.914),.585,towns.length+seed%8)
  for(let i=0;i<16;i++){
   const u=(i-8)*len,t=u+len
   const c=i%2?0xd0c6ad:color
   k.quad([u,y+2.714,D+.067],[t,y+2.714,D+.067],[t,y+2.341,D+1.392],[u,y+2.341,D+1.392],c,FABRIC,.75)
   k.quad([u,y+2.341,D+1.392],[t,y+2.341,D+1.392],[t,y+2.223,D+1.39],[u,y+2.223,D+1.39],c,FABRIC)
   if(near){
    let p=a=>[u+len*(.5+.5*cos(a)),y+2.224-.085*sin(a),D+1.39]
    for(let j=0;j<6;j++)k.quad([u+len*.5,y+2.224,D+1.39],p(j*PI/6),p((j+1)*PI/6),null,c,FABRIC)
   }
  }
  if(near)for(const s of [-1,1]){
   const u=s*width*.494
   k.beam([u,y+2.18,D],[u,y+2.316,D+1.393],.033,soot)
   k.beam([u,y+2.658,D],[u,y+2.319,D+1.393],.028,sill)
   const x=center+.376*s*board
   k.box(x,y+3.317,D+.442,.429,.091,.333,soot,IRON)
   k.box(x,y+3.266,D+.442,.36,.026,.252,light,32)
   k.box(x,y+3.32,D+.21,.082,.058,.483,metal,IRON)
  }
 }else if(near){
  const u=-door*.5-.281
  // Bell, wall mailbox, and a glazed lantern beside the door.
  k.box(u,y+1.181,D+.067,.331,.411,.137,seed%4?metal:accent,IRON)
  k.box(u,y+1.304,D+.142,.277,.029,.019,soot,IRON)
  k.box(u,y+1.231,D+.143,.187,.064,.014,light,IRON)
  k.box(u,y+1.411,D+.08,.357,.054,.197,0x705541,IRON)
  k.box(u,y+2.047,D+.08,.134,.313,.132,soot,IRON)
  k.box(u,y+2.044,D+.178,.097,.227,.104,0xf3dbc1,32)
  for(let i of [-1,1])k.box(u,y+2.047+.121*i,D+.167,.164,.036,.192,metal,IRON)
 }
 if(balcony(b))for(let l=1;l<floors;l++){
  const x=W-2.46,h=y+fh*l,z=D+1.193
  const hue=fabrics[(seed+l*3)%8]
  // A metal or frosted-glass kickboard, and planters outside the rail.
  if(flat||seed%3===0){
   const c=l%2?0x819793:0x7c8986
   k.box(x,h+.334,z,3.709,.487,.043,c,seed%2?IRON:GLASS)
   if(near)for(let dx of [-1.8,-.914,.0,.914,1.8])k.box(x+dx,h+.328,z+.024,.046,.533,.038,metal,IRON)
  }
  if((seed+7*l)%4===0){
   k.box(x-.845,h+.734,z+.169,1.331,.249,.246,0x854f38,BRICK)
   k.box(x-.845,h+.857,z+.169,1.367,.052,.27,0xb77453,IRON)
   if(near)for(let j=0;j<6;j++){
    const u=x-1.39+j*.205
    for(let s of [-1,1]){
     const t=h+.956+.146*r(),color=s===1?0x485f29:0x738933
     k.quad([u,h+.867,z+.137],[u-.085,h+.939,z+.24],[u+.119*s,t,z+.354],[u+.073,h+.938,z+.192],color,FABRIC,.563)
     k.column(u+.026*s,t-.036,z+.26,.058,.064,seed%2?0xd7bb7e:0xc54b46,FABRIC,5)
    }
   }
  }else if((seed+l*11)%5===1){
   // Folded cotton draped over the outside, out of the walking area.
   const n=near?13:3
   for(let j=0;j<n;j++){
    const p=(i,t)=>{
     const u=i/n,a=TAU*(u*3.23+.128*t)
     return [x+.116+u*.941,h+.936-(.772+.067*sin(u*4.15))*t,z+.057+.061*t+sin(a)*.043]
    }
    for(let [a,b,c] of [[0,.77,hue],[.77,.851,light],[.851,1,hue]])k.quad(p(j,a),p(j+1,a),p(j+1,b),p(j,b),c,FABRIC,.877)
   }
  }
  if(near&&flat&&(seed+l*3)%4!==2)dish(k,x-1.969,h+1.524,D,seed+l)
 }
 if(near&&floors>1&&(seed%5===1||flat&&seed%3!==2))aircon(k,-W+1.119,y+fh+.102,D)
 if(near&&!flat&&kind!=='barracks'&&seed%4===2)dish(k,-W+.39,top-.881,D,seed)
}

function aircon(k,x,y,z){
 const ivory=0xb5b3a1
 k.box(x,y,z+.164,.941,.579,.306,ivory,IRON)
 k.box(x+.338,y,z+.324,.171,.533,.029,0x969487,IRON)
 const u=x-.121
 k.tube([u,y,z+.32],[u,y,z+.333],.225,.222,soot,IRON,12)
 for(let j=-4;j<=4;j++){
  const h=j*.048
  k.box(u,y+h,z+.343,2*Math.sqrt(.23*.23-h*h),.021,.025,ivory,IRON)
 }
 k.box(u,y,z+.35,.034,.461,.027,sill,IRON)
 for(let s of [-1,1]){
  k.box(x+s*.31,y-.311,z+.192,.053,.053,.41,metal,IRON)
  k.beam([x+s*.31,y-.294,z+.332],[x+s*.31,y-.52,z+.013],.022,metal)
 }
 k.beam([x-.459,y-.137,z+.116],[x-.572,y-.296,z+.031],.031,ivory)
}

function roof(k,b,top,w,d,near){
 const {seed,rise}=b
 if(near){
  for(let s of [-1,1]){
   const z=s*(d+.397)
   k.box(0,top+.061,z,w*2+.617,.115,.142,metal,IRON)
   k.box(0,top+.112,z,w*2+.687,.036,.169,0x7c7970,IRON)
   const x=s*(w-.213)
   k.beam([x,top+.074,z],[x,top-.309,s*(d+.11)],.059,metal)
   k.column(x,b.y+.13,s*(d+.11),.051,b.fh*b.floors-.421,metal,IRON,7)
   for(let i=0;i<b.floors;i++)k.column(x,b.y+b.fh*i+.74,s*(d+.11),.066,.079,0x665f50,IRON,7)
  }
 }
 if(seed%4===0&&b.door<2)return
 // Flush roof lights are parallel to the two real pitch planes.
 const s=seed%2?1:-1,tile=seed%3===1?0x3c4950:0x43545b
 let columns=b.door>2?min(7,Math.floor(w*.531)):seed%2?2:1
 for(let j=0;j<columns;j++){
  const u=b.door>2?(j-(columns-1)*.5)*2.992:w*.373-(j+.137)*1.856
  const c=(d+.325)*.494
  const p=(a,t,up)=>[u+a,top+.13+rise*(1.-(c+t)/(d+.325))+up,s*(c+t)]
  k.quad(p(-.697,-.891,.039),p(.697,-.891,.039),p(.697,.891,.039),p(-.697,.891,.039),metal,IRON)
  k.quad(p(-.631,-.815,.055),p(.631,-.815,.055),p(.631,.815,.055),p(-.631,.815,.055),tile,GLASS)
  if(near){
   for(const a of [-.654,0,.654])k.beam(p(a,-.851,.065),p(a,.851,.065),.024,sill)
   for(const a of [-.831,.831])k.beam(p(-.654,a,.067),p(.654,a,.067),.023,sill)
  }
 }
}


// A sliding steel door against the inside wall and a loading canopy.
function loadingBay(k,b,W,D,near){
 const {seed,y,fh,door}=b
 const w=door*.5,h=min(5.3,fh-.43)
 const clearance=W-w-.432
 const trim=seed%3===0?0x62767a:seed%3===1?0x856345:0x4a514b
 const depth=min(1.524,.39*h)
 k.box(0,y+h+.14,D+.174,2*min(W-.216,door+.419),.176,.194,metal,IRON)
 for(const s of [-1,1]){
  const width=min(w+.046,clearance)
  if(width<.343)continue
  const u=(w+.19+width*.5)*s
  k.box(u,y+h*.49,D+.098,width,h*.989,.119,trim,CLAD)
  for(const a of [-.49,.49])k.box(u+a*width,y+h*.5,D+.184,.071,h,.076,metal,IRON)
  if(near){
   for(let j=0;j<4;j++)k.box(u,y+.055+j*(h-.14)/3,D+.174,width,.071,.047,metal,IRON)
   k.beam([u-s*width*.464,y+.133,D+.204],[u+s*width*.464,y+h*.634,D+.204],.036,metal,IRON,4)
   k.box(s*(w+.307),y+1.18,D+.217,.046,.397,.109,0x8a8072,IRON)
   k.box(s*(w+.064),y+.834,D+.116,.136,1.739,.154,soot,IRON)
   for(let j=0;j<5;j++)k.box(s*(w+.064),y+.147+j*.344,D+.119,.142,.161,.16,0xc98c26,IRON)
  }
  if(clearance>1.71&&near){
   k.box(u,y+2.371,D+.226,1.16,.681,.099,metal)
   letter(k,u,y+2.371,D+.289,1.111,.639,56+(seed+(s>0?4:0))%8)
  }
 }
 if(h<=2.942||!near)return
 k.box(0,y+h+.053,D+depth*.5,door+.726,.08,depth,0x635c4d,CLAD)
 for(const s of [-1,1]){
  const u=s*(w+.264)
  k.beam([u,y+h-.433,D+.186],[u,y+h+.03,D+depth*.87],.047,metal,IRON)
  k.box(s*w*.504,y+h-.04,D+.571,.631,.129,.246,metal,IRON)
  k.box(s*w*.504,y+h-.109,D+.571,.557,.043,.179,0xe4d6b3,32)
 }
}

function dish(k,x,h,z,seed){
 // Annular strips around a tilted paraboloid, with a feedhorn and bracket.
 const n=14,s=seed%2?1:-1
 const point=(i,r)=>{
  const a=TAU*i/n,u=.369*r*cos(a),v=.369*r*sin(a),d=.108*r*r
  return [x+u,h+.886*v+.461*d,z+.357-.461*v+.886*d]
 }
 for(let i=0;i<n;i++){
  k.quad(point(i,.042),point(i,.51),point(i+1,.51),point(i+1,.042),0xa3a69c,IRON)
  k.quad(point(i,.51),point(i,1),point(i+1,1),point(i+1,.51),0xc2c3b4,IRON)
 }
 k.box(x,h-.22,z+.039,.119,.531,.074,metal,IRON)
 k.beam([x,h-.31,z+.022],[x,h,z+.369],.039,metal)
 k.beam([x,h-.244,z+.476],[x+.032*s,h+.021,z+.854],.021,soot)
 k.box(x+.032*s,h+.021,z+.841,.092,.113,.149,0x665443,IRON)
}
