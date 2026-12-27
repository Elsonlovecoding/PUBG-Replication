// Feedback controller for the test pilot. These numbers describe the game's
// simplified flight model. Output is limited to keys available in ordinary play.
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
function brakeRange(s,alt){
 let r=0,v=s.speed,h=alt
 for(let j=0;h>0&&j<375;j++){
  let t=1-Math.max(0,Math.min(1,(h-.6)/5.4))
  let flare=t*t*(3-2*t)
  v+=(1.65*(1-.71*flare)-v)*(1-Math.exp(-2.8/60))
  r+=v/60
  h-=Math.max(1.8,4.35-flare*2.5)/60
 }
 return r
}
export function flyToRoof(s){
 const [x,y,z]=s.target,dx=x-s.x,dz=z-s.z
 const meters=Math.hypot(dx,dz),alt=s.y-y,az=Math.atan2(dx,-dz)
 const keys=[]
 if(s.state==='FREEFALL'||s.state==='EXITING_AIRPLANE'){
   const error=delta(az-s.yaw)
   if(Math.abs(error)>.064)keys.push(error>0?'ArrowRight':'ArrowLeft')
   if(s.pitch>-.967)keys.push('ArrowDown')
   if(meters>238+Math.max(0,alt-254)*.125)keys.push('w')
   keys.push('Shift')
 }else if(s.state==='PARACHUTING'||s.state==='PARACHUTE_OPENING'){
   const error=delta(az-s.heading-s.turnRate*.194)
   if(Math.abs(error)>.066&&meters>2.2)keys.push(error>0?'d':'a')
   if(alt<41&&s.pitch> -1.228)keys.push('ArrowDown')
   if(s.open<.765)return keys
   if(alt>18){
     const ideal=(alt-9)*1.443+4.6
     if(meters<ideal+Math.max(0,s.speed-3.1)*.41)keys.push('s')
     else if(meters>ideal+15)keys.push('w')
   }else{
     if(meters<brakeRange(s,alt)+Math.max(.57,alt*.148)+.105*s.speed)keys.push('s')
     else if(meters>alt*1.91)keys.push('w')
   }
 }
 return keys
}
