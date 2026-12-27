import {Shell,SEAT,CHROME,RUBBER,LAMP,black,vinyl,cream,red,amber,steel,alloy} from './chassis.js'
import {clamp} from './math.js'

export const stick=d=>d.rotor||d.id==='glider'
export const stickAngle=v=>clamp(v.pitch*.659+v.vertical*.007,-.192,.177)

// The cyclic and glider stick pivot at the floor. The other two aircraft
// have a sprung control column, with both hands on its separate grips.
export function handle(){
 const k=new Shell()
 k.tube([0,0,0],[.006,.281,0],.019,.014,steel,CHROME,10)
 k.tube([.006,.281,0],[-.021,.41,0],.022,.027,black,RUBBER,10)
 for(let i=0;i<5;i++)k.bar([.002-.004*i,.305+.019*i,0],[-.001-.004*i,.318+.019*i,0],.024,vinyl,SEAT,10)
 k.box(-.024,.416,0,.053,.043,.06,black,SEAT)
 k.column(-.026,.442,-.012,.011,.012,red,LAMP,8)
 k.box(-.05,.421,.009,.014,.014,.019,alloy,CHROME)
 return k.geometry()
}

export function smallPanel(k,d){
 const [x,y,z]=d.seat
 const p=(a,b,c)=>[x+a,y+b,z+c],useStick=stick(d)
 const panel=d.id==='glider'?.577:.625
 const point=(a,b,c)=>p(panel+a,.33+b,c)
 k.box(...point(.081,-.058,0),.147,.349,.539,vinyl,SEAT)
 k.box(...point(.091,.118,0),.226,.027,.561,black,RUBBER)
 k.box(...point(.014,.013,0),.032,.176,.517,black,SEAT)
 for(let i=-1;i<=1;i++){
  const h=i*.163
  k.box(...point(-.002,.018,h),.021,.151,.16,0x242d32,SEAT)
  for(let j=0;j<5;j++){
   const t=h+(j-2)*.031
   k.box(...point(-.003,-.084,t),.023,.027,.025,black,RUBBER)
   k.box(...point(-.016,-.081,t),.003,.007,.015,j===4?amber:cream,LAMP)
  }
  k.tube(point(.001,-.137,h),point(-.043,-.137,h),.02,.018,black,RUBBER,10)
  k.box(...point(-.043,-.13,h),.003,.016,.003,cream,SEAT)
 }
 for(const side of [-1,1]){
  for(let h of [-.061,.081])k.tube(point(.011,h,.255*side),point(-.021,h,.255*side),.008,.006,steel,CHROME,8)
  k.box(...p(.519,-.204,.167*side),.102,.034,.17,black,RUBBER)
  for(let j=-2;j<3;j++)k.box(...p(.47,-.193,.167*side+j*.029),.011,.027,.014,steel,CHROME)
 }
 if(useStick){
  k.wheelCenter=p(.414,-.094,.052)
  k.column(...p(.414,-.149,.052),.071,.131,vinyl,RUBBER,10)
  k.bar(p(-.119,-.132,-.244),p(.264,.212,-.244),.018,steel,CHROME)
  k.bar(p(.141,.111,-.244),p(.278,.226,-.244),.029,black,RUBBER)
  k.bar(p(.278,.226,-.244),p(.288,.235,-.244),.023,red,LAMP)
 }else{
  k.wheelCenter=p(.501,.218,0)
  k.tube(p(.518,.218,0),p(.72,.218,0),.029,.031,steel,CHROME,14)
  k.box(...p(.728,.099,.31),.19,.207,.19,black,RUBBER)
  for(let i=0;i<3;i++)k.bar(p(.688,.088,.266+.047*i),p(.593,.241,.266+.047*i),.018,i===2?red:black,SEAT,10)
 }
}
