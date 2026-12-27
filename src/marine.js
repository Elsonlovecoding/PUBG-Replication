import {helm} from './marine-helm.js'
import {WOOD,IRON,GLASS} from './geometry.js'
import {PAINT,CHROME,RUBBER,SEAT,LAMP,TAIL,VENT,black,vinyl,alloy,steel,glass,ivory,cream,amber,red} from './chassis.js'

const keel=[[-.32,.043],[-.812,.233],[-.946,.437],[-1,.716],[-.985,1],[.985,1],[1,.716],[.946,.437],[.812,.233],[.32,.043],[0,0]]
export function boat(k,g,d,paint){
 const {id,length:L,width:B,seat:[x,y,z]}=d,W=L*.5,D=B*.5
 const ski=id==='jetski',rib=id==='rib',cruise=id==='cabin'
 const edge=ski?.29:rib?.316:cruise?.963:.532,front=.55*W,base=-d.draft
 const deck=cruise?.843:ski?.216:.082
 const rail=(a,b,r=.018)=>k.bar(a,b,r,alloy,CHROME)
 k.panels([[-W*.919,D*.747,base*.93,edge*.787],[-W*.731,D*.977,base,edge*.878],[-W*.088,D,base,edge],[W*.521,D*.878,base*.886,edge*1.117],
   [W*.814,D*.477,base*.135,edge*1.244],[W,.036,edge*.836,edge*1.306]],cruise?0xdcd8c9:paint,PAINT,keel)
 const rim=cruise?0x183f57:ski?black:ivory
 for(let s of [-1,1]){
  const q=(x,y,z)=>[W*x,y*edge,D*z*s]
  const points=[q(-.924,.741,.73),q(-.728,.846,.961),q(-.087,.927,.991),q(.52,1.052,.871),q(.817,1.173,.462),q(1.,1.237,.016)]
  for(let j=1;j<points.length;j++){
   k.bar(points[j-1],points[j],rib?.222:ski?.041:.058,rib?vinyl:rim,rib?RUBBER:PAINT,10)
   if(!ski&&!rib)k.bar(points[j-1].map((t,i)=>i===1?t-.103:t),points[j].map((t,i)=>i===1?t-.103:t),.023,cruise?tealBlue:alloy,IRON)
   if(cruise){
    let at=p=>[p[0],p[1]+.436,p[2]]
    rail(points[j],at(points[j]));rail(at(points[j-1]),at(points[j]))
   }
   if(rib&&j<4)rail(points[j-1].map((f,i)=>i===1?f+.196:f),points[j].map((f,i)=>i===1?f+.196:f))
  }
  if(!ski){
   k.bar(q(-.833,.942,.733),q(.113,1.037,.824),.029,steel,CHROME)
   k.column(.684*W,1.214*edge,.47*D*s,.042,.086,s>0?0x358265:red,LAMP,8)
  }
 }
 if(ski){
  k.panels([[-1.057,.316,.187,.416],[-.531,.42,.196,.582],[.014,.398,.243,.692],[.562,.481,.283,.769],[1.139,.227,.296,.482]],0xdee2dc)
  k.pod(-.417,.556,0,.549,.109,.237,vinyl,SEAT)
  k.box(-1.327,.279,0,.191,.062,.713,black,RUBBER)
  k.tube([-1.112,.047,0],[-1.399,.047,0],.169,.109,black,IRON,12)
  for(let side of [-1,1]){
   k.box(-.294,.297,side*.396,1.311,.082,.203,vinyl,RUBBER)
   k.bar([.386,.596,0],[.289,.963,side*.323],.043,black,IRON)
   k.bar([.289,.963,side*.224],[.289,.963,side*.404],.027,black,RUBBER)
   k.box(.671,.68,side*.293,.324,.096,.137,paint,PAINT)
  }
  k.pod(.468,.86,0,.204,.125,.255,black,SEAT)
  g.quad([.563,.887,-.232],[.563,.887,.232],[.356,1.029,.159],[.356,1.029,-.159],glass,GLASS)
  return
 }
 const floor=cruise?edge:.943*edge
 k.box(-.281*W,floor,0,1.167*W,.037,1.476*D,cruise?0x926f4e:0x676e6b,cruise?WOOD:SEAT)
 for(let j=-4;j<=4;j++)k.box(-.279*W,floor+.022,j*.141*D,1.161*W,.012,.011,steel,IRON)
 k.box(-.698*W,floor+.077,0,.328,.168,1.306*D,vinyl,SEAT)
 k.seat(x,y+.088,z,.476,cruise)
 if(!rib)k.seat(x,y+.088,-z,.476,cruise)
 const dash=x+.636
 const extent=rib?.668:D*(cruise?1.365:1.671)
 k.box(dash+.108,(floor+y+.389)*.5,0,.549,y+.389-floor,extent,cruise?0x493d36:ivory,PAINT)
 k.box(dash+.089,y+.373,0,.601,.045,extent+.031,cruise?0x805d44:0xbcc6ba,cruise?WOOD:PAINT)
 k.box(dash-.214,y+.37,0,.036,.046,extent,vinyl,RUBBER)
 helm(k,d)
 for(let s of [-1,1]){
  const xx=-W*.894
  if(id==='launch'||s===-1){
   const dz=s*(rib?0:.383)
   k.box(xx,edge-.091,dz,.154,.311,.287,steel,CHROME)
   k.box(xx-.184,edge-.219,dz,.197,.743,.191,black,IRON)
   k.pod(xx-.177,edge+.184,dz,.238,.295,.224,0x273338)
   k.rotor(xx-.251,edge-.429,dz,0,.199,3,steel)
  }
  if(!cruise){
   const q=rib?.352:.958
   const bottom=[dash+.332,y+.389,q*s],top=[dash+.212,y+.668,q*.944*s]
   const mid=[dash+.307,y+.688,0]
   rail(bottom,top,.018);rail(mid,top,.009)
   rail([dash+.44,y+.392,0],bottom,.011)
   g.quad([dash+.44,y+.392,0],bottom,top,mid,glass,GLASS)
   if(!rib){
    const foot=[dash-.31,y+.376,q*s]
    rail(top,foot,.012)
    g.quad(bottom,foot,top,null,glass,GLASS)
   }
  }
 }
 if(cruise){
  const t=2.434
  k.panels([[-1.57,.891,t-.04,t+.119],[-1.327,1.031,t-.071,t+.159],[1.15,.936,t-.04,t+.16],[1.45,.741,t,t+.114]],paint)
  for(let s of [-1,1]){
   k.box(-.03,1.218,1.04*s,3.005,.469,.118,ivory,PAINT)
   k.box(-1.229,1.687,.929*s,.137,1.47,.137,ivory,PAINT)
   k.box(.064,1.769,1.02*s,.039,1.481,.057,ivory,PAINT)
   const p=[1.682,1.447,.966*s],h=[1.094,t,.897*s]
   k.bar(p,h,.065,ivory,PAINT)
   g.quad([-1.229,1.435,1.025*s],p,h,[-1.229,t,.942*s],glass,GLASS)
   g.quad([1.682,1.447,0],p,h,[1.094,t,0],glass,GLASS)
   k.box(-.038,1.184,.996*s,1.677,.127,.211,tealBlue,PAINT)
   k.rim(-1.194,1.631,.984*s,.216,.046,2,0xd06525,RUBBER)
  }
  rail([1.681,1.445,0],[1.094,t,0],.033)
  rail([1.627,1.504,.141],[1.541,1.649,.48],.011)
  k.bar([1.565,1.609,.113],[1.513,1.694,.86],.013,black,RUBBER)
  k.box(1.63,1.469,0,.206,.13,1.917,ivory,PAINT)
  k.column(.133,2.521,0,.046,.777,alloy,CHROME)
  k.column(.133,3.226,0,.107,.101,cream,LAMP)
  k.rim(-.819,2.731,0,.297,.074,1,ivory,IRON,16,1.171)
 }
}
const tealBlue=0x245d72
