import {clamp,round,cos,sin,PI,TAU} from './math.js'
// Three instruments share a single display texture. Read the current
// attitude, ground clearance and vertical speed directly from the pilot.
export function avionics(g,s,v,heading,speed){
 const text=(label,x,y,color='#e4f3eb',size=13)=>{
  g.fillStyle=color;g.font='bold '+size+'px monospace';g.fillText(label,x,y)
 }
 const line=(x,y,u,w,color='#f4fff8',size=2)=>{
  g.strokeStyle=color;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.stroke()
 }
 const amber='#ffbf48',lime='#86fca7',blue='#67daff'
 g.fillStyle='#0b151d';g.fillRect(0,0,680,194)
 for(let i=0;i<3;i++){
  g.fillStyle='#162531';g.fillRect(i*227+8,5,210,184)
  g.fillStyle='#09151e';g.fillRect(i*227+12,9,202,176)
 }
 if(v.id!=='transport'){
  const power=clamp(v.rpm)
  text(v.spec.rotor?'ROTOR':'POWER',114,26,blue,17)
  for(const [start,end,color] of [[.72,2.28,'#3b5959'],[.72,.72+1.56*power,lime],[2.13,2.28,'#ff6631']]){
   g.lineWidth=8;g.strokeStyle=color;g.beginPath();g.arc(113,108,65,start*PI,end*PI);g.stroke()
  }
  for(let i=0;i<=10;i++){
   const a=(.72+1.56*i/10)*PI
   line(113+cos(a)*49,108+sin(a)*49,113+cos(a)*58,108+sin(a)*58)
  }
  text(round(power*100)+'%',113,103,lime,29)
  text(Math.round(v.pitch*180/PI)+'° PITCH',113,155,amber,17)
 }else{
 // Four separate engine arcs. The trim differences are small and stable.
 text('POWER',64,23,blue,12);text('RPM',163,23,blue,12)
 for(let row=0;row<2;row++)for(let j=0;j<2;j++){
  const k=row*2+j
  const x=62+j*99,y=73+row*74
  const power=clamp(v.rpm*(1.+.005*sin(s.time*7.+k*2.)))
  g.lineWidth=4
  for(const [start,end,color] of [[.677,2.284,'#3b5959'],[.677,.677+power*1.607,lime],[2.087,2.229,amber],[2.229,2.284,'#ff4533']]){
   g.strokeStyle=color;g.beginPath();g.arc(x,y,32,start*PI,end*PI);g.stroke()
  }
  const a=(.677+power*1.607)*PI
  line(x+cos(a)*22,y+sin(a)*22,x+cos(a)*32,y+sin(a)*32)
  text(round(power*1000)/10,x,y,lime,14)
  text(k+1,x,y+21,blue,10)
 }
 }
 // Attitude indicator and pitch ladder.
 g.save();g.beginPath();g.rect(243,27,194,134);g.clip()
 g.translate(340,95);g.rotate(-v.roll);g.translate(0,v.pitch*151)
 g.fillStyle='#2280b8';g.fillRect(-220,-250,440,250)
 g.fillStyle='#905642';g.fillRect(-220,0,440,250)
 line(-220,0,220,0)
 for(let j=-4;j<=4;j++)if(j){
  const w=j%2===0?31:15
  line(-w,j*13,w,j*13,'#f1eee3',1.5)
  if(w>16)text(Math.abs(j*5),-w-14,j*13,'#fff',10)
 }
 g.restore()
 for(let sign of [-1,1]){
  line(340+sign*51,95,340+sign*18,95,amber,4)
  line(340+sign*18,95,340+sign*18,102,amber,4)
 }
 g.fillStyle='#111a21';g.fillRect(242,83,42,25);g.fillRect(390,83,46,25)
 text(speed,263,96,lime,16);text(round(s.agl),413,96,lime,15)
 text('KM/H',264,70);text('AGL',414,70)
 text('HDG  '+String(heading%360).padStart(3,'0')+'°',340,18,lime)
 text('V/S  '+(s.vy>0?'+':'')+s.vy.toFixed(1)+' m/s',340,174,blue,14)
 // Heading card rotates underneath a fixed aircraft index.
 const x=567,y=105
 g.save();g.translate(x,y);g.rotate(-v.yaw)
 for(let i=0;i<72;i++){
  const t=TAU*i/72
  g.save();g.rotate(t);line(0,-71,0,i%6===0?-62:-67,'#b8d3dc',1.6)
  if(i%6===0)text(i===0?'N':i*5,0,-53,'#f1f8f9',12)
  g.restore()
 }
 if(s.waypoint){
  const a=Math.atan2(s.waypoint[0]-s.x,s.z-s.waypoint[1])
  g.rotate(a);line(0,34,0,-71,'#ff69e9',3)
 }
 g.restore()
 line(x,y-24,x,y+22,amber,4);line(x-20,y,x+20,y,amber,4)
 line(x-9,y+17,x+9,y+17,amber,3);line(x,y-79,x,y-67,lime,3)
 if(v.id==='transport'){
  const f=v.retraction||0
  text('GEAR  '+(f===0?'DOWN':f>.998?'UP':'TRANSIT'),x,18,f===0?lime:f>.998?blue:amber,14)
 }else text('NAV  '+(s.waypoint?'WPT':'HDG'),x,18,lime)
}
