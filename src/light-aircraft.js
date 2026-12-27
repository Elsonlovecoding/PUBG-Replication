import {smallPanel} from './small-panel.js'
import {IRON,GLASS} from './geometry.js'
import {PAINT,CHROME,RUBBER,SEAT,LAMP,TAIL,VENT,black,vinyl,alloy,steel,glass,ivory,cream,amber,red,ellipse} from './chassis.js'
import {cos,sin,TAU} from './math.js'

function aerofoil(k,p,color,span,taper,side,sweep,thickness){
 const [x,y,z]=p
 const stations=[0,.226,.761,.881,.952,1]
 const section=(t,a)=>{
  const u=.5-.5*cos(a)
  const chord=taper*(1.-.551*t)*(t>.952?.747:1.)
  return [x+(.5-u)*chord-t*sweep,y+thickness*(.39+.61*(1.-t))*(sin(a)+.242*sin(a*.5))+.194*t,z+side*span*t]
 }
 for(let i=1;i<stations.length;i++){
  let a=stations[i-1],b=stations[i]
  for(let j=0;j<12;j++){
   let theta=TAU*j/12,next=TAU*(j+1)/12
   k.quad(section(a,theta),section(a,next),section(b,next),section(b,theta),i===4?0x283b47:i===5?red:color,PAINT)
  }
  k.bar(section(a,3.977),section(b,3.977),.009,steel,IRON)
 }
 k.pod(...section(1,.471),.094,.053,.04,side===1?0x229a73:0xc7472f,LAMP,8)
}
export function lightAircraft(k,g,d,paint){
 const {id,seat:[x,y,z]}=d,glide=id==='glider',rotor=d.rotor,f=d.float?.612:0
 const frame=(a,b,r=.036,c=steel)=>k.bar(a,b,r,c,IRON,7)
 const pipe=(a,b,r=.073,c=alloy)=>k.bar(a,b,r,c,CHROME,10)
 const seat=(a,b,c)=>k.seat(a,b,c,.476,true,0x544c42)
 seat(x,y,z)
 if(!glide)seat(x,y,-z)
 if(rotor){
  k.panels([[-5.682,.133,1.843,2.161],[-5.263,.196,1.744,2.163],[-2.49,.426,1.186,2.261],
    [-1.841,.857,.71,2.53],[-1.217,1.023,.513,2.534],[.723,1.093,.463,1.399],
    [2.183,.906,.531,1.337],[3.046,.641,.671,1.308],[3.334,.213,.847,1.159]],paint,PAINT,ellipse(14))
  k.panels([[-2.011,.443,2.039,2.614],[-1.065,.889,2.106,2.914],[.523,.832,2.175,2.911],[1.977,.624,2.158,2.462]],paint)
  k.column(.063,2.679,0,.121,.696,steel,CHROME,14)
  k.column(.063,3.233,0,.27,.162,black,IRON)
  k.rotor(.063,3.366,0,1,d.span/2,4,vinyl)
  k.rotor(-5.349,2.477,.211,2,.815,4,black)
  k.quad([-5.528,1.543,0],[-5.806,3.29,0],[-5.304,3.327,0],[-4.832,1.774,0],paint,PAINT)
  k.box(-4.633,1.926,0,.59,.078,2.238,paint,PAINT)
  k.column(-5.507,3.281,0,.087,.071,red,TAIL)
  for(let side of [-1,1]){
   const p=(a,b,t)=>[a,b,t*side]
   const q=p(3.026,1.243,.626),u=p(2.021,2.288,.826)
   const a=p(1.154,1.206,1.015),b=p(1.14,2.228,.887)
   frame(q,u,.072,paint);frame(a,b,.066,paint)
   g.quad(a,q,u,b,glass,GLASS)
   g.quad(p(3.31,1.147,0),q,u,p(2.139,2.31,0),glass,GLASS)
   g.quad(p(-.76,1.214,1.037),a,b,p(-.799,2.186,1.016),glass,GLASS)
   frame(p(-.818,.917,1.001),p(-.811,2.217,1.014),.052,paint)
   frame(p(-.737,1.344,1.041),q,.058,paint)
   frame(p(-.262,.692,1.016),p(-.262,1.224,1.042),.016,black)
   for(const xx of [-1.162,1.745])pipe(p(xx,.973,.435),p(xx,.102,1.086),.064,black)
   pipe(p(-1.848,.075,1.086),p(2.247,.075,1.086),.075,vinyl)
   pipe(p(2.247,.075,1.086),p(2.575,.212,1.062),.073,vinyl)
   k.tube(p(-.461,2.637,.691),p(-1.916,2.573,.711),.299,.217,steel,IRON,14)
   k.tube(p(-1.916,2.573,.711),p(-1.927,2.573,.711),.181,.181,black,RUBBER,14)
   k.box(.077,1.147,side*1.049,.262,.051,.046,alloy,CHROME)
   k.box(-2.91,1.848,side*.348,.262,.218,.054,amber,PAINT)
  }
  frame([3.309,1.146,0],[2.139,2.31,0],.066,black)
  k.box(2.565,1.251,0,.398,.407,1.517,vinyl,SEAT)
  smallPanel(k,d)
  return
 }
 if(glide){
  k.panels([[-1.186,.223,.276,.58],[-.439,.447,.187,.586],[1.09,.49,.221,.714],[1.934,.174,.364,.781]],paint)
  k.wheel(1.066,.219,0,.106,true,'spoke')
  for(let i of [-1,1]){
   k.wheel(-.594,.296,i*.768,.161,false,'spoke')
   pipe([-.676,.544,.127*i],[-.594,.296,.768*i],.043,steel)
   frame([-.871,.33,.211*i],[-.615,2.641,.24*i],.039)
   frame([-.567,.383,.424*i],[.46,2.675,3.713*i],.026)
   frame([-.333,2.626,.234*i],[1.221,.679,.362*i],.032)
   frame([-.377,2.518,.237*i],[-2.042,2.58,.081*i],.034)
   aerofoil(k,[.158,2.633,0],paint,d.span*.5,2.012,i,1.268,.118)
   g.quad([1.396,.606,0],[1.347,.615,.374*i],[1.12,1.247,.39*i],[1.14,1.279,0],glass,GLASS)
   frame([x+.33,.521,.042*i],[x+.353,1.099,.256*i])
  }
  k.quad([-1.966,2.409,0],[-2.081,3.033,0],[-1.498,2.917,0],[-1.312,2.22,0],paint,PAINT)
  k.box(-.964,1.118,0,.42,.516,.673,steel,VENT)
  k.rim(-1.283,1.2,0,.942,.021,0,black,IRON,28)
  k.rotor(-1.281,1.192,0,0,.903,3,black)
  k.box(1.187,.894,0,.211,.297,.541,vinyl,SEAT)
  smallPanel(k,d)
  return
 }
 const yp=a=>a+f
 const color=d.float?0x374c65:0x8e3026
 const p=(u,v,w)=>[u,yp(v),w]
 const sections=[[-3.937,.087,1.079,1.293],[-3.064,.219,.904,1.384],[-1.232,.553,.588,1.72],[-.526,.647,.441,1.622],[.746,.717,.397,1.438],[1.619,.671,.512,1.397],[2.916,.554,.767,1.404],[3.492,.443,.884,1.367]]
 k.panels(sections.map(([u,w,a,b])=>[u,w,yp(a),yp(b)]),paint,PAINT,ellipse(14))
 for(const s of [-1,1]){
  const point=(u,v,w)=>p(u,v,w*s)
  aerofoil(k,p(.57,2.028,0),paint,d.span*.5,1.754,s,.329,.116)
  aerofoil(k,p(-3.237,1.21,0),paint,1.893,s===1?.921:.921,s,.257,.041)
  k.quad(point(-3.791,1.126,.029),point(-3.861,2.543,.029),point(-3.421,2.453,.029),point(-2.422,1.176,.029),color,PAINT)
  const q=point(1.863,1.34,.573),u=point(1.151,2.038,.642)
  frame(q,u,.048,paint)
  frame(point(-.653,1.293,.611),point(-.728,1.96,.594),.051,paint)
  frame(point(-.713,1.366,.601),q,.031,paint)
  frame(point(.117,1.334,.677),point(.04,2.032,.654),.041,paint)
  g.quad(q,point(-.647,1.359,.611),point(-.729,1.968,.585),u,glass,GLASS)
  g.quad(q,u,point(1.191,2.044,0),point(1.853,1.321,0),glass,GLASS)
  frame(point(-3.19,1.185,.173),point(-1.1,1.154,.557),.04,color)
  frame(point(-1.1,1.154,.557),point(.615,1.182,.703),.049,color)
  frame(point(.615,1.182,.703),point(2.854,1.172,.542),.049,color)
  pipe(point(.314,.646,.473),point(.174,1.994,3.399),.039,paint)
  k.box(.33,yp(1.161),s*.716,.19,.041,.037,steel,CHROME)
  if(d.float){
   k.panels([[-2.465,.088,.012,.379,1,.966*s],[-1.908,.361,-.187,.428,1,.966*s],[1.631,.384,-.181,.467,1,.966*s],[3.054,.105,.227,.598,1,.966*s]],ivory)
   for(const u of [-.81,1.233]){
    pipe([u,.288,s*.973],[u+.024,1.223,s*.547],.051,alloy)
    pipe([u,.348,s*.898],[u,.348,0],.043,steel)
   }
  }else{
   pipe(point(.112,.634,.428),point(.113,.291,1.043),.055,steel)
   k.wheel(.113,.292,s*1.044,.158,false,'road')
  }
 }
 if(!d.float){
  pipe(p(2.357,.774,0),p(2.457,.211,0),.045,alloy)
  k.wheel(2.457,.201,0,.102,true,'road')
 }
 k.box(1.684,yp(1.296),0,.312,.242,1.213,vinyl,SEAT)
 smallPanel(k,d)
 k.tube(p(3.476,1.126,0),p(3.821,1.126,0),.253,.063,color,PAINT,16)
 k.rotor(3.667,yp(1.126),0,0,1.016,3,black)
 k.column(-3.734,yp(2.533),0,.069,.061,red,TAIL)
}
