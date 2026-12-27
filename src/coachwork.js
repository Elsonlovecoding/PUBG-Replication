import {IRON,GLASS,tint} from './geometry.js'
import {PAINT,CHROME,RUBBER,SEAT,LAMP,TAIL,VENT,black,tire,vinyl,alloy,steel,glass,ivory,cream,amber,red} from './chassis.js'
import {PI,cos,sin,max,min,abs,mix,range,clamp,sqrt,hypot} from './math.js'

// Spline-like parametric patches with shared edge vertices. Smooth normals
// cross the panel itself, while a separate patch produces a sharp door seam.
export function skin(k,u,v,point,color,id=PAINT){
 const base=k.xyz.length/3,stride=u+1,p=[]
 for(let y=0;y<=v;y++)for(let x=0;x<=u;x++)p.push(point(x/u,y/v))
 for(let y=0;y<=v;y++)for(let x=0;x<=u;x++){
  const t=y*stride+x
  const a=p[x?t-1:t],b=p[x<u?t+1:t],c=p[y?t-stride:t],d=p[y<v?t+stride:t]
  const f=b[0]-a[0],g=b[1]-a[1],h=b[2]-a[2]
  const l=d[0]-c[0],m=d[1]-c[1],n=d[2]-c[2]
  const X=g*n-h*m,Y=h*l-f*n,Z=f*m-g*l
  const inv=1/max(.0000001,hypot(X,Y,Z))
  k.vertex(p[t],[X*inv,Y*inv,Z*inv],color,id)
  const i=t+base
  if(x&&y)k.idx.push(i-stride-1,i-stride,i,i,i-1,i-stride-1)
 }
}
const offset=(p,dx=0,dy=0,dz=0)=>[p[0]+dx,p[1]+dy,p[2]+dz]
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export function coach(k,g,d,paint,window){
 const {length:L,width:B,height:H,id,radius:r,base,seat:[sx,sy,sz]}=d
 const [nose,high,rear,back,belt]=window,W=L*.5,D=B*.5
 const sport=id==='coupe',pickup=id==='pickup',suv=id==='suv',wagon=id==='hatch'||suv,tall=pickup||suv
 const rearLip=pickup?.23:wagon?.201:.246,frontLip=tall?.316:sport?.433:.34
 const low=-W+rearLip,top=W-frontLip,upper=H-.039,bottom=tall?.332:sport?.144:.193
 const height=x=>belt+.054*range(.26,-1.496,x)-(sport?.149:tall?.103:.137)*range(nose-.145,W,x)+.018*sin(x*1.73)
 const end=(front,z)=>front?W-frontLip*(z**6):rearLip*(z**6)-W
 const tireGap=r*(tall?1.178:1.111)
 const tireDist=x=>abs(abs(x)-base*.5)
 const edge=x=>tireDist(x)<tireGap?r+sqrt(max(0,tireGap*tireGap-tireDist(x)**2)):bottom
 function sideWall(x,y){
  const s=clamp((y-bottom)/(height(x)-bottom))
  const hip=range(tireGap+.16,tireGap*.87,tireDist(x))
  return D*(.944+.054*sin(PI*.91*s)-.019*range(.81,1,s))+.045*hip*(1.-range(.71,1.,s))
 }
 const beltWidth=x=>sideWall(x,height(x))
 const ribbon=(p,n,r,c=black,id=RUBBER)=>{
  let a=p(0)
  for(let i=1;i<=n;i++){
   const b=p(i/n)
   k.bar(a,b,r,c,id,5);a=b
  }
 }
 const finish=(front,z,h,offset=0)=>{
  const x=end(front,z)
  const y=mix(bottom,height(x),h)
  const tangent=sideWall(front?top:low,mix(bottom,height(front?top:low),h))
  const wrap=(front?1:-1)*(offset+(.055*sin(h*PI*1.4)-.026*range(.68,1,h))*(1.-z**4))
  return [x+wrap,y,tangent*z]
 }
 const two=[-1,1]
 const hood=(front,u,t)=>{
  const x0=front?nose:back,x=mix(x0,end(front,t),u),h=height(x)
  const crest=front?.024+.021*range(.61,.804,abs(t)):.029
  const w=mix(beltWidth(x0),beltWidth(front?top:low),u)
  const p=lerp3([x0,height(x0),t*beltWidth(x0)],finish(front,t,1),u)
  p[1]=h+(1.-u**2)*(1.-t*t)*crest+.027*sin(u*PI)*(1.-t**4)
  p[2]=w*t
  return p
 }
 // Shoulder, sill, fender flares and real wheel openings in the body shell.
 const lip=tall?.044:.023
 for(let side of two){
  const door=(x,h,q=0)=>[x,h,side*(sideWall(x,h)+q)]
  const point=(x,s,q=0)=>door(x,mix(edge(x),height(x),s),q)
  const arch=(center,t)=>center-cos(t*PI)*tireGap
  const walls=(a,b)=>{
   if(b<=a)return
   skin(k,9,6,(u,t)=>point(mix(a,b,u),t),paint)
  }
  walls(low,-base*.5-tireGap)
  walls(-base*.5+tireGap,base*.5-tireGap)
  walls(base*.5+tireGap,top)
  for(let j of two){
   const center=j*base*.5
   skin(k,19,4,(u,t)=>{
    const x=arch(center,u)
    return door(x,mix(r+tireGap*sin(PI*u),height(x),t))
   },paint)
   const rim=(u,q)=>door(arch(center,u),r+tireGap*sin(PI*u),q)
   skin(k,19,1,(u,t)=>rim(u,.003-t*.224),black,RUBBER)
   ribbon(u=>rim(u,.006),19,lip,tall?vinyl:paint,tall?RUBBER:PAINT)
   for(let n of two){
    const x=center+n*tireGap
    k.box(x,(r+bottom)*.5,(D-.105)*side,.052,max(.02,r-bottom),.153,black,RUBBER)
    k.bar(door(x,r,.008),door(x,bottom,.008),lip,vinyl,tall?RUBBER:PAINT)
   }
   k.tube([center,r,side*(D-.34)],[center,r,side*(D-.232)],r*1.049,r*1.064,black,RUBBER,22)
   k.wheel(center,r,side*(D-(tall?.105:.097)),tall?.296:sport?.253:.216,j===1,tall?'mud':sport?'sport':'road')
   if(tall)k.box(center-tireGap,r*.657,(D-.114)*side,.042,r*.846,.287,black,RUBBER)
  }
  const t=base*.5-tireGap
  ribbon(u=>door(mix(-t,t,u),bottom+.048,.025),7,tall?.044:.033,tall?steel:paint,tall?CHROME:PAINT)
  const crease=(u,q)=>door(mix(low,top,u),height(mix(low,top,u))-.073,q)
  ribbon(u=>crease(u,0),25,.008,tint(paint,.628),IRON)
  const split=pickup?back+.04:sport?-.686:sx-.418
  const seams=pickup||sport?[split,nose-.266]:[back+.243,split,nose-.266]
  for(const x0 of seams){
   const q=x0>0?-.077:.062,lo=max(bottom+.071,edge(x0)+.017,edge(x0+q)+.017)
   ribbon(u=>door(x0+q*(1.-u),mix(lo,height(x0),u),.002),8,.0061,black,IRON)
  }
  for(let x of (sport||pickup?[split+.192]:[split+.192,back+.484])){
   k.pod(x,height(x)-.114,(D-.003)*side,.126,.031,.015,tint(paint,.61),PAINT,8)
   k.box(x,height(x)-.109,(D+.016)*side,.156,.022,.039,tall?black:alloy,tall?RUBBER:CHROME)
  }
  const mirror=nose-.247
  k.bar(door(mirror,belt-.016),[mirror-.076,belt+.132,side*(D+.093)],.038,black,RUBBER,7)
  k.pod(mirror-.11,belt+.157,side*(D+.105),.071,tall?.118:.078,.137,tall?vinyl:paint,PAINT,12)
  k.pod(mirror-.156,belt+.157,side*(D+.112),.018,tall?.084:.055,.107,alloy,CHROME,10)
  if(tall)k.box(0,bottom-.066,side*(D+.041),base-.913,.084,.222,vinyl,IRON)
  if(sport){
   for(let j=0;j<3;j++)k.bar(door(.646-j*.058,.357,.03),door(.745-j*.058,.513,.013),.016,black,VENT,5)
  }
 }
 k.box(0,bottom+.024,0,L-.288,.101,B-.569,black,RUBBER)
 k.box(0,bottom+.092,0,base-.771,.159,B-.233,vinyl,RUBBER)

 // A broad windscreen that curves into separate side panes, rubber seals
 // and structural pillars. The metal and the glazing share exact edges.
 const cross=(u,v,t)=>{
  const endX=t>0?high:rear
  const baseX=t>0?nose:back
  const x=mix(baseX,endX,u)+(t>0?.056:-.036)*sin(u*PI)*(1.-.67*v*v)
  const y=mix(height(baseX)+.025*(1.-v*v),upper-.028*v*v,u)
  const width=mix(beltWidth(baseX),D*(tall?.849:sport?.784:.812),u)+.031*sin(PI*u)
  return [x,y,v*width]
 }
 const pane=(u,t,s)=>lerp3(cross(t,s,-1),cross(t,s,1),u)
 for(let s of two){
  skin(g,5,5,(u,t)=>pane(u,t,s),glass,GLASS)
  ribbon(t=>pane(t,0,s),6,.025,vinyl,RUBBER)
  ribbon(t=>pane(t,1,s),6,.039,paint,PAINT)
  const mid=sport?.306:pickup?.047:.501
  if(!pickup)skin(k,1,6,(u,t)=>offset(pane(mid+(u-.5)*.054,t,s),0,0,s*.009),black,RUBBER)
  if(wagon)skin(k,1,6,(u,t)=>offset(pane(.213+(u-.5)*.037,t,s),0,0,s*.007),black,RUBBER)
  if(!sport)ribbon(t=>offset(pane(t,.022,s),0,0,s*.016),7,.0095,alloy,CHROME)
 }
 for(let j of two){
  const front=j>0
  skin(g,6,6,(u,v)=>cross(u,2*v-1,j),glass,GLASS)
  for(let s of two){
   const b=front?.048:pickup?.051:sport?.122:.097
   ribbon(t=>cross(t,s,j),7,b,paint,PAINT)
   ribbon(t=>offset(cross(t,s*.944,j),j*.028,.009),7,.017,black,RUBBER)
  }
  ribbon(u=>cross(.026,2*u-1,j),7,.031,black,SEAT)
  ribbon(u=>cross(1,2*u-1,j),7,.031,black,SEAT)
  if(front){
   for(let i of [-.99,-.024]){
    const wiper=t=>offset(cross(.064+.056*t,i+.96*t,j),.033,.014)
    ribbon(wiper,4,.008,black,RUBBER);k.bar(cross(.036,i+.109,j),wiper(.513),.012,black,RUBBER)
   }
  }else{
   k.box(rear+.084,upper-.092,0,.086,.041,.354,red,TAIL)
   for(let y=1;y<9;y++)ribbon(u=>offset(cross(.082+y*.087,u*1.802-.901,-1),-.004,.002),4,.0017,0x68564a,IRON)
  }
 }
 const roof=(t,v)=>{
  const p=lerp3(cross(1,v,-1),cross(1,v,1),t)
  p[1]+=.052*sin(PI*t)+.012*(1.-v*v)
  return p
 }
 skin(k,8,8,(u,t)=>roof(u,2*t-1),paint)
 skin(k,5,5,(u,t)=>offset(roof(u,2*t-1),0,-.032,0),0x65655e,SEAT)
 for(let s of two){
  ribbon(u=>offset(roof(u,.829*s),0,.003),8,.011,vinyl,RUBBER)
  if(suv)ribbon(u=>offset(roof(.069+.883*u,.837*s),0,.063),9,.031,steel,CHROME)
 }
 k.bar(roof(.214,0),offset(roof(.214,0),-.103,.179),.009,black,RUBBER)

 for(let j of two){
  const front=j===1
  if(front||!pickup){
   skin(k,9,18,(u,v)=>hood(front,u,v*2-1),paint)
   for(let s of two)ribbon(u=>offset(hood(front,u,s*(.748-.04*u)),0,.004),10,.0046,black,IRON)
  }
  // Inset light clusters, body-colored bumpers, valance and two grilles.
  skin(k,22,8,(u,h)=>finish(front,2*u-1,h),paint)
  const band=(a,b,y,z,offset,color,id)=>skin(k,18,2,(s,t)=>finish(front,mix(a,b,s),mix(y,z,t),offset),color,id)
  band(-.982,.982,.061,.233,.044,vinyl,RUBBER)
  band(-.935,.935,.237,.401,.033,paint,PAINT)
  band(-.926,.926,.381,.409,.041,tall?black:alloy,tall?RUBBER:CHROME)
  const face=(z,y,t=.046)=>finish(front,z,y,t)
  if(front){
   band(-.454,.454,.55,.865,.011,black,VENT)
   const n=sport?6:4
   for(let i=0;i<n;i++)ribbon(u=>face(mix(-.443,.443,u),.592+i*.244/(n-1),.027),4,.008,sport?steel:alloy,CHROME)
   ribbon(u=>face(mix(-.937,.937,u),.884,.024),12,.015,alloy,CHROME)
   band(-.53,.53,.111,.264,.057,black,VENT)
   k.box(...face(0,.716,.042),.029,.052,.088,alloy,CHROME)
  }else{
   if(sport){
    const foot=hood(false,.88,0)
    k.box(foot[0],foot[1]+.066,0,.113,.026,D*1.541,paint,PAINT)
    for(let n of two)k.box(foot[0],foot[1]+.03,.497*n,.066,.071,.049,black,RUBBER)
   }
   band(-.871,.871,.504,.553,.016,tall?black:alloy,tall?RUBBER:CHROME)
   band(-.339,.339,.563,.823,.013,tint(paint,.786),PAINT)
  }
  for(let s of two){
   const lamp=(u,v,off=.036)=>{
    const z=.456+.459*u
    const h=sport?mix(.621+.087*u,.799+.118*u,v):mix(.568,.839,v)+.044*u
    return face(s*z,h,off)
   }
   skin(k,9,2,(u,v)=>lamp(u,v,.016),front?0x252f35:0x591b1a,front?CHROME:TAIL)
   for(const h of [.042,.965])ribbon(u=>lamp(u,h),7,.01,black,RUBBER)
   for(const u of [.196,.544]){
    const a=lamp(u,.49,.021),b=lamp(u,.49,.052)
    const r=sport?.045:tall?.073:.056
    k.tube(a,b,r*1.142,r*1.096,alloy,CHROME,16)
    k.tube(b,offset(b,j*.011),r*.853,r*.807,front?ivory:red,front?LAMP:TAIL,16)
   }
   skin(k,3,1,(u,v)=>lamp(.777+.212*u,.094+.764*v,.054),front?amber:red,TAIL)
   ribbon(u=>lamp(.048+u*.884,.869,.067),7,.012,front?cream:red,front?LAMP:TAIL)
   const a=front?.206:.178
   ribbon(u=>face((.668+.163*u)*s,a,.074),4,.018,front?ivory:red,front?LAMP:TAIL)
   if(!front&&(sport||s<0)){
    const p=[-W+.101,bottom+.015,.527*s],q=offset(p,-.146)
    k.tube(p,q,.066,.067,alloy,CHROME,12)
    k.tube(q,offset(q,-.005),.054,.054,black,RUBBER,12)
   }
  }
  k.plate(...face(0,front?.351:.676,front?.092:.031),j)
 }
 if(pickup){
  const len=W+back-.094,x=(back-W)*.5
  k.box(x,belt-.384,0,len,.084,B-.07,vinyl,RUBBER)
  k.box(-W+.097,belt-.15,0,.162,.381,B-.169,paint,PAINT)
  for(const s of two){
   k.box(x,belt-.028,s*(D-.072),len,.162,.154,paint,PAINT)
   k.box(x,belt+.062,s*(D-.072),len,.028,.164,black,RUBBER)
   k.bar([back-.123,belt+.058,s*(D-.196)],[back-.123,H-.124,s*(D-.196)],.051,steel,CHROME)
   k.bar([-1.186,belt+.086,s*(D-.196)],[back-.123,H-.122,s*(D-.196)],.042,steel,CHROME)
  }
  k.bar([back-.123,H-.124,-D+.196],[back-.123,H-.124,D-.196],.051,steel,CHROME)
  for(let n=-4;n<=4;n++)k.box(x,belt-.327,n*.171,len,.029,.035,steel,IRON)
 }
 for(const s of two){
  k.seat(sx,sy,sz*s,.478,true)
  if(!pickup&&!sport)k.seat(sx-.883,sy,sz*s,.684,true)
  k.box((nose+back)*.5,belt-.191,s*(D-.098),nose-back,.239,.067,vinyl,SEAT)
 }
 k.box(nose-.156,belt-.093,0,.322,.198,B-.221,vinyl,SEAT)
 k.controls(d)
}
