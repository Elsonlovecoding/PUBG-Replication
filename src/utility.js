import {fascia} from './dashboard.js'
import {IRON,GLASS} from './geometry.js'
import {PAINT,CHROME,RUBBER,SEAT,LAMP,TAIL,VENT,black,tire,vinyl,alloy,steel,glass,ivory,cream,amber,red} from './chassis.js'
import {PI,cos,sin} from './math.js'
export function smallVehicle(k,g,d,paint){
 const {id,radius:r,base,seat}=d,[sx,sy,z]=seat
 fascia(k,d)
 const hub=base*.5,cycle=id==='cycle',scooter=id==='scooter',quad=id==='quad',rick=id==='rickshaw'
 const width=quad?.266:cycle?.056:rick?.13:.152
 const bar=(p,q,a=.021,c=paint)=>k.bar(p,q,a,c,c===paint?PAINT:CHROME)
 const point=(x,y,side=0)=>[x,y,z+side]
 const p=point,front=p(hub,r),rear=p(-hub,r),post=p(sx,sy-.084),stem=p(hub-.148,.867)
 const gear=p(-.03,cycle?.324:.282)
 if(cycle){
  bar(post,gear);bar(post,rear,.016);bar(gear,rear,.016)
  bar(gear,p(.301,.742),.03);bar(post,stem)
  bar(gear,p(hub-.097,.764),.029)
  bar(p(-.148,.677),p(sx,sy-.018),.018,alloy)
  k.rim(...gear,.093,.012,2,steel,CHROME,15)
  bar(p(-hub,r,.043),p(-.037,.383,.043),.007,black)
  bar(p(-hub,r,.044),p(-.037,.266,.044),.006,black)
  k.pod(sx,sy-.033,z,.151,.039,.091,black,SEAT,9)
 }else{
  k.box(-.013,.437,z,base*.838,.226,.27,black,IRON)
  k.pod(-.108,.379,z,.287,.169,.182,steel,IRON)
  bar(p(-hub,r),p(.012,.413),.038,steel)
  bar(p(-hub+.087,.592),p(-.327,.429),.031)
  k.pod(sx-.063,sy-.064,z,.356,.085,.169,black,SEAT)
  for(const i of [-1,1]){
   bar(p(-.387,.326,.174*i),p(.018,.151,.162*i),.022,alloy)
   bar(p(-hub,r,.099*i),p(-.31,sy-.059,.097*i),.023,alloy)
   bar(p(-.939,.35,.202*i),p(-.364,.293,.202*i),.051,steel)
   for(let j=0;j<5;j++)k.box(.103,.388+j*.038,z,.221,.018,.446,alloy,CHROME)
   bar(p(.353,.439,.132*i),p(.216,.246,.132*i),.024,steel)
   bar(p(.217,.25,.132*i),p(-.541,.321,.23*i),.027,steel)
   k.box(-.219,.319,z+.221*i,.249,.049,.145,black,RUBBER)
   const mirror=p(sx+.643,sy+.366,.406*i)
   bar(p(sx+.534,sy+.187,.227*i),p(sx+.598,sy+.312,.344*i),.008,steel)
   bar(p(sx+.598,sy+.312,.344*i),mirror,.009,black)
   k.pod(...mirror,.028,.054,.084,vinyl,RUBBER,12)
   k.box(mirror[0]-.011,mirror[1]+.004,mirror[2]-.011*i,.036,.104,.157,vinyl,RUBBER,1,i*.524)
  }
  if(scooter){
   k.pod(-.397,.544,z,.385,.193,.254,paint)
   k.panels([[.203,.221,.199,.365],[.332,.252,.211,.897],[.464,.171,.54,1.018]],paint)
   k.box(.103,.237,z,.387,.052,.473,black,RUBBER)
  }else if(!rick){
   k.pod(.233,.717,z,.315,.174,.169,paint)
   k.column(.269,.882,z,.058,.029,alloy,CHROME,10)
  }
  const a=rick?hub+.116:hub-.138
  if(rick)k.bar(stem,p(a+.052,.91),.022,black,SEAT)
  k.tube(p(a,.91),p(a+.116,.91),.124,.108,black,IRON,16)
  k.tube(p(a+.116,.91),p(a+.129,.91),.107,.102,cream,LAMP,16)
  k.box(-hub-.063,.699,z,.083,.072,.177,red,TAIL)
  k.box(-hub-.061,.571,z,.019,.13,.204,ivory,IRON)
  for(const i of [-1,1])k.box(-hub-.004,.675,z+i*.158,.052,.053,.056,amber,TAIL)
 }
 for(let i of [-1,1]){
  if(!quad){
   bar(p(hub,r,width*i*.56),p(hub-.16,.925,.082*i),cycle?.013:.027,alloy)
   bar(p(hub,r,width*i*.56),p(hub-.079,.655,.078*i),cycle?.017:.036,steel)
  }
  const hand=p(sx+.511,sy+(cycle?.084:.19),.349*i)
  bar(stem,hand,.019,steel)
  k.bar(hand,p(hand[0],hand[1],.203*i),.024,black,RUBBER,12)
  k.bar(p(sx+.511,hand[1],.193*i),p(sx+.511,hand[1],.217*i),.032,vinyl,RUBBER,11)
  bar(p(sx+.511,hand[1],.192*i),p(sx+.58,hand[1]+.014,.233*i),.009,steel)
  bar(p(sx+.58,hand[1]+.014,.233*i),p(sx+.586,hand[1],.339*i),.007,alloy)
  k.box(sx+.482,hand[1]+.013,z+.183*i,.044,.057,.059,black,SEAT)
  k.box(sx+.455,hand[1]+.013,z+.184*i,.015,.016,.031,i<0?red:steel,PAINT)
  if(quad){
   for(let j of [-1,1]){
    const x=j*hub
    k.wheel(x,r,.471*i,width,j===1,'mud')
    k.box(x,r*2.277,.417*i,.53,.098,.309,paint,PAINT)
    bar(p(x,r,.478*i),p(x*.62,.417),.056,steel)
    bar(p(x,r,.419*i),p(x*.81,.673),.03,red)
    bar(p(x-.247,.642,.58*i),p(x+.227,.642,.58*i),.022,vinyl)
   }
   k.box(.371,.731,.266*i,.42,.247,.32,paint,PAINT)
   k.box(.63,.763,.266*i,.124,.126,.205,cream,LAMP)
   bar(p(-.947,.783,.496*i),p(-.371,.783,.496*i),.027,steel)
   bar(p(-.941,.784,.498*i),p(-.793,.601,.292*i),.023,steel)
   bar(p(.989,.342,.33*i),p(.79,.651,.24*i),.03,steel)
  }
 }
 if(quad){
  for(let n=0;n<5;n++)bar(p(-.427-n*.121,.783,-.484),p(-.427-n*.121,.783,.484),.018,steel)
  bar(p(.989,.346,-.354),p(.989,.346,.344),.035,steel)
 }else{
  k.wheel(hub,r,z,width,true,cycle?'cycle':'spoke')
  if(!rick)k.wheel(-hub,r,z,width,false,cycle?'cycle':'spoke')
  if(!cycle)for(const dx of [-hub,hub]){
   const q=t=>p(dx+cos(t)*r*1.111,r+sin(t)*r*1.111)
   for(let i=0;i<9;i++)bar(q(.433+i*.252),q(.433+(i+1)*.252),.043,dx<0?paint:steel)
  }
 }
 if(id==='sidecar'){
  const center=.343
  k.panels([[-.873,.241,.34,.631,1,center],[-.627,.346,.305,.667,1,center],[.32,.323,.303,.637,1,center],[.731,.124,.413,.559,1,center]],paint)
  k.seat(-.289,.654,center,.422,false)
  k.wheel(-.23,.315,.746,.144,false,'spoke')
  bar(p(-.391,.334),[-.391,.339,.71],.047,steel)
  bar(p(.206,.388),[.206,.34,.56],.041,steel)
  g.quad([.345,.647,.13],[.345,.647,.581],[.263,.873,.548],[.263,.873,.152],glass,GLASS)
 }
 if(rick){
  for(const i of [-1,1]){
   const t=.614*i
   k.wheel(-hub,r,t,.161)
   k.box(-.527,.636,t,1.617,.728,.092,paint,PAINT)
   bar(p(.796,.46,t),p(.615,1.682,t),.041,black)
   bar(p(-1.277,.36,t),p(-1.217,1.682,t),.052,black)
   bar(p(-.049,.363,t),p(-.048,1.682,t),.03,black)
   k.seat(-.812,.787,.257*i,.447,false)
  }
  k.box(-.43,.327,0,1.991,.136,1.298,black,RUBBER)
  k.box(-1.289,.788,0,.117,.932,1.257,paint,PAINT)
  k.panels([[-1.395,.531,1.526,1.741],[-1.143,.713,1.624,1.821],[.646,.673,1.616,1.792],[.811,.491,1.559,1.689]],0xc59732)
  g.quad([.893,.941,-.579],[.893,.941,.579],[.651,1.66,.592],[.651,1.66,-.592],glass,GLASS)
 }
}

export function utility(k,g,d,paint){
 const {id,radius:r,base,seat:[sx,sy,sz]}=d
 const welded=(a,b,r=.037,c=black)=>k.bar(a,b,r,c,IRON,7)
 if(id==='tractor'){
  k.panels([[-1.55,.363,.443,1.054],[-.114,.564,.466,1.211],[1.39,.527,.413,1.326],[1.791,.482,.446,1.264]],paint)
  k.box(1.802,.916,0,.037,.684,.81,black,VENT)
  for(let i=0;i<12;i++)k.box(1.829,.653+.049*i,0,.022,.015,.774,steel,CHROME)
  k.box(-.521,2.514,0,1.798,.112,1.61,paint,PAINT)
  k.box(1.752,.486,0,.393,.302,1.04,vinyl,IRON)
  for(let s of [-1,1]){
   k.wheel(-base/2,r,s*.847,.481,false,'mud')
   k.wheel(base/2,.398,s*.705,.291,true,'mud')
   k.box(-1.061,1.376,.806*s,1.321,.109,.486,paint,PAINT)
   for(let x of [-1.134,.229])welded([x,1.013,s*.612],[x,2.52,s*.642],.049)
   k.box(1.857,1.153,s*.34,.051,.148,.199,cream,LAMP)
   k.box(-1.649,1.385,s*.862,.064,.105,.182,red,TAIL)
   k.column(-.033,.515,s*.792,.027,.516,alloy,CHROME)
   for(let y of [.426,.692,.962])k.box(-.03,y,s*.796,.324,.057,.226,black,RUBBER)
  }
  k.column(.874,1.122,.417,.08,1.282,steel,CHROME)
  k.column(.874,2.387,.417,.101,.048,black,RUBBER)
  g.quad([.232,1.263,-.619],[.232,1.263,.619],[.232,2.438,.619],[.232,2.438,-.619],glass,GLASS)
  k.seat(sx,sy,sz,.526,false);k.controls(d,true)
 }else if(id==='buggy'){
  k.panels([[-1.58,.328,.429,.689],[-.719,.691,.251,.546],[.615,.733,.258,.47],[1.27,.592,.329,.722],[1.538,.412,.462,.593]],paint)
  for(let i of [-1,1]){
   const p=(x,y,z=.705)=>[x,y,i*z]
   welded(p(-1.336,.391),p(-.652,1.572,.646))
   welded(p(-.652,1.572,.646),p(.284,1.572,.642))
   welded(p(.284,1.572,.642),p(1.112,.434))
   welded(p(-1.34,.418),p(1.312,.416),.062,steel)
   welded(p(-1.039,.953),p(.824,.834),.032)
   welded(p(-.889,.673),p(.437,.836),.023,paint)
   welded(p(-.646,1.573,.647),[-.646,1.573,0])
   welded(p(.284,1.572,.642),[.284,1.572,0])
   k.seat(sx,sy,.317*i)
   for(let j of [-1,1]){
    k.wheel(j*base*.5,r,i*.834,.274,j>0,'mud')
    welded(p(j*base*.5,r,.869),p(j*.887,r,.231),.053,steel)
    welded(p(j*base*.5,r,.677),p(j*.783,.938,.473),.043,red)
    welded(p(j*base*.5,r,.659),p(j*.89,.84,.527),.023,alloy)
    welded(p(j*1.666,.427,.511),p(j*1.666,.427,0),.048,steel)
   }
   k.tube(p(1.221,.768,.403),p(1.347,.768,.403),.121,.106,cream,LAMP,12)
   k.box(-1.387,.841,.459*i,.082,.101,.17,red,TAIL)
   k.bar(p(-.673,1.482,.617),[-.673,.491,-.634*i],.026,black)
  }
  k.box(-1.077,.677,0,.598,.465,.753,steel,VENT)
  k.box(.632,.794,0,.226,.213,1.31,vinyl,SEAT)
  k.controls(d,true)
 }else{
  k.panels([[-3.201,.986,.641,1.688],[-2.231,1.286,.431,1.909],[.743,1.276,.427,1.859],[1.831,1.276,.427,1.59],[3.294,1.146,.953,1.365]],paint)
  k.panels([[-1.112,1.103,1.801,2.522],[.863,1.073,1.819,2.54]],paint)
  k.box(1.424,2.448,0,1.363,.136,1.924,paint,PAINT)
  k.box(2.38,1.71,0,.536,.464,1.88,paint,PAINT)
  for(let n of [-1,1]){
   const a=[2.497,1.955,.876*n],b=[2.071,2.411,.878*n]
   k.bar(a,b,.063,vinyl,RUBBER)
   k.bar([.779,2.436,1.02*n],b,.089,paint,PAINT)
   g.quad([.711,1.944,1.01*n],a,b,[.711,2.423,1.034*n],glass,GLASS)
   k.seat(sx,sy,sz*n)
   k.box(1.454,1.845,.986*n,1.47,.26,.139,paint,PAINT)
  }
  k.bar([2.497,1.955,0],[2.071,2.416,0],.035,black,RUBBER)
  k.controls(d,true)
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    const x=(j-1.5)*base/3
    k.wheel(x,r,side*1.13,.426,j>1,'mud')
    k.box(x,1.408,side*1.234,1.31,.38,.099,paint,PAINT)
    k.box(x,1.498,side*1.291,1.03,.039,.052,steel,IRON)
   }
   k.box(.261,2.172,side*1.008,1.312,.312,.074,black,RUBBER)
   k.box(.261,2.172,side*1.051,1.17,.201,.038,glass,GLASS)
   k.box(3.137,1.365,side*.776,.18,.156,.254,cream,LAMP)
   k.box(-3.196,1.331,side*.877,.089,.155,.245,red,TAIL)
   k.column(-2.098,1.8,side*.792,.119,.489,steel,CHROME,10)
   for(let i=0;i<6;i++)k.box(-3.179,.786+.154*i,side*.712,.136,.066,.269,steel,IRON)
  }
  k.box(-3.231,1.297,0,.073,.792,.965,vinyl,IRON)
  k.plate(-3.272,1.166,0,-1)
  k.column(.146,2.474,.066,.527,.114,vinyl,IRON,14)
  g.quad([2.497,1.973,-.85],[2.497,1.973,.85],[2.071,2.396,.878],[2.071,2.396,-.878],glass,GLASS)
 }
}
