import {cos,sin,PI,clamp,round,abs} from './math.js'

// One mounting frame for the gauge lens, its physical hood and the live
// screen. Four different cockpit layouts share the same numerical readout.
export function layout(d){
 const id=d.id,bars=d.bike||id==='rickshaw'
 if(id==='rickshaw')return [.421,.294,.684,.484]
 if(bars)return id==='cycle'?[.529,.206,.793,.455]:[.485,.242,.688,.516]
 if(id==='carrier')return [.565,.476,.484,.896]
 return d.height>2.16?[.64,.473,.398,1.053]:id==='coupe'?[.594,.457,.429,.97]:[.584,.462,.462,.946]
}
const satin=0x494b48,black=0x191d20,trim=0xbcb6ac,vinyl=0x343938
const steel=24,cloth=26,plastic=25
export function fascia(k,d){
 const [x,y,z]=d.seat,[f,h,r,scale]=layout(d),bars=d.bike||d.id==='rickshaw'
 const tall=d.height>2.16,sport=d.id==='coupe',farm=d.id==='tractor',army=d.id==='carrier'
 const color=sport?0xb64c3a:d.id==='sedan'?0x80503b:army?0x575d4c:tall?0x585958:0x929491
 const p=(u,v,w)=>[x+f+scale*(u*cos(r)+v*sin(r)),y+h+scale*(v*cos(r)-u*sin(r)),z+w*scale]
 for(let a of [-1,1]){
  k.quad(p(.006,a*.088,-.238),p(.006,a*.088,.238),p(.147,a*.075,.223),p(.147,a*.075,-.223),vinyl,plastic)
  k.quad(p(.006,-.088,.238*a),p(.006,.088,.238*a),p(.147,.075,.223*a),p(.147,-.075,.223*a),black,plastic)
  k.bar(p(.002,-.086,.236*a),p(.002,.086,.236*a),.006*scale,satin,steel)
  k.bar(p(.002,.086*a,-.236),p(.002,.086*a,.236),.007*scale,sport?color:satin,steel)
 }
 for(const u of [.005,.146])k.quad(p(u,-.089,-.238),p(u,-.089,.238),p(u,.089,.238),p(u,.089,-.238),black,plastic)
 // Sun shield. The bottom edge stays below the driver's line of sight.
 k.quad(p(-.036,.092,-.241),p(-.036,.092,.241),p(.137,.087,.227),p(.137,.087,-.227),black,plastic)
 if(bars){
  k.bar(p(.083,-.048,0),[x+.516,y+.098,z],.018,satin,steel)
  return
 }
 const shaft=x+.479,level=y+.327
 k.bar([x+.755,y+.128,z],[shaft,level,z],.047,black,plastic)
 for(const s of [-1,1]){
  const a=[shaft+.073,level,z],b=[shaft+.037,level+.028,z+s*.207]
  k.bar(a,b,.008,satin,steel)
  k.bar([b[0]+.012,b[1]-.008,z+.146*s],b,.016,black,plastic)
  k.bar([b[0],b[1],b[2]-s*.015],[b[0],b[1],b[2]-s*.012],.0167,trim,steel)
 }
 k.box(x+.724,y+.314,z,.267,.202,.459,black,plastic)
 k.bar([x+.447,level,z],[x+.44,level,z],.046,black,plastic,14)
 if(farm)return
 const span=Math.min(d.width*.422,army?.852:d.id==='buggy'?.612:1.1)
 const dash=army?x+.538:x+.566,high=y+(army?.302:.358)
 const right=army?-.003:Math.max(.026,z+.427)
 const border=army?.106:.184
 k.box(dash+.142,high-.131,0,.292,.248,span*2,vinyl,cloth)
 k.box(dash+.162,high,0,.328,.033,span*2,black,plastic)
 k.box(dash-.012,high-.028,0,.018,.028,span*2,color,steel)
 k.bar([dash+.018,high+.017,-span],[dash+.018,high+.017,span],.0027,tall?satin:trim,cloth)
 k.bar([dash+.171,high+.017,-span],[dash+.171,high+.017,span],.0027,satin,cloth)
 k.box(dash-.037,high-.063,right,.082,.244,border*2,tall?black:vinyl,plastic)
 function vent(pos,wid){
  k.box(dash-.079,high-.022,pos,.019,.074,wid+.007,satin,steel)
  k.box(dash-.091,high-.022,pos,.009,.063,wid,black,plastic)
  for(let j=-2;j<=2;j++)k.box(dash-.098,high-.022+j*.011,pos,.011,.004,wid,satin,plastic)
  k.box(dash-.106,high-.018,pos,.007,.01,wid*.247,trim,steel)
 }
 for(const sign of [-1,1]){
  vent(right+sign*border*.535,border*.793)
  const zz=right+sign*border*.759
  k.bar([dash-.074,high-.118,zz],[dash-.12,high-.118,zz],.032,black,plastic,16)
  k.bar([dash-.114,high-.118,zz],[dash-.12,high-.118,zz],.0326,trim,steel,16)
  k.box(dash-.124,high-.096,zz,.006,.011,.004,trim,steel)
 }
 const glove=(right+border+span)*.5
 k.box(dash-.014,high-.088,glove,.027,.112,(span-right-border)*.881,satin,cloth)
 k.box(dash-.033,high-.068,glove,.025,.016,.107,black,plastic)
 k.box(dash-.099,high-.023,right,.024,.039,border*.128,0x9a4235,23)
 for(let j=-2;j<=2;j++)k.box(dash-.089,high-.098,right+j*.032,.021,.027,.026,black,plastic)
}

export function roadDials(g,v,heading){
 const d=v.spec,cycle=d.id==='cycle',bars=d.bike||d.id==='rickshaw'
 const speed=abs(round(v.speed*3.6)),mph=abs(v.speed)/d.speed
 const sport=d.id==='coupe'||d.id==='buggy'
 const color=sport?'#ff7042':d.height>2.16?'#ffbe62':'#52dfe9'
 const ink='#eef7e8',f=v.shaft??v.rpm
 const txt=(x,y,t,r,col=ink)=>{
  g.fillStyle=col;g.font='700 '+r+'px Arial';g.fillText(t,x,y)
 }
 function arc(x,y,r,start,end,width,col){
  g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.arc(x,y,r,start*PI,end*PI);g.stroke()
 }
 function dial(x,n,label,unit){
  const end=.716+1.57*clamp(n)
  arc(x,98,86,.716,2.286,10,'#313e43')
  arc(x,98,86,.716,end,9,color)
  arc(x,98,86,2.06,2.286,10,'#d54828')
  for(let i=0;i<=24;i++){
   const a=(.716+i*1.57/24)*PI,len=i%3?68:61
   g.lineWidth=i%3?2:3;g.strokeStyle=ink
   g.beginPath();g.moveTo(x+cos(a)*len,98+sin(a)*len);g.lineTo(x+cos(a)*76,98+sin(a)*76);g.stroke()
  }
  txt(x,98,label,51);txt(x,152,unit,19,color)
 }
 const bearing=String(heading%360).padStart(3,'0')+'°'
 const gear=v.speed<-.2?'R':v.braking?'P':'D'+(v.gear||1)
 if(bars||sport){
  const n=cycle?mph:f
  for(let j=0;j<26;j++){
   g.fillStyle=j>n*26?'#33414b':j<20?color:'#ef5435'
   g.fillRect(17+j*25,12,20,18)
  }
  txt(122,87,speed,86);txt(121,158,'KM/H',30,color)
  if(cycle){
   const cadence=Math.round(abs(v.speed)*.983*30/PI)
   txt(340,94,cadence,49);txt(340,161,'RPM',25,color)
  }else{
   txt(340,94,gear,69)
   txt(340,161,'GEAR',25,color)
  }
  txt(538,98,bearing,51);txt(539,154,'HDG',27,color)
  return
 }
 dial(132,mph,speed,'KM/H')
 dial(548,f,(f*(d.length>6?3.6:7.2)).toFixed(1),'RPM × 1000')
 txt(340,34,bearing,27,color)
 txt(340,94,gear,62,v.braking?'#ff8544':ink)
 txt(340,161,v.lights?'LIGHTS':'AUTO',21,color)
}
