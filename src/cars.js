import {coach} from './coachwork.js'
import {IRON,GLASS,tint} from './geometry.js'
import {PAINT,CHROME,RUBBER,SEAT,LAMP,TAIL,VENT,black,tire,vinyl,alloy,steel,glass,ivory,cream,amber,red} from './chassis.js'
import {PI,cos,sin,max,min} from './math.js'

export const shape={
 // Base of windshield, top of windshield, roof end, tail glass base, belt.
 sedan:[1.117,.478,-1.086,-1.611,.887],
 coupe:[1.068,.279,-.844,-1.74,.802],
 hatch:[1.043,.441,-1.307,-1.593,.873],
 suv:[1.181,.637,-1.896,-2.061,1.174],
 pickup:[1.635,1.195,-.267,-.336,1.136],
 van:[2.259,1.794,.453,.402,1.211],
 ambulance:[2.259,1.794,.453,.402,1.211],
 truck:[3.746,3.48,1.31,1.26,1.943],
 bus:[3.608,3.344,-3.395,-3.533,1.483]
}
export function car(k,g,d,paint){
 const {length:L,width:B,height:H,id,radius:r,base}=d,W=L*.5,D=B*.5
 if(['sedan','coupe','hatch','suv','pickup'].includes(id))return coach(k,g,d,paint,shape[id])
 const [nose,high,rear,back,belt]=shape[id]
 const coupe=id==='coupe',pickup=id==='pickup',suv=id==='suv',van=id==='van'||id==='ambulance',bus=id==='bus',truck=id==='truck',med=id==='ambulance'
 const freight=truck||van||bus,heavy=freight||pickup||suv
 const bottom=r*(truck?1.17:.806),bumper=bottom+.142
 const side=D*.983,top=H-.09,up=side*(freight?.953:heavy?.897:.86)
 const accent=med?red:bus?0x60382b:heavy?vinyl:alloy
 const rows=[[-W,.844*D,bottom+.067,belt-.092],[-W+.147,.957*D,bottom+.032,belt-.031],
  [back,.998*D,bottom,belt],[nose,D,bottom,belt],[W-.123,.95*D,bottom+.034,belt-(freight?.061:.122)],[W,.821*D,bottom+.122,belt-(freight?.129:.194)]]
 if(truck)rows[2][0]=1.25
 k.panels(rows,paint,PAINT,undefined,true,3)
 k.box((nose+back)*.5,bottom+.054,0,nose-back,.113,B-.123,black,SEAT)
 k.box(0,bottom+.003,0,L-.27,.172,B-.326,black,RUBBER)
 for(const s of [-1,1]){
  k.box(0,bottom+.073,s*(D-.051),L-.431,.156,.078,vinyl,RUBBER)
  k.box((nose+back)*.5,belt-.064,s*(D-.035),nose-back,.044,.036,accent,heavy?IRON:CHROME)
 }
 // Crown and all six pillars are outside the glass, leaving a true
 // line of sight from the driver through the windshield and side panes.
 k.panels([[rear-.056,up*.906,top-.046,top+.056],[rear+.179,up,top-.024,H],
     [high-.163,up,top-.024,H],[high+.061,up*.93,top-.052,top+.047]],paint)
 const a=(x,s)=>[x,belt-.076,s*side*.982],b=(x,s)=>[x,top,s*up]
 const rail=(p,q,r,color=paint)=>k.bar(p,q,r,color,PAINT)
 for(let s of [-1,1]){
  const point=(x,y,t)=>[x,y,s*t]
  g.quad(a(back,s),a(nose,s),b(high,s),b(rear,s),glass,GLASS)
  rail(a(nose,s),b(high,s),.072);rail(a(back,s),b(rear,s),.096)
  rail(a(back,s),a(nose,s),.063)
  rail(b(rear,s),b(high,s),.059)
  rail(point(back,belt+.003,side*.983),point(nose,belt+.003,side*.983),.016,black)
  if(bus){
   for(let t=0;t<8;t++){
    const x=rear+.7+t*.781
    rail(a(x,s),b(x,s),.049,black)
    k.box(x,top-.179,up*s,1.023,.037,.038,steel,CHROME)
   }
   k.box(0,belt-.403,D*s,L-.251,.185,.031,accent,PAINT)
   for(let j=0;j<6;j++){
    k.box(-2.93+j*.819,bottom+.386,D*s,.01,.708,.029,vinyl,RUBBER)
   }
   if(s===1)for(const u of [1.136,1.574,2.012]){
    k.box(u,(H+bottom)*.5,(D-.005)*s,.039,H-bottom-.133,.068,black,IRON)
    k.box(u,.473,D*s,.447,.049,.11,alloy,CHROME)
   }
  }else if(!van&&!truck){
   const divider=(nose+back)*.5+(coupe?-.339:pickup?-.321:.019)
   rail(a(divider,s),b(divider-.013,s),.061,black)
   if(suv||pickup)rail(a(rear+.09,s),b(rear+.144,s),.037,black)
   if(!coupe)k.box(divider,(bottom+belt)*.5,s*D,.012,belt-bottom,.009,black)
   k.box(divider+.194,belt-.143,(D+.016)*s,.207,.036,.048,alloy,CHROME)
  }
  const door=d.seat[0],pZ=(D+.017)*s
  for(let x of [max(back+.073,door-.563),min(nose-.116,door+.821)]){
   k.box(x,(belt+bottom)*.5,pZ-.017*s,.014,belt-bottom,.022,black,IRON)
  }
  k.box(door-.316,belt-.147,pZ,.206,.044,.046,alloy,CHROME)
  if(heavy)k.box(door,bottom-.08,pZ,1.362,.068,.17,steel,IRON)
  const arm=nose-.246
  rail(point(arm,belt,side*.916),point(arm-.117,belt+.193,D+.135),.034,black)
  k.pod(arm-.123,belt+.204,s*(D+.114),.082,freight?.16:.071,.136,heavy?vinyl:paint,PAINT,8)
  k.box(arm-.201,belt+.203,s*(D+.122),.024,freight?.221:.085,.187,alloy,CHROME)
 }
 for(const s of [-1,1]){
  const x=s===1?nose:back,t=s===1?high:rear
  g.quad(a(x,-1),a(x,1),b(t,1),b(t,-1),glass,GLASS)
  rail(a(x,-1),a(x,1),.036,black)
  rail(b(t,-1),b(t,1),.031,black)
  const chrome=heavy?steel:alloy
  k.box(s*(W-.009),bumper,0,.183,.177,B-.182,heavy?black:paint,heavy?RUBBER:PAINT)
  k.box(s*(W+.073),bumper+.024,0,.026,.052,B-.264,chrome,CHROME)
  for(let j of [-1,1]){
   const z=(D-.306)*j
   k.box(s*(W-.026),belt-.232,z,.134,.214,.475,black,RUBBER)
   const lamps=s===1?cream:red
   k.box(s*(W+.044),belt-.212,z,.035,.126,.346,lamps,s===1?LAMP:TAIL)
   k.box(s*(W+.047),belt-.212,z+.194*j,.039,.134,.056,amber,TAIL)
   k.box(s*(W+.043),belt-.302,z,.037,.029,.379,ivory,LAMP)
   k.box(s*(W+.088),bumper-.017,j*(D-.285),.023,.045,.193,s===1?ivory:red,s===1?LAMP:TAIL)
  }
  if(!truck||s===1)k.plate(s*(W+.104),bumper+.015,0,s)
 }
 // Slatted radiator, bumper, hood seams, lamps and a separate tailgate.
 const grilleHeight=freight?.279:.167
 k.box(W+.019,belt-.242,0,.078,grilleHeight,.741,black,VENT)
 for(let n=0;n<4;n++)k.box(W+.063,belt-.24+(n-1.5)*grilleHeight*.224,0,.017,.011,.71,steel,CHROME)
 k.box(W+.081,belt-.231,0,.025,.062,.139,alloy,CHROME)
 for(let s of [-1,1]){
  k.bar([nose,belt+.006,s*D*.637],[W-.13,belt-(freight?.056:.114),s*D*.613],.009,vinyl,IRON,4)
  k.bar([nose+.008,belt+.026,s*D*.696],[nose+.08,belt+.063,s*.021],.013,black,IRON)
 }
 k.bar([-W+.261,bottom-.062,.442],[-W-.056,bottom-.092,.442],.046,steel,CHROME,8)
 k.bar([-W-.057,bottom-.092,.442],[-W-.059,bottom-.093,.442],.038,black,RUBBER,8)
 if(van||truck){
  const end=back-.028,h=med?H+.036:H-.035
  k.panels([[-W-.003,D-.13,belt-.11,h-.063],[-W+.134,D-.013,belt-.181,h],
    [end-.14,D-.013,belt-.116,h],[end,D-.09,belt-.064,h-.062]],paint,truck?12:PAINT)
  for(let side of [-1,1]){
   for(let j=0;j<3;j++)k.box(-W-.022,belt+.139+.367*j,(D-.136)*side,.043,.094,.098,steel,CHROME)
   k.box((end-W)*.5,belt-.071,D*side,end+W-.13,.128,.021,med?red:vinyl,PAINT)
   k.box(-W-.028,belt+.117,side*.093,.048,.194,.048,black,RUBBER)
   if(truck){
    for(let j=0;j<6;j++)k.box(-W+.18+j*(W+end-.31)/5,belt-.142,side*D,.073,1.218,.062,steel,IRON)
   }else{
    for(let j=1;j<6;j++)k.box(-W+.254+j*.424,belt+.519,side*(D-.01),.014,.823,.022,tint(paint,.762),PAINT)
    k.box(-1.13,1.966,side*(D+.006),2.34,.024,.022,steel,IRON)
    k.box(-.464,1.136,side*(D+.019),.11,.147,.036,black,RUBBER)
   }
   if(med){
    k.box(-1.071,1.625,side*(D+.006),.796,.249,.026,red,PAINT)
    k.box(-1.071,1.625,side*(D+.011),.257,.809,.026,red,PAINT)
    k.box(1.144,H+.071,side*.448,.26,.124,.473,side===1?0x2f7fba:red,LAMP)
    k.box(-W-.039,H-.207,side*.665,.063,.102,.264,red,TAIL)
   }
  }
  k.box(-W-.028,(h+belt)*.5,0,.029,h-belt,.036,black,IRON)
  k.box(end,belt+.433,0,.055,h-belt,B-.228,vinyl,SEAT)
 }
 if(pickup){
  k.box((-W+back)*.5,belt+.028,0,W+back-.17,.053,B-.13,black,RUBBER)
  for(let side of [-1,1]){
   k.box((-W+back)*.5,belt+.124,(D-.089)*side,W+back,.293,.143,paint,PAINT)
   k.bar([back-.115,belt+.056,(D-.19)*side],[back-.115,H-.084,(D-.19)*side],.047,steel,CHROME)
   k.bar([-1.175,belt+.176,(D-.19)*side],[back-.115,H-.118,(D-.19)*side],.039,steel,CHROME)
  }
  k.box(-W+.065,belt+.099,0,.152,.327,B-.163,paint,PAINT)
  k.box(-W-.02,belt+.112,0,.033,.055,.204,black,SEAT)
  k.bar([back-.115,H-.084,D-.19],[back-.115,H-.084,.19-D],.043,steel,CHROME)
  for(let n=-4;n<=4;n++)k.box(-1.44,belt+.063,n*.169,1.778,.029,.035,vinyl,RUBBER)
 }
 if(suv||bus)for(let s of [-1,1])k.box((high+rear)*.5,H+.017,s*up*.75,high-rear-.222,.056,.052,steel,IRON)
 if(!truck&&!bus)k.bar([rear+.226,H,0],[rear+.116,H+.211,0],.009,black,IRON)
 // The interior stays visible from either side. A live driver occupies
 // the left seat. There is a separate wheel and a recessed instrument binnacle.
 const [sx,sy,sz]=d.seat
 for(let t of [1,-1])k.seat(sx,sy,sz*t,.467,true)
 if(!van&&!truck&&!pickup&&!coupe)for(let n=0;n<(bus?6:1);n++)
  for(let t of [-1,1])k.seat(sx-.873-.798*n,sy,sz*t,bus?.725:.597,true)
 k.box(nose-.195,belt-.048,0,.459,.186,B-.247,vinyl,SEAT)
 k.controls(d)
 const positions=truck?[base*.5,-base*.5+.471,-base*.5-.802]:[base*.5,-base*.5]
 for(const x of positions)for(let s of [-1,1]){
  const z=side*s
  k.wheel(x,r,s*(D-.046),truck?.354:heavy?.297:.225,x>0,truck||bus?'truck':suv?'mud':coupe?'sport':'road')
  k.tube([x,r,z-.098*s],[x,r,z+.016*s],r*1.113,r*1.114,black,RUBBER,20)
  const point=a=>[x+cos(a)*r*1.132,r+sin(a)*r*1.132,z+s*.047]
  for(let j=0;j<11;j++)k.bar(point(j*PI/11),point((j+1)*PI/11),heavy?.033:.024,heavy?vinyl:paint,PAINT,5)
  if(heavy)k.box(x-r*1.138,r*.819,z-.086*s,.046,r*.672,.291,black,RUBBER)
 }
}
