import {Kit,IRON,GLASS} from './geometry.js'
import {fascia} from './dashboard.js'
import {TAU,PI,sin,cos,min,max,clamp} from './math.js'

// Local vehicle frame is forward, up, starboard. Each body is one opaque
// batch plus a glazed shell, with wheels and propellers as separate joints.
export const PAINT=23,CHROME=24,RUBBER=25,SEAT=26,LAMP=27,TAIL=28,VENT=29
export const black=0x171c1e,tire=0x24272a,vinyl=0x353b3a,alloy=0xadb3b1,steel=0x525e60,glass=0x213538,
 ivory=0xd4d7cf,cream=0xefe0b9,amber=0xe89737,red=0xb12f23,teal=0x317d8c

export class Shell extends Kit{
 constructor(){super();this.wheels=[];this.rotors=[]}
 bar(a,b,r,color=black,id=IRON,n=7){this.beam(a,b,r,color,id,n)}
 rim(x,y,z,r,q,axis,color,id,n=20,oval=1){
  const p=a=>axis===0?[x,y+r*cos(a),z+r*sin(a)*oval]:axis===1?[x+cos(a)*r,y,z+sin(a)*r*oval]:[x+r*cos(a),y+r*sin(a)*oval,z]
  for(let i=0;i<n;i++)this.bar(p(TAU*i/n),p(TAU*(i+1)/n),q,color,id,5)
 }
 wheel(x,r,z,w,front=false,style='road',y=r){this.wheels.push({x,y,z,r,w,front,style})}
 rotor(x,y,z,axis,r,n,color,sign=1){this.rotors.push({x,y,z,axis,r,n,color,sign})}
 // Sweep a rounded profile between cross sections. Two chamfer bands
 // catch small glints even on the sides facing away from the sun.
 panels(rows,color,id=PAINT,shape=bodySection,closed=true,openBay=-1){
  const loops=rows.map(([x,w,a,b,t=1,z=0])=>shape.map(([f,u])=>[x,a+(b-a)*u,z+f*w*(1+(t-1)*u)]))
  for(let i=1;i<loops.length;i++){
   const a=loops[i-1],b=loops[i]
   for(let j=0;j<a.length;j++){
    if(i===openBay&&j>=3&&j<=6)continue
    const n=(j+1)%a.length
    this.quad(a[j],a[n],b[n],b[j],typeof color==='function'?color(i,j):color,id,.932)
   }
  }
  if(closed)for(const [i,step] of [[0,1],[loops.length-1,-1]]){
   let a=loops[i]
   if(step<0)a=a.slice().reverse()
   const u=rows[i],center=[u[0],(u[2]+u[3])*.5,u[5]||0]
   for(let j=0;j<a.length;j++)this.quad(a[j],a[(j+1)%a.length],center,null,typeof color==='function'?color(i,j):color,id)
  }
 }
 pod(x,y,z,l,h,w,color,id=PAINT,n=12){
  const rows=[]
  for(let j=0;j<=8;j++){
   const a=(j/8-.5)*PI,b=max(.015,cos(a))
   rows.push([x+l*sin(a),w*b,y-h*b,y+h*b,1,z])
  }
  this.panels(rows,color,id,ellipse(n))
 }
 plate(x,y,z,side,wide=.473){
  this.box(x,y,z,.031,.145,wide,black,RUBBER)
  x+=side*.019
  this.box(x,y,z,.012,.116,wide-.023,0xe5deba,IRON)
  this.box(x+side*.007,y,z+side*wide*.398,.009,.114,.047,0x31577c,PAINT)
  const stripe=(u,v,a,b)=>this.box(x+side*.008,y+v,z+u*side,.008,b,a,0x252726,IRON)
  for(let j=0;j<5;j++){
   const u=(1.63-j)*wide*.138
   if(j!==2)stripe(u,.031,.032,.009)
   stripe(u-.016,0,.009,.066)
   if(j!==1)stripe(u,.0,.033,.008)
   if(j!==3)stripe(u+.016,-.016,.009,.034)
   if(j!==4)stripe(u,-.032,.033,.009)
  }
 }
 seat(x,y,z,w=.427,head=true,color=vinyl){
  this.box(x+.048,y-.063,z,.474,.152,w,color,SEAT)
  this.box(x-.194,y+.202,z,.122,.521,w*.986,color,SEAT)
  for(const dir of [-1,1]){
   this.box(x-.156,y+.196,z+dir*w*.402,.141,.485,.064,black,SEAT)
   if(head)this.column(x-.215,y+.389,z+dir*.068,.009,.17,steel,CHROME,6)
  }
  if(head)this.box(x-.219,y+.546,z,.127,.166,w*.67,color,SEAT)
 }
 controls(d,open=false){
  const [x,y,z]=d.seat
  const wheel=[x+.464,y+.324,z],xw=wheel[0],yw=wheel[1]
  this.wheelCenter=wheel
  this.rim(xw,yw,z,.159,.019,0,black,RUBBER,36,1.048)
  this.tube([xw-.041,yw,z],[xw+.04,yw,z],.066,.065,vinyl,SEAT,12)
  fascia(this,d)
  if(!open){
   this.box(x+.178,y-.055,0,.784,.21,.154,vinyl,SEAT)
   this.bar([x+.312,y+.023,0],[x+.261,y+.217,0],.013,alloy,CHROME)
   this.pod(x+.261,y+.217,0,.036,.036,.035,black,SEAT,7)
  }
 }
}
export const bodySection=[[-.85,0],[-.985,.152],[-1,.411],[-.972,.845],[-.81,.982],[0,1],[.81,.982],[.972,.845],[1,.411],[.985,.152],[.85,0]]
export const ellipse=n=>Array.from({length:n},(_,i)=>[cos(i*TAU/n),.5+.5*sin(i*TAU/n)])

export function wheelKit({r,w,z,style}){
 const k=new Shell(),side=z<0?-1:1,thin=style==='spoke',cycle=style==='cycle',mud=style==='mud',large=style==='truck'
 const barrel=(u,v,a,b,col,mat,n=24,cap=true)=>k.tube([0,0,side*w*u],[0,0,side*w*v],a*r,b*r,col,mat,n,cap)
 const spokes=thin||cycle
 if(cycle){
  k.rim(0,0,0,r-.027,.026,2,tire,RUBBER,30)
  k.rim(0,0,0,r-.05,.008,2,alloy,CHROME,27)
 }else{
  barrel(-.341,.341,1,1,tire,RUBBER,26,false)
  for(const i of [-1,1]){
   barrel(i*.341,i*.495,1,.915,0x282a2a,RUBBER,26,false)
   barrel(i*.495,i*.501,.915,thin?.699:.636,tire,RUBBER,26,false)
   barrel(i*.478,i*.514,thin?.724:.651,thin?.643:.595,steel,CHROME,20,false)
   if(!spokes)barrel(i*.413,i*.488,.619,.586,black,RUBBER)
  }
  for(let j=0;j<(mud?22:31);j++){
   const angle=j*TAU/(mud?22:31)
   const p=(d,a,s)=>[r*d*sin(a),r*d*cos(a),s*w]
   if(mud){
    k.bar(p(1.002,angle-.053,-.359),p(1.002,angle+.043,.359),r*.063,0x292c29,RUBBER,5)
   }else k.bar(p(.999,angle-.041,-.337),p(.999,angle+.013,.337),r*.0124,0x131819,RUBBER,4)
  }
 }
 if(spokes){
  for(let i=0;i<20;i++){
   const a=TAU*i/20
   const m=cycle?.862:.687
   k.bar([0,0,(i%2-.5)*w],[r*m*cos(a),r*m*sin(a),0],cycle?.0031:.0063,steel,CHROME,4)
  }
  barrel(-.62,.62,.109,.109,steel,CHROME,8)
  if(!cycle)barrel(.317,.39,.391,.391,alloy,CHROME,18)
 }else{
  barrel(.481,.524,.572,.612,alloy,CHROME,24,false)
  barrel(.445,.551,large?.337:.236,large?.307:.198,large?steel:alloy,CHROME,14)
  barrel(.553,.563,.101,.102,black,IRON,8)
  const count=large?8:style==='sport'?10:6
  for(let i=0;i<count;i++){
   const a=TAU*i/count
   k.bar([.168*r*cos(a),.168*r*sin(a),side*w*.526],[.597*r*cos(a+.083),.597*r*sin(a+.083),side*w*.511],
    r*(large?.108:style==='sport'?.041:.079),large?steel:alloy,CHROME,5)
   k.tube([.141*r*cos(a),.141*r*sin(a),side*w*.534],[.141*r*cos(a),.141*r*sin(a),side*w*.588],.016,.017,black,IRON,5)
  }
 }
 return k
}
export function rotorKit({axis,r,n,color}){
 const k=new Shell()
 for(let j=0;j<n;j++){
  const a=j*TAU/n
  const blade=(x,y)=>{
   const u=r*(x*cos(a)-y*sin(a)),v=r*(x*sin(a)+y*cos(a))
   return axis===0?[0,u,v]:axis===1?[u,0,v]:[u,v,0]
  }
  const shape=(a,b,c,d,e)=>k.quad(blade(a,-c),blade(b,-d),blade(b,d),blade(a,c),e,IRON)
  shape(.02,.891,.025,.019,color)
  shape(.891,.941,.019,.018,cream);shape(.941,1,.018,.009,red)
 }
 return k
}
